import React, { useMemo, useState } from 'react';
import { Moon, Sun, X } from 'lucide-react';
import type { ManualDriveInput } from '../hooks/useDrivingTracker';
import type { DriveLog } from '../types/driving';
import {
  buildTimestampsFromRange,
  formatMinutesHebrew,
  splitDayNightMinutes,
  toLocalDateString,
} from '../utils/melaveLogic';

interface ManualDriveModalProps {
  initialDrive?: DriveLog | null;
  savedEscorts: string[];
  onSubmit: (input: ManualDriveInput, existingId?: string) => void;
  onClose: () => void;
}

export const ManualDriveModal: React.FC<ManualDriveModalProps> = ({
  initialDrive,
  savedEscorts,
  onSubmit,
  onClose,
}) => {
  const isEditing = Boolean(initialDrive);
  const initialMode: 'manual_range' | 'manual_duration' =
    initialDrive?.entryMode === 'manual_duration' ? 'manual_duration' : 'manual_range';

  const [mode, setMode] = useState<'manual_range' | 'manual_duration'>(initialMode);
  const [date, setDate] = useState<string>(
    initialDrive?.date || toLocalDateString(new Date())
  );
  const [startTime, setStartTime] = useState<string>(
    initialDrive?.startTimeLabel || '18:00'
  );
  const [endTime, setEndTime] = useState<string>(
    initialDrive?.endTimeLabel || '19:00'
  );

  const [classification, setClassification] = useState<'day' | 'night'>(
    initialDrive?.classification === 'night' ? 'night' : 'day'
  );
  const [hours, setHours] = useState<number>(
    initialDrive ? Math.floor(initialDrive.totalMinutes / 60) : 1
  );
  const [minutes, setMinutes] = useState<number>(
    initialDrive ? initialDrive.totalMinutes % 60 : 0
  );

  const [escortName, setEscortName] = useState<string>(initialDrive?.escortName || '');
  const [notes, setNotes] = useState<string>(initialDrive?.notes || '');
  const [error, setError] = useState<string>('');

  const rangePreview = useMemo(() => {
    if (!date || !startTime || !endTime) return null;
    const range = buildTimestampsFromRange(date, startTime, endTime);
    const split = splitDayNightMinutes(range.startTimestamp, range.endTimestamp);
    return { ...split, crossesMidnight: range.crossesMidnight };
  }, [date, startTime, endTime]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) {
      setError('יש לבחור תאריך נסיעה.');
      return;
    }

    if (mode === 'manual_range') {
      if (!startTime || !endTime) {
        setError('יש להזין שעת התחלה ושעת סיום.');
        return;
      }
      if (startTime === endTime) {
        setError('שעת הסיום חייבת להיות שונה משעת ההתחלה.');
        return;
      }
      setError('');
      onSubmit(
        {
          mode: 'manual_range',
          date,
          startTime,
          endTime,
          escortName,
          notes,
        },
        initialDrive?.id
      );
      return;
    }

    const safeHours = Math.max(0, Number(hours) || 0);
    const safeMinutes = Math.max(0, Number(minutes) || 0);
    if (safeHours * 60 + safeMinutes <= 0) {
      setError('משך הנסיעה חייב להיות לפחות דקה אחת.');
      return;
    }
    setError('');
    onSubmit(
      {
        mode: 'manual_duration',
        date,
        classification,
        hours: safeHours,
        minutes: safeMinutes,
        escortName,
        notes,
      },
      initialDrive?.id
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-drive-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="flex max-h-[90dvh] w-full flex-col rounded-t-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl sm:max-w-lg sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="px-5 pt-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
          <div className="flex items-center justify-between gap-3">
            <h2 id="manual-drive-title" className="text-lg font-extrabold">
              {isEditing ? 'עריכת נסיעה' : 'הוספת נסיעה מהעבר'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור חלונית נסיעה"
              className="flex min-h-[44px] min-w-[44px] -m-2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Mode selector */}
          <div
            role="tablist"
            aria-label="אופן הזנת נסיעה"
            className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'manual_range'}
              onClick={() => {
                setMode('manual_range');
                setError('');
              }}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                mode === 'manual_range'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              לפי שעת התחלה וסיום
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'manual_duration'}
              onClick={() => {
                setMode('manual_duration');
                setError('');
              }}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                mode === 'manual_duration'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              לפי משך זמן
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
          <div className="space-y-4 overflow-y-auto px-5 py-4">
            <div>
              <label
                htmlFor="manual-drive-date"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                תאריך הנסיעה
              </label>
              <input
                id="manual-drive-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {mode === 'manual_range' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="manual-start-time"
                      className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                    >
                      שעת התחלה
                    </label>
                    <input
                      id="manual-start-time"
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="manual-end-time"
                      className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                    >
                      שעת סיום
                    </label>
                    <input
                      id="manual-end-time"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                {rangePreview && startTime !== endTime && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-800 dark:text-slate-100">
                      <span>משך מחושב: {formatMinutesHebrew(rangePreview.totalMinutes)}</span>
                      {rangePreview.crossesMidnight && (
                        <span className="text-indigo-500 dark:text-indigo-300">
                          חוצה חצות (ליום הבא)
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-4 text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="flex items-center gap-1">
                        <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                        יום: {formatMinutesHebrew(rangePreview.dayMinutes)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Moon className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                        לילה: {formatMinutesHebrew(rangePreview.nightMinutes)}
                      </span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                    סיווג הנסיעה
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setClassification('day')}
                      className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition-colors ${
                        classification === 'day'
                          ? 'border-[#F97316] bg-[#FFF7ED] text-[#C2410C] dark:bg-[#F97316]/20 dark:text-[#FB923C]'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <Sun className="h-4 w-4" aria-hidden="true" />
                      <span>יום</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassification('night')}
                      className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition-colors ${
                        classification === 'night'
                          ? 'border-[#0369A1] bg-[#E0F2FE] text-[#0369A1] dark:border-[#38BDF8] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <Moon className="h-4 w-4" aria-hidden="true" />
                      <span>לילה (21:00–06:00)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="manual-duration-hours"
                      className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                    >
                      שעות
                    </label>
                    <input
                      id="manual-duration-hours"
                      type="number"
                      min={0}
                      max={24}
                      value={hours}
                      onChange={(e) => setHours(Math.max(0, Number(e.target.value)))}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-bold tabular-nums text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="manual-duration-minutes"
                      className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                    >
                      דקות
                    </label>
                    <input
                      id="manual-duration-minutes"
                      type="number"
                      min={0}
                      max={59}
                      value={minutes}
                      onChange={(e) => setMinutes(Math.min(59, Math.max(0, Number(e.target.value))))}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-bold tabular-nums text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Escort quick pick + free input */}
            <div>
              <label
                htmlFor="manual-escort-name"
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
                id="manual-escort-name"
                type="text"
                value={escortName}
                onChange={(e) => setEscortName(e.target.value)}
                placeholder="בחר מלווה או הקלד שם"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="manual-drive-notes"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                הערה / מסלול (אופציונלי)
              </label>
              <input
                id="manual-drive-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="למשל: נסיעה בינעירונית לירושלים"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-500">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 border-t border-slate-100 px-5 py-3.5 safe-bottom-inset dark:border-slate-800">
            <button
              type="submit"
              className="min-h-[48px] flex-1 rounded-xl bg-[#0369A1] px-4 py-3 text-sm font-bold text-white hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:text-[#0B1120] dark:hover:bg-sky-300"
            >
              {isEditing ? 'שמור שינויים' : 'הוסף נסיעה ליומן'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
