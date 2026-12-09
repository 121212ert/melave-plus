import React, { useState } from 'react';
import { CheckCircle2, Moon, Sun, X } from 'lucide-react';
import type { DriveLog } from '../types/driving';
import { formatMinutesHebrew } from '../utils/melaveLogic';

interface DriveCompletionSheetProps {
  drive: DriveLog;
  savedEscorts: string[];
  onSaveDetails: (driveId: string, escortName: string, notes: string) => void;
  onClose: () => void;
}

export const DriveCompletionSheet: React.FC<DriveCompletionSheetProps> = ({
  drive,
  savedEscorts,
  onSaveDetails,
  onClose,
}) => {
  const [escortName, setEscortName] = useState(drive.escortName);
  const [notes, setNotes] = useState(drive.notes);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveDetails(drive.id, escortName, notes);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full rounded-t-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl safe-bottom-inset sm:max-w-md sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" aria-hidden="true" />
            <div>
              <h2 id="completion-sheet-title" className="text-lg font-extrabold">
                הנסיעה נשמרה בהצלחה
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {drive.startTimeLabel}–{drive.endTimeLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור סיכום נסיעה"
            className="flex min-h-[44px] min-w-[44px] -m-2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary box */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            סה״כ זמן נהיגה שנצבר
          </div>
          <div className="mt-1 tabular-nums text-2xl font-extrabold text-slate-900 dark:text-white">
            {formatMinutesHebrew(drive.totalMinutes)}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1 tabular-nums">
              <Sun className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
              <span>יום: {formatMinutesHebrew(drive.dayMinutes)}</span>
            </span>
            <span className="flex items-center gap-1 tabular-nums">
              <Moon className="h-3.5 w-3.5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>לילה: {formatMinutesHebrew(drive.nightMinutes)}</span>
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="completion-escort"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              שם המלווה (אופציונלי)
            </label>
            {savedEscorts.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {savedEscorts.map((escort) => {
                  const selected = escortName.trim() === escort;
                  return (
                    <button
                      key={escort}
                      type="button"
                      onClick={() => setEscortName(selected ? '' : escort)}
                      className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {escort}
                    </button>
                  );
                })}
              </div>
            )}
            <input
              id="completion-escort"
              type="text"
              value={escortName}
              onChange={(e) => setEscortName(e.target.value)}
              placeholder="הקלד שם מלווה או בחר למעלה"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="completion-notes"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              הערה / מסלול (אופציונלי)
            </label>
            <input
              id="completion-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="למשל: כביש 4, תרגול חניות..."
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              className="min-h-[48px] flex-1 rounded-xl bg-[#0369A1] px-4 py-3 text-sm font-bold text-white hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:text-[#0B1120] dark:hover:bg-sky-300"
            >
              שמור פרטים
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              סיום
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
