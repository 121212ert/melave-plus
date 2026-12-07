import React from 'react';
import { AlertCircle, CheckCircle2, Moon, ShieldCheck, Sun } from 'lucide-react';
import type { MelaveStatusInfo } from '../types/driving';
import { formatHebrewDate } from '../utils/melaveLogic';
import { CircularProgressRing } from './CircularProgressRing';

interface MelaveStatusCardProps {
  status: MelaveStatusInfo;
  onOpenSettings: () => void;
}

export const MelaveStatusCard: React.FC<MelaveStatusCardProps> = ({
  status,
  onOpenSettings,
}) => {
  if (!status.hasTestDate) {
    return (
      <section
        aria-label="סטטוס תקופת מלווה"
        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {status.phaseLabel}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {status.phaseDescription}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-500 whitespace-nowrap shrink-0 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            הגדר תאריך טסט
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="סטטוס תקופת מלווה"
      data-testid="melave-status-card"
      className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Top phase + live escort requirement line */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {status.phaseLabel}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {status.phaseDescription}
          </p>
        </div>

        <div
          data-testid="escort-now-indicator"
          className={`flex items-center gap-2 text-xs font-bold ${
            status.phase === 'completed' || !status.escortRequiredNow
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        >
          {status.phase === 'completed' ? (
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : status.escortRequiredNow ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{status.escortNowLabel}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
            {status.isNightHoursNow ? (
              <Moon className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />
            ) : (
              <Sun className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
            )}
            <span>{status.escortNowReason}</span>
          </span>
        </div>
      </div>

      {/* Dual circular rings: Day Melave vs Night Melave */}
      <div className="mt-5 grid grid-cols-2 gap-4 sm:gap-8">
        <CircularProgressRing
          testId="day-melave-ring"
          percent={status.dayMelave.progressPercent}
          centerPrimary={status.dayMelave.completed ? 'הושלם' : String(status.dayMelave.daysRemaining)}
          centerSecondary={status.dayMelave.completed ? 'פטור ביום' : 'ימים נותרו'}
          label="מלווה יום"
          sublabel={
            status.dayMelave.endDate
              ? `\u206606:00–21:00\u2069 · עד ${formatHebrewDate(status.dayMelave.endDate)}`
              : '\u206606:00–21:00\u2069'
          }
          strokeColorClass={
            status.dayMelave.completed
              ? 'text-emerald-500 dark:text-emerald-400'
              : 'text-amber-500 dark:text-amber-400'
          }
          size={120}
          strokeWidth={8}
        />

        <CircularProgressRing
          testId="night-melave-ring"
          percent={status.nightMelave.progressPercent}
          centerPrimary={
            status.nightMelave.completed ? 'הושלם' : String(status.nightMelave.daysRemaining)
          }
          centerSecondary={status.nightMelave.completed ? 'פטור בלילה' : 'ימים נותרו'}
          label="מלווה לילה"
          sublabel={
            status.nightMelave.endDate
              ? `\u206621:00–06:00\u2069 · עד ${formatHebrewDate(status.nightMelave.endDate)}`
              : '\u206621:00–06:00\u2069'
          }
          strokeColorClass={
            status.nightMelave.completed
              ? 'text-emerald-500 dark:text-emerald-400'
              : 'text-indigo-500 dark:text-indigo-400'
          }
          size={120}
          strokeWidth={8}
        />
      </div>
    </section>
  );
};
