import type {
  DateAnchorMode,
  DriveClassification,
  DriveLog,
  HoursSummary,
  MelavePhase,
  MelaveStatusInfo,
  MelaveTrackProgress,
  UserSettings,
} from '../types/driving';

export const NIGHT_START_HOUR = 21; // 21:00
export const NIGHT_END_HOUR = 6; // 06:00
export const GOAL_TOTAL_MINUTES = 50 * 60; // 3000
export const GOAL_DAY_MINUTES = 35 * 60; // 2100
export const GOAL_NIGHT_MINUTES = 15 * 60; // 900

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_SPLIT_MINUTES = 24 * 60 * 7;

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addCalendarDays(dateStr: string, daysToAdd: number): string {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + daysToAdd);
  return toLocalDateString(date);
}

export function addCalendarMonths(dateStr: string, monthsToAdd: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetMonthIndex = m - 1 + monthsToAdd;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const daysInTargetMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, daysInTargetMonth);
  return toLocalDateString(new Date(targetYear, normalizedMonth, clampedDay));
}

export function getEffectiveMelaveStartDate(
  anchorDate: string | null,
  mode: DateAnchorMode = 'license_issue'
): string | null {
  if (!anchorDate) return null;
  return mode === 'test_pass' ? addCalendarDays(anchorDate, 1) : anchorDate;
}

export function getMelaveDatePreview(
  anchorDate: string | null,
  mode: DateAnchorMode = 'test_pass',
  phase1Override?: string | null,
  phase2Override?: string | null
): {
  effectiveStartDate: string | null;
  dayEndDate: string | null;
  nightEndDate: string | null;
} {
  const effectiveStartDate = getEffectiveMelaveStartDate(anchorDate, mode);
  if (!effectiveStartDate) {
    return {
      effectiveStartDate: null,
      dayEndDate: null,
      nightEndDate: null,
    };
  }
  return {
    effectiveStartDate,
    dayEndDate: phase1Override || addCalendarMonths(effectiveStartDate, 3),
    nightEndDate: phase2Override || addCalendarMonths(effectiveStartDate, 6),
  };
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDate(fromDateStr);
  const to = parseLocalDate(toDateStr);
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
}

export function isNightTime(date: Date): boolean {
  const hour = date.getHours();
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
}

export function splitDayNightMinutes(
  startTimestamp: number,
  endTimestamp: number
): {
  totalMinutes: number;
  dayMinutes: number;
  nightMinutes: number;
  classification: DriveClassification;
} {
  if (
    !Number.isFinite(startTimestamp) ||
    !Number.isFinite(endTimestamp) ||
    endTimestamp <= startTimestamp
  ) {
    return {
      totalMinutes: 0,
      dayMinutes: 0,
      nightMinutes: 0,
      classification: 'day',
    };
  }

  const rawMinutes = Math.round((endTimestamp - startTimestamp) / 60000);
  const totalMinutes = Math.min(Math.max(1, rawMinutes), MAX_SPLIT_MINUTES);

  let dayMinutes = 0;
  let nightMinutes = 0;

  for (let i = 0; i < totalMinutes; i++) {
    const sampleDate = new Date(startTimestamp + i * 60000);
    if (isNightTime(sampleDate)) {
      nightMinutes += 1;
    } else {
      dayMinutes += 1;
    }
  }

  let classification: DriveClassification = 'day';
  if (nightMinutes > 0 && dayMinutes > 0) {
    classification = 'mixed';
  } else if (nightMinutes > 0) {
    classification = 'night';
  }

  return {
    totalMinutes,
    dayMinutes,
    nightMinutes,
    classification,
  };
}

export function buildTimestampsFromRange(
  dateStr: string,
  startTime: string,
  endTime: string
): { startTimestamp: number; endTimestamp: number; crossesMidnight: boolean } {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);

  const startDate = parseLocalDate(dateStr);
  startDate.setHours(sh || 0, sm || 0, 0, 0);

  const endDate = parseLocalDate(dateStr);
  endDate.setHours(eh || 0, em || 0, 0, 0);

  let crossesMidnight = false;
  if (endDate.getTime() <= startDate.getTime()) {
    endDate.setDate(endDate.getDate() + 1);
    crossesMidnight = true;
  }

  return {
    startTimestamp: startDate.getTime(),
    endTimestamp: endDate.getTime(),
    crossesMidnight,
  };
}

