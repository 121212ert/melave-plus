import React from 'react';
import { Moon, Sun } from 'lucide-react';
import type { HoursSummary } from '../types/driving';
import { formatHoursCompact, formatMinutesHebrew } from '../utils/melaveLogic';
import { CircularProgressRing } from './CircularProgressRing';

interface HoursSummaryCardsProps {
  summary: HoursSummary;
}

export const HoursSummaryCards: React.FC<HoursSummaryCardsProps> = ({ summary }) => {
  return (
    <section
      aria-label="סיכום שעות נהיגה"
      className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Compact single-card header with total, Day/Night split, and count/avg */}
      <div className="flex flex-wrap items-end justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">
            סה״כ שעות נהיגה
          </div>
          <div
            data-testid="summary-total-hours"
            className="mt-0.5 tabular-nums text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl"
          >
            {formatMinutesHebrew(summary.totalMinutes)}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 sm:text-xs">
          <span data-testid="summary-day-hours" className="inline-flex items-center gap-1 tabular-nums">
            <Sun className="h-3 w-3 text-amber-500 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>יום: {formatMinutesHebrew(summary.dayMinutes)}</span>
          </span>
          <span data-testid="summary-night-hours" className="inline-flex items-center gap-1 tabular-nums">
            <Moon className="h-3 w-3 text-indigo-400 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>לילה: {formatMinutesHebrew(summary.nightMinutes)}</span>
          </span>
          <span data-testid="summary-drive-count" className="tabular-nums text-slate-500 dark:text-slate-400">
            {summary.driveCount} נסיעות
            {summary.driveCount > 0 ? ` · ממוצע: ${formatMinutesHebrew(summary.averageMinutes)}` : ''}
          </span>
        </div>
      </div>

      {/* 3 Circular rings for the 50-hour declaration goal */}
      <div className="mt-3">
        <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            יעד הצהרת 50 שעות
          </span>
          <span>נותרו בכל יעד</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:gap-4">
          <CircularProgressRing
            testId="goal-total-ring"
            percent={summary.goalTotalPercent}
            centerPrimary={
              summary.remainingTotalMinutes === 0
                ? 'הושלם'
                : formatHoursCompact(summary.remainingTotalMinutes)
            }
            centerSecondary={summary.remainingTotalMinutes === 0 ? '50/50 ש׳' : 'נותרו'}
            label="סה״כ (50 ש׳)"
            strokeColorClass="text-sky-500 dark:text-sky-400"
            size={74}
            strokeWidth={6}
          />

          <CircularProgressRing
            testId="goal-day-ring"
            percent={summary.goalDayPercent}
            centerPrimary={
              summary.remainingDayMinutes === 0
                ? 'הושלם'
                : formatHoursCompact(summary.remainingDayMinutes)
            }
            centerSecondary={summary.remainingDayMinutes === 0 ? '35/35 ש׳' : 'נותרו'}
            label="יום (35 ש׳)"
            strokeColorClass="text-amber-500 dark:text-amber-400"
            size={74}
            strokeWidth={6}
          />

          <CircularProgressRing
            testId="goal-night-ring"
            percent={summary.goalNightPercent}
            centerPrimary={
              summary.remainingNightMinutes === 0
                ? 'הושלם'
                : formatHoursCompact(summary.remainingNightMinutes)
            }
            centerSecondary={summary.remainingNightMinutes === 0 ? '15/15 ש׳' : 'נותרו'}
            label="לילה (15 ש׳)"
            strokeColorClass="text-indigo-500 dark:text-indigo-400"
            size={74}
            strokeWidth={6}
          />
        </div>
      </div>
    </section>
  );
};
