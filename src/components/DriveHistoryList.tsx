import React, { useState } from 'react';
import { Moon, Pencil, Plus, Sun, Trash2 } from 'lucide-react';
import type { DriveLog } from '../types/driving';
import {
  formatCompactBadgeDuration,
  formatMinutesHHMM,
  formatRelativeHebrewDate,
} from '../utils/melaveLogic';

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
    <section aria-label="יומן והיסטוריית נסיעות" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          היסטוריית נסיעות
        </h2>
        {drives.length > 0 && (
          <span className="tabular-nums text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
            {drives.length} נסיעות
          </span>
        )}
      </div>

      {drives.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#CBD5E1] bg-white/80 p-6 text-center dark:border-[#334155] dark:bg-[#0F172A]/70">
          <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            עדיין לא תועדו נסיעות ביומן
          </p>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            לחץ על &quot;התחל נסיעה&quot; למעלה בזמן נהיגה, או הוסף נסיעה שכבר ביצעת.
          </p>
          <button
            type="button"
            onClick={onAddManual}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0369A1] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:text-[#0B1120]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>הוסף נסיעה מהעבר</span>
          </button>
        </div>
      ) : (
        <ul data-testid="drive-history-list" className="flex flex-col gap-2.5">
          {drives.map((drive) => {
            const isDeleting = confirmDeleteId === drive.id;
            const metaParts: string[] = [];
            if (drive.escortName) {
              metaParts.push(`מלווה: ${drive.escortName}`);
            }
            if (drive.notes) {
              metaParts.push(drive.notes);
            }
            if (drive.classification === 'mixed') {
              metaParts.push(
                `יום ${formatMinutesHHMM(drive.dayMinutes)} · לילה ${formatMinutesHHMM(drive.nightMinutes)}`
              );
            }

            return (
              <li
                key={drive.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 sm:p-4 dark:border-[#1E293B] dark:bg-[#0F172A]"
              >
                <div className="flex items-center justify-between gap-2 sm:gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                    {drive.classification === 'night' ? (
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0369A1] dark:bg-[#38BDF8]/20 dark:text-[#38BDF8]"
                      >
                        <Moon className="h-5 w-5" />
                      </span>
                    ) : drive.classification === 'mixed' ? (
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#0369A1] dark:bg-[#1E293B] dark:text-[#38BDF8]"
                      >
                        <Sun className="h-4 w-4 text-[#F97316]" />
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFEDD5] text-[#C2410C] dark:bg-[#F97316]/20 dark:text-[#FB923C]"
                      >
                        <Sun className="h-5 w-5" />
                      </span>
                    )}

                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {formatRelativeHebrewDate(drive.date)}
                        </span>
                        <span className="text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true">
                          ·
                        </span>
                        {drive.startTimeLabel && drive.endTimeLabel ? (
                          <span
                            dir="ltr"
                            className="tabular-nums text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
                          >
                            {drive.startTimeLabel}–{drive.endTimeLabel}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                            הוזן לפי משך
                          </span>
                        )}
                      </div>

                      {metaParts.length > 0 && (
                        <span className="text-xs leading-snug text-[#475569] dark:text-[#CBD5E1]">
                          {metaParts.join(' · ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                    <span className="tabular-nums text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] sm:text-base whitespace-nowrap">
                      {formatCompactBadgeDuration(drive.totalMinutes)}
                    </span>

                    <div className="-me-1 flex items-center">
                      <button
                        type="button"
                        onClick={() => onEditDrive(drive)}
                        aria-label={`ערוך נסיעה מתאריך ${formatRelativeHebrewDate(drive.date)}`}
                        className="flex min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] items-center justify-center rounded-xl text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-[#F8FAFC]"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(isDeleting ? null : drive.id)}
                        aria-label={`מחק נסיעה מתאריך ${formatRelativeHebrewDate(drive.date)}`}
                        className="flex min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] items-center justify-center rounded-xl text-[#64748B] transition-colors hover:bg-[#FFE4E6] hover:text-[#E11D48] dark:text-[#94A3B8] dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {isDeleting && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-[#FFE4E6]/70 px-3.5 py-2.5 text-xs dark:bg-rose-500/10">
                    <span className="font-semibold text-[#E11D48] dark:text-rose-300">
                      למחוק את הנסיעה הזו לצמיתות?
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeleteDrive(drive.id);
                        }}
                        className="min-h-[36px] rounded-lg bg-[#E11D48] px-3 py-1.5 font-bold text-white hover:bg-rose-500"
                      >
                        מחק
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] rounded-lg px-2.5 py-1.5 font-semibold text-[#0F172A] hover:bg-white/70 dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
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
