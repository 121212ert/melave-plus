import React, { useState } from 'react';
import { CalendarCheck2 } from 'lucide-react';
import { toLocalDateString } from '../utils/melaveLogic';

interface OnboardingPromptProps {
  onSaveTestDate: (dateStr: string) => void;
  onSkip: () => void;
}

export const OnboardingPrompt: React.FC<OnboardingPromptProps> = ({
  onSaveTestDate,
  onSkip,
}) => {
  const [dateValue, setDateValue] = useState<string>(() => toLocalDateString(new Date()));
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateValue) {
      setError('יש לבחור את תאריך מעבר הטסט.');
      return;
    }
    setError('');
    onSaveTestDate(dateValue);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full rounded-t-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl safe-bottom-inset sm:max-w-md sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <CalendarCheck2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 id="onboarding-title" className="text-xl font-extrabold tracking-tight">
              ברוכים הבאים למלווה פלוס
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              נתחיל בהגדרת תאריך מעבר הטסט לחישוב תקופת המלווה שלך.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="onboarding-test-date"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              תאריך מעבר טסט
            </label>
            <input
              id="onboarding-test-date"
              type="date"
              value={dateValue}
              onChange={(e) => {
                setDateValue(e.target.value);
                setError('');
              }}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-base font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-rose-500">{error}</p>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="submit"
              className="min-h-[48px] w-full rounded-xl bg-sky-600 px-5 py-3 text-base font-bold text-white transition-colors hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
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
