export type ThemeMode = 'dark' | 'light';

export type MelavePhase = 'pre_start' | 'full' | 'night_only' | 'completed';

export type DateAnchorMode = 'test_pass' | 'license_issue';

export type DriveEntryMode = 'live' | 'manual_range' | 'manual_duration';

export type DriveClassification = 'day' | 'night' | 'mixed';

export interface UserSettings {
  testPassDate: string | null; // YYYY-MM-DD (test pass date or license issue date depending on dateAnchorMode)
  dateAnchorMode?: DateAnchorMode;
  phase1EndOverride: string | null; // YYYY-MM-DD
  phase2EndOverride: string | null; // YYYY-MM-DD
  theme: ThemeMode;
  savedEscorts: string[];
  onboardingDismissed: boolean;
}

export interface ActiveDriveSession {
  id: string;
  startTimestamp: number; // Unix epoch ms
}

export interface DriveLog {
  id: string;
  date: string; // YYYY-MM-DD
  startTimestamp: number; // Unix epoch ms
  endTimestamp: number; // Unix epoch ms
  startTimeLabel: string; // HH:MM or '' for manual_duration
  endTimeLabel: string; // HH:MM or '' for manual_duration
  totalMinutes: number;
  dayMinutes: number;
  nightMinutes: number;
  classification: DriveClassification;
  entryMode: DriveEntryMode;
  escortName: string;
  notes: string;
  createdAt: number;
}

export interface MelaveTrackProgress {
  endDate: string | null;
  totalDays: number;
  elapsedDays: number;
  daysRemaining: number;
  progressPercent: number;
  completed: boolean;
}

export interface MelaveStatusInfo {
  hasTestDate: boolean;
  phase: MelavePhase;
  phaseLabel: string;
  phaseDescription: string;
  effectiveStartDate: string | null;
  phase1EndDate: string | null;
  phase2EndDate: string | null;
  dayMelave: MelaveTrackProgress;
  nightMelave: MelaveTrackProgress;
  daysRemainingInPhase: number;
  daysRemainingTotal: number;
  totalDurationDays: number;
  elapsedDays: number;
  progressPercent: number;
  escortRequiredNow: boolean;
  isNightHoursNow: boolean;
  escortNowLabel: string;
  escortNowReason: string;
}

export interface HoursSummary {
  totalMinutes: number;
  dayMinutes: number;
  nightMinutes: number;
  driveCount: number;
  averageMinutes: number;
  goalTotalMinutes: number;
  goalDayMinutes: number;
  goalNightMinutes: number;
  remainingTotalMinutes: number;
  remainingDayMinutes: number;
  remainingNightMinutes: number;
  goalTotalPercent: number;
  goalDayPercent: number;
  goalNightPercent: number;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  settings: UserSettings;
  drives: DriveLog[];
}
