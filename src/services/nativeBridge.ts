import { App as CapApp } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ActiveDriveSession, ThemeMode } from '../types/driving';

const ONGOING_DRIVE_NOTIFICATION_ID = 1001;
const DRIVE_CHANNEL_ID = 'melave_active_drive';

interface WidgetBridgePlugin {
  syncWidgetState(options: { isActive: boolean; startTimestamp: number }): Promise<void>;
  exportBackupFile(options: {
    filename: string;
    content: string;
  }): Promise<{ method: 'downloads' | 'share'; filename: string }>;
  shareBackupFile(options: {
    filename: string;
    content: string;
  }): Promise<{ method: 'share'; filename: string }>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function getStoredValue(key: string): Promise<string | null> {
  if (isNative()) {
    try {
      const { value } = await Preferences.get({ key });
      return value ?? null;
    } catch {
      // Fall back to localStorage below
    }
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function setStoredValue(key: string, value: string): Promise<void> {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors in restricted web contexts
  }
  if (isNative()) {
    try {
      await Preferences.set({ key, value });
    } catch {
      // Fallback already persisted to localStorage
    }
  }
}

export async function removeStoredValue(key: string): Promise<void> {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
  if (isNative()) {
    try {
      await Preferences.remove({ key });
    } catch {
      // Ignore
    }
  }
}

export async function syncNativeWidget(activeDrive: ActiveDriveSession | null): Promise<void> {
  if (!isNative()) return;

  try {
    await WidgetBridge.syncWidgetState({
      isActive: Boolean(activeDrive),
      startTimestamp: activeDrive?.startTimestamp ?? 0,
    });
  } catch {
    // Safe no-op if native WidgetBridge plugin isn't present in current build
  }
}

export async function exportNativeBackupFile(
  filename: string,
  content: string
): Promise<{ handled: boolean; method?: 'downloads' | 'share'; error?: string }> {
  if (!isNative()) {
    return { handled: false };
  }

  try {
    const res = await WidgetBridge.exportBackupFile({ filename, content });
    return { handled: true, method: res?.method ?? 'downloads' };
  } catch {
    return {
      handled: true,
      error: 'לא הצלחנו לשמור את קובץ הגיבוי בטלפון. ניתן להעתיק את הגיבוי בלחיצה למטה.',
    };
  }
}

export async function shareNativeBackupFile(
  filename: string,
  content: string
): Promise<{ handled: boolean; error?: string }> {
  if (!isNative()) {
    return { handled: false };
  }

  try {
    await WidgetBridge.shareBackupFile({ filename, content });
    return { handled: true };
  } catch {
    return {
      handled: true,
      error: 'לא ניתן לפתוח את חלון השיתוף במכשיר כרגע.',
    };
  }
}

export async function syncNativeStatusBar(theme: ThemeMode): Promise<void> {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B1120' : '#F8FAFC');
    }
    try {
      window.localStorage.setItem('melave_plus_theme', theme);
    } catch {
      // Ignore
    }
  }

  if (!isNative()) return;

  try {
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({
        color: theme === 'dark' ? '#0B1120' : '#F8FAFC',
      });
    }
  } catch {
    // Safe no-op if StatusBar plugin unavailable
  }
}

export async function showOngoingDriveNotification(startTimeLabel: string): Promise<void> {
  if (!isNative()) return;

  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') return;
    }

    // On Android, WidgetBridge + MelaveDriveWidgetProvider already posts the
    // ongoing live-Chronometer notification with a direct Stop action.
    if (Capacitor.getPlatform() === 'android') {
      return;
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          id: ONGOING_DRIVE_NOTIFICATION_ID,
          title: 'עברתי! · נסיעה פעילה',
          body: `התחילה בשעה ${startTimeLabel}. לחץ לחזרה ועצירה בסיום הנסיעה.`,
          channelId: DRIVE_CHANNEL_ID,
          ongoing: true,
          autoCancel: false,
        },
      ],
    });
  } catch {
    // Never block drive tracking if notifications are denied or unavailable
  }
}

export async function dismissOngoingDriveNotification(): Promise<void> {
  if (!isNative()) return;
  if (Capacitor.getPlatform() === 'android') return;

  try {
    await LocalNotifications.cancel({
      notifications: [{ id: ONGOING_DRIVE_NOTIFICATION_ID }],
    });
  } catch {
    // Safe no-op
  }
}

export function registerHardwareBackHandler(shouldConsumeBack: () => boolean): () => void {
  if (!isNative()) {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  CapApp.addListener('backButton', ({ canGoBack }) => {
    if (shouldConsumeBack()) {
      return;
    }
    if (canGoBack) {
      window.history.back();
    } else {
      CapApp.exitApp();
    }
  })
    .then((handle) => {
      if (removed) {
        void handle.remove();
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {
      // Safe no-op
    });

  return () => {
    removed = true;
    if (listenerHandle) {
      void listenerHandle.remove();
    }
  };
}

export function registerWidgetAndResumeHandlers(
  onResumeSync: () => Promise<void> | void,
  onWidgetStopDrive: () => Promise<void> | void,
  onWidgetStartDrive: () => Promise<void> | void
): () => void {
  if (!isNative()) {
    return () => {};
  }

  let removed = false;
  const handles: Array<{ remove: () => Promise<void> }> = [];

  const handleUrl = async (url?: string | null) => {
    if (!url) return;
    if (url.includes('stop-drive')) {
      await onResumeSync();
      await onWidgetStopDrive();
    } else if (url.includes('start-drive')) {
      await onResumeSync();
      await onWidgetStartDrive();
    }
  };

  CapApp.getLaunchUrl()
    .then((launch) => {
      if (!removed && launch?.url) {
        void handleUrl(launch.url);
      }
    })
    .catch(() => {});

  CapApp.addListener('appUrlOpen', ({ url }) => {
    void handleUrl(url);
  })
    .then((h) => {
      if (removed) void h.remove();
      else handles.push(h);
    })
    .catch(() => {});

  CapApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      void onResumeSync();
    }
  })
    .then((h) => {
      if (removed) void h.remove();
      else handles.push(h);
    })
    .catch(() => {});

  return () => {
    removed = true;
    for (const h of handles) {
      void h.remove();
    }
  };
}
