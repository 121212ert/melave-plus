import React from 'react';
import { Moon, Sun } from 'lucide-react';
import type { HoursSummary } from '../types/driving';
import { formatMinutesHHMM } from '../utils/melaveLogic';

interface HoursSummaryCardsProps {
  summary: HoursSummary;
}

const GOAL_RING_RADIUS = 32;
const GOAL_RING_CIRCUMFERENCE = 2 * Math.PI * GOAL_RING_RADIUS;

interface GoalRingTileProps {
  testId: string;
  percent: number;
  title: string;
  remainingText: string;
  strokeClass: string;
}

const GoalRingTile: React.FC<GoalRingTileProps> = ({
  testId,
  percent,
  title,
  remainingText,
  strokeClass,
}) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = GOAL_RING_CIRCUMFERENCE - (clamped / 100) * GOAL_RING_CIRCUMFERENCE;

  return (
    <div
      data-testid={testId}
      className="flex min-w-0 flex-col items-center gap-1 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center dark:border-[#1E293B] dark:bg-[#1E293B]/60"
    >
      <div className="relative flex h-14 w-14 items-center justify-center">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={GOAL_RING_RADIUS}
            fill="none"
            strokeWidth="6"
            className="stroke-[#E2E8F0] dark:stroke-[#334155]"
          />
          <circle
            cx="40"
            cy="40"
            r={GOAL_RING_RADIUS}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={GOAL_RING_CIRCUMFERENCE}
            strokeDashoffset={offset}
            className={`${strokeClass} transition-[stroke-dashoffset] duration-500 ease-out`}
          />
        </svg>
        <span className="absolute tabular-nums text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          {clamped}%
        </span>
      </div>
      <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
        {title}
      </span>
      <span className="tabular-nums text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] whitespace-nowrap">
        {remainingText}
      </span>
    </div>
  );
};

export const HoursSummaryCards: React.FC<HoursSummaryCardsProps> = ({ summary }) => {
  return (
    <section
      aria-label="סיכום שעות נהיגה"
      className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#0F172A]"
    >
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
          יעד הצהרת 50 שעות
        </span>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span
            data-testid="summary-total-hours"
            className="tabular-nums text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            סה״כ נצברו: {formatMinutesHHMM(summary.totalMinutes)} שעות
          </span>
          <span
            data-testid="summary-drive-count"
            className="tabular-nums text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
          >
            {summary.driveCount} נסיעות
            {summary.driveCount > 0
              ? ` · ממוצע ${formatMinutesHHMM(summary.averageMinutes)}`
              : ''}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span data-testid="summary-day-hours" className="inline-flex items-center gap-1 tabular-nums">
            <Sun className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
            <span>יום: {formatMinutesHHMM(summary.dayMinutes)} ש׳</span>
          </span>
          <span aria-hidden="true">·</span>
          <span data-testid="summary-night-hours" className="inline-flex items-center gap-1 tabular-nums">
            <Moon className="h-3.5 w-3.5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>לילה: {formatMinutesHHMM(summary.nightMinutes)} ש׳</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <GoalRingTile
          testId="goal-total-ring"
          percent={summary.goalTotalPercent}
          title="סה״כ (50 ש׳)"
          remainingText={
            summary.remainingTotalMinutes === 0
              ? 'הושלם!'
              : `נותרו ${formatMinutesHHMM(summary.remainingTotalMinutes)}`
          }
          strokeClass="stroke-[#0284C7] dark:stroke-[#38BDF8]"
        />

        <GoalRingTile
          testId="goal-day-ring"
          percent={summary.goalDayPercent}
          title="יום (35 ש׳)"
          remainingText={
            summary.remainingDayMinutes === 0
              ? 'הושלם!'
              : `נותרו ${formatMinutesHHMM(summary.remainingDayMinutes)}`
          }
          strokeClass="stroke-[#F97316]"
        />

        <GoalRingTile
          testId="goal-night-ring"
          percent={summary.goalNightPercent}
          title="לילה (15 ש׳)"
          remainingText={
            summary.remainingNightMinutes === 0
              ? 'הושלם!'
              : `נותרו ${formatMinutesHHMM(summary.remainingNightMinutes)}`
          }
          strokeClass="stroke-[#0369A1] dark:stroke-[#818CF8]"
        />
      </div>
    </section>
  );
};
