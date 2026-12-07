import React, { useState } from 'react';
import { Moon, Play, Settings, Square, Sun, X } from 'lucide-react';
import type { ActiveDriveSession, ThemeMode } from '../types/driving';
import { formatStopwatch } from '../utils/melaveLogic';

interface TopActiveDriveBarProps {
  activeDrive: ActiveDriveSession | null;
  elapsedMs: number;
  isNightNow: boolean;
  theme: ThemeMode;
  onStartDrive: () => void;
  onStopDrive: () => void;
  onCancelDrive: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export const TopActiveDriveBar: React.FC<TopActiveDriveBarProps> = ({
  activeDrive,
  elapsedMs,
  isNightNow,
  theme,
  onStartDrive,
  onStopDrive,
  onCancelDrive,
  onToggleTheme,
  onOpenSettings,
}) => {
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (activeDrive) {
    return (
      <>
        <header
          data-testid="active-drive-bar"
          className="sticky top-0 z-40 safe-top-inset border-b border-sky-500/30 bg-slate-900/95 text-white backdrop-blur-md dark:bg-[#0F172A]/95"
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-3 py-1.5 sm:gap-3 sm:px-4 sm:py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
                {isNightNow ? (
                  <>
                    <Moon className="h-3.5 w-3.5 shrink-0 text-indigo-300" aria-hidden="true" />
                    <span className="truncate">לילה · 21:00–06:00</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                    <span className="truncate">נהיגת יום</span>
                  </>
                )}
              </div>
              <div
                dir="ltr"
                data-testid="live-stopwatch"
                className="tabular-nums text-lg font-extrabold tracking-tight text-white leading-tight sm:text-xl"
              >
                {formatStopwatch(elapsedMs)}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0 sm:px-3"
              >
                ביטול נסיעה
              </button>
              <button
                type="button"
                onClick={onStopDrive}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-rose-500 active:scale-[0.98] whitespace-nowrap shrink-0 sm:px-3.5 sm:text-sm"
              >
                <Square className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>עצור וסיים נסיעה</span>
              </button>
            </div>
          </div>
        </header>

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
                  className="min-h-[44px] flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-500"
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
  }

  return (
    <>
      <header className="sticky top-0 z-30 safe-top-inset border-b border-slate-200/80 bg-slate-50/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1120]/90">
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-between gap-3 px-3 sm:h-13 sm:px-4">
          <div className="brand-logo-crop h-7.5 shrink-0 sm:h-8">
            <img
              src="/assets/aistudio/56_d6672def.png"
              alt="עברתי!"
              className="pointer-events-none select-none"
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה'}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5 sm:h-5 sm:w-5" /> : <Moon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="הגדרות וגיבוי"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Settings className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-3 pt-2.5 sm:px-4 sm:pt-3">
        <button
          type="button"
          onClick={onStartDrive}
          className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-sky-600/20 transition-all hover:bg-sky-500 active:scale-[0.99] sm:min-h-[48px] sm:text-base dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950"
        >
          <Play className="h-4 w-4 fill-current shrink-0 sm:h-4.5 sm:w-4.5" aria-hidden="true" />
          <span>התחל נסיעה</span>
        </button>
      </div>
    </>
  );
};
