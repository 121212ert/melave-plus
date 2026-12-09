import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Moon,
  Play,
  Plus,
  Settings,
  ShieldCheck,
  Square,
  Sun,
  X,
} from 'lucide-react';
import type { ActiveDriveSession, MelaveStatusInfo, ThemeMode } from '../types/driving';
import { formatShortDotDate, formatStopwatch, formatTimeHHMM } from '../utils/melaveLogic';
import { HeroRoadAnimation } from './HeroRoadAnimation';

interface HeroMelaveSectionProps {
  status: MelaveStatusInfo;
  activeDrive: ActiveDriveSession | null;
  elapsedMs: number;
  isNightNow: boolean;
  theme: ThemeMode;
  onStartDrive: () => void;
  onStopDrive: () => void;
  onCancelDrive: () => void;
  onAddManual: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

const HERO_RING_RADIUS = 32;
const HERO_RING_CIRCUMFERENCE = 2 * Math.PI * HERO_RING_RADIUS;

export const HeroMelaveSection: React.FC<HeroMelaveSectionProps> = ({
  status,
  activeDrive,
  elapsedMs,
  isNightNow,
  theme,
  onStartDrive,
  onStopDrive,
  onCancelDrive,
  onAddManual,
  onToggleTheme,
  onOpenSettings,
}) => {
  const [confirmCancel, setConfirmCancel] = useState(false);

  const dayClamped = Math.min(100, Math.max(0, status.dayMelave.progressPercent));
  const dayOffset = HERO_RING_CIRCUMFERENCE - (dayClamped / 100) * HERO_RING_CIRCUMFERENCE;

  const nightClamped = Math.min(100, Math.max(0, status.nightMelave.progressPercent));
  const nightOffset = HERO_RING_CIRCUMFERENCE - (nightClamped / 100) * HERO_RING_CIRCUMFERENCE;

  let heroPrimaryValue = '—';
  let heroSubtitle = 'הגדר תאריך התחלה כדי לחשב את ימי המלווה';

  if (status.hasTestDate) {
    if (status.phase === 'completed') {
      heroPrimaryValue = '0';
      heroSubtitle = 'הושלמו 6 חודשי מלווה · פטור ממלווה';
    } else if (status.phase === 'night_only') {
      heroPrimaryValue = String(status.nightMelave.daysRemaining);
      heroSubtitle = 'ימים לסיום מלווה לילה';
    } else if (status.phase === 'pre_start') {
      heroPrimaryValue = String(status.dayMelave.daysRemaining);
      heroSubtitle = status.effectiveStartDate
        ? `ימי מלווה יום · מתחיל ב-${formatShortDotDate(status.effectiveStartDate)}`
        : 'ימים לסיום מלווה יום';
    } else {
      heroPrimaryValue = String(status.dayMelave.daysRemaining);
      heroSubtitle = 'ימים לסיום מלווה יום';
    }
  }

  return (
    <>
      <section
        aria-label="מצב מלווה ונהיגה חיה"
        data-testid="melave-status-card"
        className="hero-blue-grad relative flex flex-col overflow-hidden rounded-b-[28px] text-white shadow-lg shadow-sky-900/15 lg:sticky lg:top-6 lg:rounded-[28px]"
      >
        {/* Subtle Multi-Lane Animated Traffic Background */}
        <HeroRoadAnimation isActiveDrive={Boolean(activeDrive)} />

        {/* Top Bar: White Transparent Brand Logo on Right, 2 Glass Outline Icon Buttons on Left */}
        <header className="safe-top-inset relative z-10 flex items-center justify-between gap-3 px-4 pt-4 pb-2">
          <div className="brand-logo-crop brand-logo-white h-8 shrink-0">
            <img
              src="/assets/aistudio/56_d6672def.png"
              alt="עברתי!"
              className="pointer-events-none select-none"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה'}
              className="btn-glass-blue flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-white transition-opacity hover:opacity-90 active:scale-95"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="הגדרות וגיבוי"
              className="btn-glass-blue flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-white transition-opacity hover:opacity-90 active:scale-95"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {activeDrive ? (
          /* Active Live Drive Mode Inside the Blue Hero */
          <div
            data-testid="active-drive-bar"
            className="relative z-10 flex flex-col items-center px-4 pt-4 pb-6 text-center drop-shadow-[0_1px_3px_rgba(7,89,133,0.88)]"
          >
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-100">
              {isNightNow ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" />
                  <span>נסיעה פעילה · שעות לילה (21:00–06:00)</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
                  <span>נסיעה פעילה · נהיגת יום</span>
                </>
              )}
            </div>

            <div
              dir="ltr"
              data-testid="live-stopwatch"
              className="mt-3 tabular-nums text-[54px] font-extrabold leading-none tracking-tight text-white sm:text-[60px]"
            >
              {formatStopwatch(elapsedMs)}
            </div>

            <p className="mt-2 text-xs text-sky-100/90 tabular-nums">
              התחילה בשעה {formatTimeHHMM(new Date(activeDrive.startTimestamp))}
              {status.hasTestDate && !status.nightMelave.completed
                ? ` · נותרו ${status.dayMelave.completed ? status.nightMelave.daysRemaining : status.dayMelave.daysRemaining} ימים`
                : ''}
            </p>

            {/* Primary Stop + Secondary Cancel Controls */}
            <div className="mt-6 flex items-start justify-center gap-7">
              <button
                type="button"
                onClick={onStopDrive}
                className="group flex flex-col items-center gap-1.5"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-lg shadow-rose-950/30 transition-transform duration-150 group-active:scale-95">
                  <Square className="h-6 w-6 fill-current" aria-hidden="true" />
                </span>
                <span className="text-xs font-bold text-white whitespace-nowrap">
                  עצור וסיים נסיעה
                </span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="group flex flex-col items-center gap-1.5 pt-1"
              >
                <span className="btn-glass-blue flex h-14 w-14 items-center justify-center rounded-full text-white transition-transform duration-150 group-active:scale-95">
                  <X className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-white/95 whitespace-nowrap">
                  ביטול נסיעה
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* Idle Melave Hero Mode (60-30-10 Stitch Layout) */
          <>
            {/* Center Hero Counter */}
            <div className="relative z-10 flex flex-col items-center gap-1 px-4 pt-2 pb-3 text-center drop-shadow-[0_1px_3px_rgba(7,89,133,0.88)]">
              <span className="text-xs font-semibold text-white/90">
                {status.phaseLabel}
              </span>
              <span className="hero-counter-xl tabular-nums text-white">
                {heroPrimaryValue}
              </span>
              <span className="text-sm font-normal text-white/95">
                {heroSubtitle}
              </span>
            </div>

            {/* Dual Circular Melave Progress Rings (Day Orange, Night White) */}
            {status.hasTestDate ? (
              <div className="relative z-10 grid grid-cols-2 gap-2 px-4 pb-4">
                {/* Ring 1: Day Melave (Vibrant Orange #F97316) */}
                <div
                  data-testid="day-melave-ring"
                  className="btn-glass-blue flex items-center gap-2.5 rounded-2xl p-3"
                >
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                      <circle
                        cx="40"
                        cy="40"
                        r={HERO_RING_RADIUS}
                        fill="none"
                        strokeWidth="6"
                        stroke="rgba(255,255,255,0.22)"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r={HERO_RING_RADIUS}
                        fill="none"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={HERO_RING_CIRCUMFERENCE}
                        strokeDashoffset={dayOffset}
                        stroke={status.dayMelave.completed ? '#10B981' : '#F97316'}
                        className="transition-[stroke-dashoffset] duration-500 ease-out"
                      />
                    </svg>
                    <span className="absolute tabular-nums text-xs font-bold text-white">
                      {status.dayMelave.completed ? '✓' : status.dayMelave.daysRemaining}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="text-xs font-bold text-white">מלווה יום</span>
                    <span className="tabular-nums text-xs text-white/95">
                      {status.dayMelave.completed
                        ? 'פטור ביום'
                        : `${status.dayMelave.daysRemaining} ימים`}
                    </span>
                    {status.dayMelave.endDate && (
                      <span className="tabular-nums text-[11px] text-white/85 truncate">
                        עד {formatShortDotDate(status.dayMelave.endDate)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Ring 2: Night Melave (Crisp White #FFFFFF) */}
                <div
                  data-testid="night-melave-ring"
                  className="btn-glass-blue flex items-center gap-2.5 rounded-2xl p-3"
                >
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                      <circle
                        cx="40"
                        cy="40"
                        r={HERO_RING_RADIUS}
                        fill="none"
                        strokeWidth="6"
                        stroke="rgba(255,255,255,0.22)"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r={HERO_RING_RADIUS}
                        fill="none"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={HERO_RING_CIRCUMFERENCE}
                        strokeDashoffset={nightOffset}
                        stroke={status.nightMelave.completed ? '#10B981' : '#FFFFFF'}
                        className="transition-[stroke-dashoffset] duration-500 ease-out"
                      />
                    </svg>
                    <span className="absolute tabular-nums text-xs font-bold text-white">
                      {status.nightMelave.completed ? '✓' : status.nightMelave.daysRemaining}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="text-xs font-bold text-white">מלווה לילה</span>
                    <span className="tabular-nums text-xs text-white/95">
                      {status.nightMelave.completed
                        ? 'פטור בלילה'
                        : `${status.nightMelave.daysRemaining} ימים`}
                    </span>
                    {status.nightMelave.endDate && (
                      <span className="tabular-nums text-[11px] text-white/85 truncate">
                        עד {formatShortDotDate(status.nightMelave.endDate)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative z-10 flex justify-center px-4 pb-4">
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="btn-glass-blue min-h-[44px] rounded-xl px-5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
                >
                  הגדר תאריך התחלה
                </button>
              </div>
            )}

            {/* Quick Action Circle Row (2 circular buttons) */}
            <div className="relative z-10 flex items-start justify-center gap-8 px-4 pb-4 text-center">
              <button
                type="button"
                onClick={onStartDrive}
                className="group flex flex-col items-center gap-1.5"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F97316] text-white shadow-lg shadow-orange-950/25 transition-transform duration-150 group-active:scale-95">
                  <Play className="h-7 w-7 fill-current translate-x-[1px]" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-white whitespace-nowrap">
                  התחל נסיעה
                </span>
              </button>

              <button
                type="button"
                onClick={onAddManual}
                className="group flex flex-col items-center gap-1.5 pt-1"
              >
                <span className="btn-glass-blue flex h-14 w-14 items-center justify-center rounded-full text-white transition-transform duration-150 group-active:scale-95">
                  <Plus className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-white whitespace-nowrap">
                  הוסף נסיעה מהעבר
                </span>
              </button>
            </div>
          </>
        )}

        {/* Bottom Status Strip (#0C4A6E) */}
        <div
          data-testid="escort-now-indicator"
          className="hero-strip-dark relative z-10 flex items-center justify-center gap-1.5 px-4 py-2 text-center"
        >
          {status.phase === 'completed' || !status.escortRequiredNow ? (
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
          ) : status.phase === 'pre_start' ? (
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#F97316]" aria-hidden="true" />
          )}
          <span className="text-xs font-semibold text-white">
            {status.escortNowLabel} ({status.escortNowReason})
          </span>
        </div>
      </section>

      {confirmCancel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-drive-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
            <div className="flex items-start justify-between gap-3">
              <h2 id="cancel-drive-title" className="text-lg font-bold">
                לבטל את הנסיעה הפעילה?
              </h2>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                aria-label="סגור חלונית ביטול"
                className="flex min-h-[44px] min-w-[44px] -m-2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              הזמן שנמדד עד כה יימחק ולא יישמר ביומן הנסיעות שלך.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmCancel(false);
                  onCancelDrive();
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-500"
              >
                כן, בטל נסיעה
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-transparent px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                המשך נהיגה
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