function buildTrackProgress(
  startDateStr: string,
  endDateStr: string,
  todayStr: string
): MelaveTrackProgress {
  const totalDays = Math.max(1, diffCalendarDays(startDateStr, endDateStr));
  const rawElapsed = diffCalendarDays(startDateStr, todayStr);
  const elapsedDays = Math.min(Math.max(0, rawElapsed), totalDays);
  const daysRemaining = Math.min(totalDays, Math.max(0, diffCalendarDays(todayStr, endDateStr)));
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((elapsedDays / totalDays) * 100))
  );

  return {
    endDate: endDateStr,
    totalDays,
    elapsedDays,
    daysRemaining,
    progressPercent,
    completed: daysRemaining <= 0,
  };
}

const EMPTY_TRACK: MelaveTrackProgress = {
  endDate: null,
  totalDays: 90,
  elapsedDays: 0,
  daysRemaining: 0,
  progressPercent: 0,
  completed: false,
};

export function getMelaveStatus(settings: UserSettings, now: Date = new Date()): MelaveStatusInfo {
  const nightNow = isNightTime(now);

  if (!settings.testPassDate) {
    return {
      hasTestDate: false,
      phase: 'full',
      phaseLabel: 'הגדר תחילת תקופת מלווה',
      phaseDescription: 'הזן את תאריך מעבר הטסט או תאריך קבלת האישור לנהיגה כדי לחשב מלווה יום ולילה',
      effectiveStartDate: null,
      phase1EndDate: null,
      phase2EndDate: null,
      dayMelave: EMPTY_TRACK,
      nightMelave: { ...EMPTY_TRACK, totalDays: 180 },
      daysRemainingInPhase: 0,
      daysRemainingTotal: 0,
      totalDurationDays: 180,
      elapsedDays: 0,
      progressPercent: 0,
      escortRequiredNow: true,
      isNightHoursNow: nightNow,
      escortNowLabel: 'ממתין להגדרה',
      escortNowReason: 'יש להזין תאריך התחלה',
    };
  }

  const todayStr = toLocalDateString(now);
  const mode: DateAnchorMode = settings.dateAnchorMode ?? 'license_issue';
  const preview = getMelaveDatePreview(
    settings.testPassDate,
    mode,
    settings.phase1EndOverride,
    settings.phase2EndOverride
  );
  const effectiveStartDate = preview.effectiveStartDate!;
  const phase1End = preview.dayEndDate!;
  const phase2End = preview.nightEndDate!;

  const dayMelave = buildTrackProgress(effectiveStartDate, phase1End, todayStr);
  const nightMelave = buildTrackProgress(effectiveStartDate, phase2End, todayStr);

  const daysUntilStart = diffCalendarDays(todayStr, effectiveStartDate);

  let phase: MelavePhase;
  let phaseLabel: string;
  let phaseDescription: string;
  let daysRemainingInPhase: number;
  let escortRequiredNow: boolean;
  let escortNowLabel: string;
  let escortNowReason: string;

  if (daysUntilStart > 0) {
    phase = 'pre_start';
    phaseLabel =
      daysUntilStart === 1
        ? 'תקופת המלווה מתחילה מחר'
        : `תקופת המלווה מתחילה בעוד ${daysUntilStart} ימים`;
    phaseDescription = `לפי תאריך הטסט, המלווה מתחיל ב-${formatHebrewDate(effectiveStartDate)} (יום אחד אחרי הטסט).`;
    daysRemainingInPhase = dayMelave.daysRemaining;
    escortRequiredNow = true;
    escortNowLabel = 'ממתין לתחילת היתר';
    escortNowReason = `תחילת מלווה: ${formatHebrewDate(effectiveStartDate)}`;
  } else if (nightMelave.completed) {
    phase = 'completed';
    phaseLabel = 'המלווה הסתיים בהצלחה';
    phaseDescription = 'פטור ממלווה בכל שעות היממה.';
    daysRemainingInPhase = 0;
    escortRequiredNow = false;
    escortNowLabel = 'פטור ממלווה';
    escortNowReason = 'הושלמו 6 חודשי מלווה';
  } else if (!dayMelave.completed) {
    phase = 'full';
    phaseLabel = 'שלב א׳ · מלווה יום ולילה';
    phaseDescription =
      'נדרש מלווה ביום (\u206606:00–21:00\u2069) ובלילה (\u206621:00–06:00\u2069).';
    daysRemainingInPhase = dayMelave.daysRemaining;
    escortRequiredNow = true;
    escortNowLabel = 'נדרש מלווה כעת';
    escortNowReason = nightNow ? 'שעות לילה · חובת מלווה' : 'שעות יום · חובת מלווה';
  } else {
    phase = 'night_only';
    phaseLabel = 'שלב ב׳ · מלווה לילה בלבד';
    phaseDescription =
      'מלווה יום הסתיים. חובת מלווה חלה רק בלילה (\u206621:00–06:00\u2069).';
    daysRemainingInPhase = nightMelave.daysRemaining;
    escortRequiredNow = nightNow;
    if (nightNow) {
      escortNowLabel = 'נדרש מלווה כעת';
      escortNowReason = 'שעות לילה (\u206621:00–06:00\u2069)';
    } else {
      escortNowLabel = 'מותר לנהוג לבד כעת';
      escortNowReason = 'שעות יום (\u206606:00–21:00\u2069) · פטור ממלווה';
    }
  }

  return {
    hasTestDate: true,
    phase,
    phaseLabel,
    phaseDescription,
    effectiveStartDate,
    phase1EndDate: phase1End,
    phase2EndDate: phase2End,
    dayMelave,
    nightMelave,
    daysRemainingInPhase,
    daysRemainingTotal: nightMelave.daysRemaining,
    totalDurationDays: nightMelave.totalDays,
    elapsedDays: nightMelave.elapsedDays,
    progressPercent: nightMelave.progressPercent,
    escortRequiredNow,
    isNightHoursNow: nightNow,
    escortNowLabel,
    escortNowReason,
  };
}

