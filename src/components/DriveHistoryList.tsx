import React, { useState } from 'react';
import { Moon, Pencil, Plus, Sun, Trash2 } from 'lucide-react';
import type { DriveLog } from '../types/driving';
import { formatHebrewDate, formatMinutesHebrew } from '../utils/melaveLogic';

interface DriveHistoryListProps {
  drives: DriveLog[];
  onAddManual: () => void;
  onEditDrive: (drive: DriveLog) => void;
  onDeleteDrive: (driveId: string) => void;
}

export const DriveHistoryList: React.FC<DriveHistoryListProps> = ({
  drives,
  onAddManual,
  onEditDrive,
  onDeleteDrive,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <section aria-label="יומן והיסטוריית נסיעות" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
            היסטוריית נסיעות
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
            רשימה כרונולוגית מהנסיעה האחרונה אחורה
          </p>
        </div>

        <button
          type="button"
          onClick={onAddManual}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-500/20 sm:px-4 sm:text-sm dark:text-sky-300 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>הוסף נסיעה מהעבר</span>
        </button>
      </div>

      {drives.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-5 text-center sm:p-6 dark:border-slate-700 dark:bg-slate-900/50">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200 sm:text-base">
            עדיין לא תועדו נסיעות ביומן
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            לחץ על &quot;התחל נסיעה&quot; בראש המסך בזמן נהיגה, או הוסף נסיעה שכבר ביצעת.
          </p>
        </div>
      ) : (
        <ul data-testid="drive-history-list" className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {drives.map((drive) => {
            const isDeleting = confirmDeleteId === drive.id;

            return (
              <li key={drive.id} className="p-3 sm:p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    {/* Clean unboxed metadata row */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {formatHebrewDate(drive.date)}
                      </span>
                      <span aria-hidden="true">·</span>
                      {drive.startTimeLabel && drive.endTimeLabel ? (
                        <span dir="ltr" className="tabular-nums">
                          {drive.startTimeLabel}–{drive.endTimeLabel}
                        </span>
                      ) : (
                        <span>הוזן לפי משך</span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        {drive.classification === 'night' ? (
                          <>
                            <Moon className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                            <span className="text-indigo-600 dark:text-indigo-300">לילה</span>
                          </>
                        ) : drive.classification === 'mixed' ? (
                          <>
                            <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                            <Moon className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                            <span className="text-sky-600 dark:text-sky-300">משולב (יום ולילה)</span>
                          </>
                        ) : (
                          <>
                            <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                            <span className="text-amber-700 dark:text-amber-300">יום</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="tabular-nums text-base font-extrabold text-slate-900 dark:text-white">
                        {formatMinutesHebrew(drive.totalMinutes)}
                      </span>
                      {drive.classification === 'mixed' && (
                        <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                          יום: {formatMinutesHebrew(drive.dayMinutes)} · לילה: {formatMinutesHebrew(drive.nightMinutes)}
                        </span>
                      )}
                    </div>

                    {(drive.escortName || drive.notes) && (
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        {drive.escortName && <span>מלווה: {drive.escortName}</span>}
                        {drive.escortName && drive.notes && <span aria-hidden="true"> · </span>}
                        {drive.notes && <span className="text-slate-500 dark:text-slate-400">{drive.notes}</span>}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditDrive(drive)}
                      aria-label={`ערוך נסיעה מתאריך ${formatHebrewDate(drive.date)}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(isDeleting ? null : drive.id)}
                      aria-label={`מחק נסיעה מתאריך ${formatHebrewDate(drive.date)}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isDeleting && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-rose-700 dark:text-rose-300">
                      למחוק את הנסיעה הזו לצמיתות?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeleteDrive(drive.id);
                        }}
                        className="min-h-[36px] rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-500"
                      >
                        מחק
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-white/60 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        ביטול
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
