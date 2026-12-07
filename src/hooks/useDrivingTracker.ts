import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  dismissOngoingDriveNotification,
  getStoredValue,
  removeStoredValue,
  setStoredValue,
  showOngoingDriveNotification,
  syncNativeStatusBar,
  syncNativeWidget,
} from '../services/nativeBridge';
import type {
  ActiveDriveSession,
  AppBackupPayload,
  DriveLog,
  HoursSummary,
  MelaveStatusInfo,
  ThemeMode,
  UserSettings,
} from '../types/driving';
import {
  buildTimestampsFromRange,
  calculateHoursSummary,
  formatTimeHHMM,
  getMelaveStatus,
  isNightTime,
  splitDayNightMinutes,
  toLocalDateString,
} from '../utils/melaveLogic';

const SETTINGS_KEY = 'melave_plus_settings_v1';
const DRIVES_KEY = 'melave_plus_drives_v1';
const ACTIVE_DRIVE_KEY = 'melave_plus_active_drive_v1';

const DEFAULT_SETTINGS: UserSettings = {
  testPassDate: null,
  dateAnchorMode: 'test_pass',
  phase1EndOverride: null,
  phase2EndOverride: null,
  theme: 'dark',
  savedEscorts: ['אמא', 'אבא'],
  onboardingDismissed: false,
};

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `drv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function sortDrivesNewestFirst(drives: DriveLog[]): DriveLog[] {
  return [...drives].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    if (b.startTimestamp !== a.startTimestamp) return b.startTimestamp - a.startTimestamp;
    return b.createdAt - a.createdAt;
  });
}

export interface ManualRangeInput {
  mode: 'manual_range';
  date: string;
  startTime: string;
  endTime: string;
  escortName: string;
  notes: string;
}

export interface ManualDurationInput {
  mode: 'manual_duration';
  date: string;
  classification: 'day' | 'night';
  hours: number;
  minutes: number;
  escortName: string;
  notes: string;
}

export type ManualDriveInput = ManualRangeInput | ManualDurationInput;

export function useDrivingTracker() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [drives, setDrives] = useState<DriveLog[]>([]);
  const [activeDrive, setActiveDrive] = useState<ActiveDriveSession | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Load initial persisted state
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [rawSettings, rawDrives, rawActive] = await Promise.all([
        getStoredValue(SETTINGS_KEY),
        getStoredValue(DRIVES_KEY),
        getStoredValue(ACTIVE_DRIVE_KEY),
      ]);

      if (!active) return;

      let loadedSettings: UserSettings = DEFAULT_SETTINGS;
      if (rawSettings) {
        try {
          const parsed = JSON.parse(rawSettings) as Partial<UserSettings>;
          const hasLegacyDateWithoutMode = Boolean(parsed.testPassDate) && !parsed.dateAnchorMode;
          loadedSettings = {
            ...DEFAULT_SETTINGS,
            ...parsed,
            dateAnchorMode: hasLegacyDateWithoutMode
              ? 'license_issue'
              : (parsed.dateAnchorMode ?? DEFAULT_SETTINGS.dateAnchorMode),
            savedEscorts: Array.isArray(parsed.savedEscorts)
              ? parsed.savedEscorts.filter((s) => typeof s === 'string' && s.trim().length > 0)
              : DEFAULT_SETTINGS.savedEscorts,
          };
        } catch {
          loadedSettings = DEFAULT_SETTINGS;
        }
      }

      // Allow ?autostart=1 to jump directly into main dashboard for automated verification
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1' && !loadedSettings.testPassDate) {
          const d = new Date();
          d.setDate(d.getDate() - 42);
          loadedSettings = {
            ...loadedSettings,
            testPassDate: toLocalDateString(d),
            onboardingDismissed: true,
          };
        }
      }

      let loadedDrives: DriveLog[] = [];
      if (rawDrives) {
        try {
          const parsed = JSON.parse(rawDrives);
          if (Array.isArray(parsed)) {
            loadedDrives = sortDrivesNewestFirst(parsed as DriveLog[]);
          }
        } catch {
          loadedDrives = [];
        }
      }

      let loadedActive: ActiveDriveSession | null = null;
      if (rawActive) {
        try {
          const parsed = JSON.parse(rawActive) as ActiveDriveSession;
          if (parsed && typeof parsed.startTimestamp === 'number' && parsed.startTimestamp > 0) {
            loadedActive = parsed;
          }
        } catch {
          loadedActive = null;
        }
      }

      setSettings(loadedSettings);
      setDrives(loadedDrives);
      setActiveDrive(loadedActive);
      setNowMs(Date.now());
      void syncNativeStatusBar(loadedSettings.theme);
      void syncNativeWidget(loadedActive);
      setIsLoaded(true);
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const refreshActiveDriveFromStorage = useCallback(async () => {
    const rawActive = await getStoredValue(ACTIVE_DRIVE_KEY);
    if (!rawActive) {
      setActiveDrive(null);
      return;
    }
    try {
      const parsed = JSON.parse(rawActive) as ActiveDriveSession;
      if (parsed && typeof parsed.startTimestamp === 'number' && parsed.startTimestamp > 0) {
        setActiveDrive(parsed);
        setNowMs(Date.now());
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  // Keep clock fresh every second while active drive runs, or every 30s for live escort status
  useEffect(() => {
    const intervalMs = activeDrive ? 1000 : 30000;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, [activeDrive]);

  const persistSettings = useCallback(async (next: UserSettings) => {
    setSettings(next);
    await setStoredValue(SETTINGS_KEY, JSON.stringify(next));
  }, []);

  const persistDrives = useCallback(async (next: DriveLog[]) => {
    const sorted = sortDrivesNewestFirst(next);
    setDrives(sorted);
    await setStoredValue(DRIVES_KEY, JSON.stringify(sorted));
  }, []);

  const rememberEscort = useCallback(
    async (escortName: string, currentSettings: UserSettings) => {
      const trimmed = escortName.trim();
      if (!trimmed) return;
      if (currentSettings.savedEscorts.includes(trimmed)) return;
      const updated: UserSettings = {
        ...currentSettings,
        savedEscorts: [trimmed, ...currentSettings.savedEscorts].slice(0, 12),
      };
      await persistSettings(updated);
    },
    [persistSettings]
  );

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      const next: UserSettings = { ...settings, ...patch };
      await persistSettings(next);
      if (patch.theme) {
        await syncNativeStatusBar(patch.theme);
      }
    },
    [persistSettings, settings]
  );

  const setTheme = useCallback(
    async (theme: ThemeMode) => {
      await updateSettings({ theme });
    },
    [updateSettings]
  );

  const toggleTheme = useCallback(async () => {
    await setTheme(settings.theme === 'dark' ? 'light' : 'dark');
  }, [setTheme, settings.theme]);

  const startDrive = useCallback(async () => {
    if (activeDrive) return;
    const startTs = Date.now();
    const session: ActiveDriveSession = {
      id: generateId(),
      startTimestamp: startTs,
    };
    setActiveDrive(session);
    setNowMs(startTs);
    await setStoredValue(ACTIVE_DRIVE_KEY, JSON.stringify(session));
    await showOngoingDriveNotification(formatTimeHHMM(new Date(startTs)));
    await syncNativeWidget(session);
  }, [activeDrive]);

  const stopAndSaveActiveDrive = useCallback(async (): Promise<DriveLog | null> => {
    const rawFallback = activeDrive ? null : await getStoredValue(ACTIVE_DRIVE_KEY);
    let session = activeDrive;
    if (!session && rawFallback) {
      try {
        session = JSON.parse(rawFallback) as ActiveDriveSession;
      } catch {
        session = null;
      }
    }
    if (!session) return null;

    const endTs = Math.max(Date.now(), session.startTimestamp + 1000);
    const startDate = new Date(session.startTimestamp);
    const endDate = new Date(endTs);
    const split = splitDayNightMinutes(session.startTimestamp, endTs);

    const newLog: DriveLog = {
      id: session.id,
      date: toLocalDateString(startDate),
      startTimestamp: session.startTimestamp,
      endTimestamp: endTs,
      startTimeLabel: formatTimeHHMM(startDate),
      endTimeLabel: formatTimeHHMM(endDate),
      totalMinutes: split.totalMinutes,
      dayMinutes: split.dayMinutes,
      nightMinutes: split.nightMinutes,
      classification: split.classification,
      entryMode: 'live',
      escortName: '',
      notes: '',
      createdAt: Date.now(),
    };

    setActiveDrive(null);
    await removeStoredValue(ACTIVE_DRIVE_KEY);
    await syncNativeWidget(null);
    await dismissOngoingDriveNotification();
    await persistDrives([newLog, ...drives]);

    return newLog;
  }, [activeDrive, drives, persistDrives]);

  const cancelActiveDrive = useCallback(async () => {
    if (!activeDrive) return;
    setActiveDrive(null);
    await removeStoredValue(ACTIVE_DRIVE_KEY);
    await syncNativeWidget(null);
    await dismissOngoingDriveNotification();
  }, [activeDrive]);

  const addManualDrive = useCallback(
    async (input: ManualDriveInput): Promise<DriveLog> => {
      const escortName = input.escortName.trim();
      const notes = input.notes.trim();

      let newLog: DriveLog;
      if (input.mode === 'manual_range') {
        const range = buildTimestampsFromRange(input.date, input.startTime, input.endTime);
        const split = splitDayNightMinutes(range.startTimestamp, range.endTimestamp);
        newLog = {
          id: generateId(),
          date: input.date,
          startTimestamp: range.startTimestamp,
          endTimestamp: range.endTimestamp,
          startTimeLabel: input.startTime,
          endTimeLabel: input.endTime,
          totalMinutes: split.totalMinutes,
          dayMinutes: split.dayMinutes,
          nightMinutes: split.nightMinutes,
          classification: split.classification,
          entryMode: 'manual_range',
          escortName,
          notes,
          createdAt: Date.now(),
        };
      } else {
        const totalMinutes = Math.max(1, Math.round(input.hours * 60 + input.minutes));
        const dayMinutes = input.classification === 'day' ? totalMinutes : 0;
        const nightMinutes = input.classification === 'night' ? totalMinutes : 0;
        const baseTs = buildTimestampsFromRange(
          input.date,
          input.classification === 'night' ? '22:00' : '12:00',
          input.classification === 'night' ? '22:01' : '12:01'
        ).startTimestamp;

        newLog = {
          id: generateId(),
          date: input.date,
          startTimestamp: baseTs,
          endTimestamp: baseTs + totalMinutes * 60000,
          startTimeLabel: '',
          endTimeLabel: '',
          totalMinutes,
          dayMinutes,
          nightMinutes,
          classification: input.classification,
          entryMode: 'manual_duration',
          escortName,
          notes,
          createdAt: Date.now(),
        };
      }

      await persistDrives([newLog, ...drives]);
      await rememberEscort(escortName, settings);
      return newLog;
    },
    [drives, persistDrives, rememberEscort, settings]
  );

  const updateDrive = useCallback(
    async (driveId: string, input: ManualDriveInput) => {
      const existing = drives.find((d) => d.id === driveId);
      if (!existing) return;

      const escortName = input.escortName.trim();
      const notes = input.notes.trim();

      let updated: DriveLog;
      if (input.mode === 'manual_range') {
        const range = buildTimestampsFromRange(input.date, input.startTime, input.endTime);
        const split = splitDayNightMinutes(range.startTimestamp, range.endTimestamp);
        updated = {
          ...existing,
          date: input.date,
          startTimestamp: range.startTimestamp,
          endTimestamp: range.endTimestamp,
          startTimeLabel: input.startTime,
          endTimeLabel: input.endTime,
          totalMinutes: split.totalMinutes,
          dayMinutes: split.dayMinutes,
          nightMinutes: split.nightMinutes,
          classification: split.classification,
          entryMode: existing.entryMode === 'live' ? 'live' : 'manual_range',
          escortName,
          notes,
        };
      } else {
        const totalMinutes = Math.max(1, Math.round(input.hours * 60 + input.minutes));
        const dayMinutes = input.classification === 'day' ? totalMinutes : 0;
        const nightMinutes = input.classification === 'night' ? totalMinutes : 0;
        updated = {
          ...existing,
          date: input.date,
          startTimeLabel: '',
          endTimeLabel: '',
          totalMinutes,
          dayMinutes,
          nightMinutes,
          classification: input.classification,
          entryMode: 'manual_duration',
          escortName,
          notes,
        };
      }

      await persistDrives(drives.map((d) => (d.id === driveId ? updated : d)));
      await rememberEscort(escortName, settings);
    },
    [drives, persistDrives, rememberEscort, settings]
  );

  const updateDriveMeta = useCallback(
    async (driveId: string, escortName: string, notes: string) => {
      const cleanEscort = escortName.trim();
      const cleanNotes = notes.trim();
      await persistDrives(
        drives.map((d) =>
          d.id === driveId ? { ...d, escortName: cleanEscort, notes: cleanNotes } : d
        )
      );
      await rememberEscort(cleanEscort, settings);
    },
    [drives, persistDrives, rememberEscort, settings]
  );

  const deleteDrive = useCallback(
    async (driveId: string) => {
      await persistDrives(drives.filter((d) => d.id !== driveId));
    },
    [drives, persistDrives]
  );

  const addSavedEscort = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || settings.savedEscorts.includes(trimmed)) return;
      await updateSettings({
        savedEscorts: [trimmed, ...settings.savedEscorts],
      });
    },
    [settings.savedEscorts, updateSettings]
  );

  const removeSavedEscort = useCallback(
    async (name: string) => {
      await updateSettings({
        savedEscorts: settings.savedEscorts.filter((e) => e !== name),
      });
    },
    [settings.savedEscorts, updateSettings]
  );

  const exportBackupJson = useCallback((): string => {
    const payload: AppBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      drives,
    };
    return JSON.stringify(payload, null, 2);
  }, [drives, settings]);

  const importBackupJson = useCallback(
    async (rawJson: string): Promise<{ ok: boolean; error?: string; importedCount?: number }> => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<AppBackupPayload>;
        if (!parsed || !Array.isArray(parsed.drives)) {
          return { ok: false, error: 'קובץ הגיבוי אינו תקין או שחסרה בו רשימת נסיעות.' };
        }

        const validDrives: DriveLog[] = parsed.drives.filter(
          (item): item is DriveLog =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.date === 'string' &&
            typeof item.totalMinutes === 'number' &&
            item.totalMinutes > 0
        );

        if (parsed.settings && typeof parsed.settings === 'object') {
          const mergedSettings: UserSettings = {
            ...settings,
            ...parsed.settings,
            onboardingDismissed: true,
          };
          await persistSettings(mergedSettings);
          await syncNativeStatusBar(mergedSettings.theme);
        }

        await persistDrives(validDrives);
        return { ok: true, importedCount: validDrives.length };
      } catch {
        return { ok: false, error: 'לא ניתן לפענח את קובץ ה-JSON. ודא שזהו גיבוי תקין של עברתי!.' };
      }
    },
    [persistDrives, persistSettings, settings]
  );

  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const melaveStatus: MelaveStatusInfo = useMemo(
    () => getMelaveStatus(settings, nowDate),
    [settings, nowDate]
  );
  const hoursSummary: HoursSummary = useMemo(() => calculateHoursSummary(drives), [drives]);
  const activeElapsedMs = activeDrive ? Math.max(0, nowMs - activeDrive.startTimestamp) : 0;
  const isNightNow = isNightTime(nowDate);

  return {
    isLoaded,
    settings,
    drives,
    activeDrive,
    activeElapsedMs,
    isNightNow,
    melaveStatus,
    hoursSummary,
    updateSettings,
    setTheme,
    toggleTheme,
    startDrive,
    stopAndSaveActiveDrive,
    cancelActiveDrive,
    addManualDrive,
    updateDrive,
    updateDriveMeta,
    deleteDrive,
    addSavedEscort,
    removeSavedEscort,
    exportBackupJson,
    importBackupJson,
    refreshActiveDriveFromStorage,
  };
}