export function calculateHoursSummary(drives: DriveLog[]): HoursSummary {
  const driveCount = drives.length;
  let totalMinutes = 0;
  let dayMinutes = 0;
  let nightMinutes = 0;

  for (const drive of drives) {
    totalMinutes += drive.totalMinutes;
    dayMinutes += drive.dayMinutes;
    nightMinutes += drive.nightMinutes;
  }

  const averageMinutes = driveCount > 0 ? Math.round(totalMinutes / driveCount) : 0;

  return {
    totalMinutes,
    dayMinutes,
    nightMinutes,
    driveCount,
    averageMinutes,
    goalTotalMinutes: GOAL_TOTAL_MINUTES,
    goalDayMinutes: GOAL_DAY_MINUTES,
    goalNightMinutes: GOAL_NIGHT_MINUTES,
    remainingTotalMinutes: Math.max(0, GOAL_TOTAL_MINUTES - totalMinutes),
    remainingDayMinutes: Math.max(0, GOAL_DAY_MINUTES - dayMinutes),
    remainingNightMinutes: Math.max(0, GOAL_NIGHT_MINUTES - nightMinutes),
    goalTotalPercent: Math.min(100, Math.round((totalMinutes / GOAL_TOTAL_MINUTES) * 100)),
    goalDayPercent: Math.min(100, Math.round((dayMinutes / GOAL_DAY_MINUTES) * 100)),
    goalNightPercent: Math.min(100, Math.round((nightMinutes / GOAL_NIGHT_MINUTES) * 100)),
  };
}

export function formatMinutesHebrew(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;

  if (hours === 0) {
    return mins === 1 ? 'דקה אחת' : `${mins} דק׳`;
  }
  if (mins === 0) {
    return hours === 1 ? 'שעה אחת' : `${hours} שעות`;
  }
  const hourPart = hours === 1 ? 'שעה' : `${hours} שעות`;
  const minPart = mins === 1 ? 'ודקה' : `ו-${mins} דק׳`;
  return `${hourPart} ${minPart}`;
}

export function formatHoursCompact(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.round(totalMinutes));
  if (safeMinutes === 0) return '0 ש׳';
  const hours = safeMinutes / 60;
  return `${hours.toFixed(1).replace(/\.0$/, '')} ש׳`;
}

export function formatStopwatch(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function formatHebrewDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = parseLocalDate(dateStr);
  return new Intl.DateTimeFormat('he-IL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTimeHHMM(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatMinutesHHMM(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function formatCompactBadgeDuration(totalMinutes: number): string {
  const hhmm = formatMinutesHHMM(totalMinutes);
  return totalMinutes < 60 ? `${hhmm} דק׳` : `${hhmm} ש׳`;
}

export function formatShortDotDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d.padStart(2, '0')}.${m.padStart(2, '0')}.${y.slice(-2)}`;
}

export function formatRelativeHebrewDate(dateStr: string, now: Date = new Date()): string {
  if (!dateStr) return '';
  const todayStr = toLocalDateString(now);
  if (dateStr === todayStr) return 'היום';
  if (dateStr === addCalendarDays(todayStr, -1)) return 'אתמול';
  return formatHebrewDate(dateStr);
}
