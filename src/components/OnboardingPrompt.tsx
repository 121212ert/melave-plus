import React, { useMemo, useState } from 'react';
import type { DateAnchorMode } from '../types/driving';
import {
  formatHebrewDate,
  getMelaveDatePreview,
  toLocalDateString,
} from '../utils/melaveLogic';

interface OnboardingPromptProps {
  onSaveTestDate: (dateStr: string, mode: DateAnchorMode) => void;
  onSkip: () => void;
}

export const OnboardingPrompt: React.FC<OnboardingPromptProps> = ({
  onSaveTestDate,
  onSkip,
}) => {
  const [mode, setMode] = useState<DateAnchorMode>('test_pass');
  const [dateValue, setDateValue] = useState<string>(() => toLocalDateString(new Date()));
  const [error, setError] = useState('');

  const preview = useMemo(
    () => getMelaveDatePreview(dateValue || null, mode),
    [dateValue, mode]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateValue) {
      setError(
        mode === 'test_pass'
          ? 'יש לבחור את תאריך מעבר הטסט.'
          : 'יש לבחור את תאריך קבלת האישור לנהוג.'
      );
      return;
    }
    setError('');
    onSaveTestDate(dateValue, mode);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full rounded-t-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl safe-bottom-inset sm:max-w-md sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="mx-auto mb-3.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />

        <div className="flex items-center gap-3">
          <div className="brand-logo-crop h-8 shrink-0">
            <img
              src="/assets/aistudio/56_d6672def.png"
              alt="עברתי!"
              className="pointer-events-none select-none"
            />
          </div>
          <div>
            <h1 id="onboarding-title" className="text-lg font-extrabold tracking-tight sm:text-xl">
              ברוכים הבאים לעברתי!
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              בחר איך תרצה להגדיר את תחילת תקופת המלווה שלך.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              לפי איזה תאריך לחשב?
            </span>
            <div
              role="group"
              aria-label="אופן הגדרת תאריך התחלת מלווה"
              className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
            >
              <button
                type="button"
                aria-pressed={mode === 'test_pass'}
                onClick={() => {
                  setMode('test_pass');
                  setError('');
                }}
                className={`min-h-[44px] rounded-lg px-2.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                  mode === 'test_pass'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                תאריך מעבר טסט
              </button>
              <button
                type="button"
                aria-pressed={mode === 'license_issue'}
                onClick={() => {
                  setMode('license_issue');
                  setError('');
                }}
                className={`min-h-[44px] rounded-lg px-2.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                  mode === 'license_issue'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                קבלת אישור לנהוג
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {mode === 'test_pass'
                ? 'תקופת המלווה תחושב אוטומטית יום אחד אחרי הטסט.'
                : 'תקופת המלווה תיספר ישירות מהתאריך שבו קיבלת את האישור לנהוג.'}
            </p>
          </div>

          <div>
            <label
              htmlFor="onboarding-test-date"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              {mode === 'test_pass'
                ? 'מתי עברת טסט?'
                : 'מתי קיבלת אישור לנהוג בפועל?'}
            </label>
            <input
              id="onboarding-test-date"
              type="date"
              value={dateValue}
              onChange={(e) => {
                setDateValue(e.target.value);
                setError('');
              }}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-base font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-rose-500">{error}</p>
            )}
          </div>

          {preview.effectiveStartDate && preview.dayEndDate && preview.nightEndDate && (
            <div
              data-testid="onboarding-date-preview"
              className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">תחילת מלווה בפועל</span>
                <span className="tabular-nums font-bold text-slate-900 dark:text-white">
                  {formatHebrewDate(preview.effectiveStartDate)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-1.5 text-[11px] text-slate-600 dark:border-slate-700/70 dark:text-slate-300">
                <span>
                  סיום יום:{' '}
                  <strong className="tabular-nums text-slate-900 dark:text-white">
                    {formatHebrewDate(preview.dayEndDate)}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>
                  סיום לילה:{' '}
                  <strong className="tabular-nums text-slate-900 dark:text-white">
                    {formatHebrewDate(preview.nightEndDate)}
                  </strong>
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="submit"
              className="min-h-[48px] w-full rounded-xl bg-[#0369A1] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:text-[#0B1120] dark:hover:bg-sky-300"
            >
              שמור והתחל מעקב
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[44px] w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              אגדיר מאוחר יותר בהגדרות
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
