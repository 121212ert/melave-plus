import React from 'react';

interface CircularProgressRingProps {
  percent: number;
  centerPrimary: string;
  centerSecondary?: string;
  label: string;
  sublabel?: string;
  strokeColorClass: string;
  size?: number;
  strokeWidth?: number;
  testId?: string;
}

export const CircularProgressRing: React.FC<CircularProgressRingProps> = ({
  percent,
  centerPrimary,
  centerSecondary,
  label,
  sublabel,
  strokeColorClass,
  size = 116,
  strokeWidth = 8,
  testId,
}) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div data-testid={testId} className="flex flex-col items-center text-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`${strokeColorClass} transition-[stroke-dashoffset] duration-500 ease-out`}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-1.5">
          <span
            className={`tabular-nums font-extrabold leading-none text-slate-900 dark:text-white ${
              size >= 92 ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'
            }`}
          >
            {centerPrimary}
          </span>
          {centerSecondary && (
            <span className="mt-0.5 text-[10px] font-medium leading-tight text-slate-500 dark:text-slate-400">
              {centerSecondary}
            </span>
          )}
        </div>
      </div>

      <div className="mt-1.5 space-y-0.5">
        <div className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">{label}</div>
        <div className="tabular-nums text-[11px] font-bold text-slate-600 dark:text-slate-300 sm:text-xs">
          {clamped}%
        </div>
        {sublabel && (
          <div className="text-[10px] leading-tight text-balance text-slate-500 dark:text-slate-400 sm:text-[11px]">
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
};
