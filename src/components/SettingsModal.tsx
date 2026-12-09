import React, { useMemo, useRef, useState } from 'react';
import { Copy, Download, Moon, Plus, RotateCcw, Share2, Sun, Upload, X } from 'lucide-react';
import {
  exportNativeBackupFile,
  shareNativeBackupFile,
} from '../services/nativeBridge';
import type { DateAnchorMode, ThemeMode, UserSettings } from '../types/driving';
import {
  formatHebrewDate,
  getMelaveDatePreview,
  toLocalDateString,
} from '../utils/melaveLogic';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onAddEscort: (name: string) => void;
  onRemoveEscort: (name: string) => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => Promise<{ ok: boolean; error?: string; importedCount?: number }>;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onAddEscort,
  onRemoveEscort,
  onExportJson,
  onImportJson,
  onClose,
}) => {
  const [dateAnchorMode, setDateAnchorMode] = useState<DateAnchorMode>(
    settings.dateAnchorMode ?? 'license_issue'
  );
  const [testPassDate, setTestPassDate] = useState(settings.testPassDate || '');
  const [phase1Override, setPhase1Override] = useState(settings.phase1EndOverride || '');
  const [phase2Override, setPhase2Override] = useState(settings.phase2EndOverride || '');
  const [newEscort, setNewEscort] = useState('');
  const [backupMessage, setBackupMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const datePreview = useMemo(
    () =>
      getMelaveDatePreview(
        testPassDate || null,
        dateAnchorMode,
        phase1Override || null,
        phase2Override || null
      ),
    [dateAnchorMode, phase1Override, phase2Override, testPassDate]
  );

  const handleSaveDates = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      dateAnchorMode,
      testPassDate: testPassDate || null,
      phase1EndOverride: phase1Override || null,
      phase2EndOverride: phase2Override || null,
      onboardingDismissed: true,
    });
    setBackupMessage({ type: 'ok', text: 'הגדרות התאריכים נשמרו בהצלחה.' });
  };

  const handleResetOverrides = () => {
    setPhase1Override('');
    setPhase2Override('');
    onUpdateSettings({
      phase1EndOverride: null,
      phase2EndOverride: null,
    });
    setBackupMessage({ type: 'ok', text: 'תאריכי השלבים אופסו לחישוב האוטומטי לפי החוק.' });
  };

  const handleThemeChange = (theme: ThemeMode) => {
    onUpdateSettings({ theme });
  };

  const handleAddEscort = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEscort.trim()) return;
    onAddEscort(newEscort.trim());
    setNewEscort('');
  };

  const handleExportClick = async () => {
    const json = onExportJson();
    const filename = `avarti-backup-${toLocalDateString(new Date())}.json`;

    const nativeResult = await exportNativeBackupFile(filename, json);
    if (nativeResult.handled) {
      if (nativeResult.error) {
        setBackupMessage({ type: 'err', text: nativeResult.error });
      } else if (nativeResult.method === 'downloads') {
        setBackupMessage({
          type: 'ok',
          text: `הגיבוי נשמר בתיקיית ההורדות בטלפון (${filename}).`,
        });
      } else {
        setBackupMessage({
          type: 'ok',
          text: `בחר היכן לשמור או לשתף את קובץ הגיבוי (${filename}).`,
        });
      }
      return;
    }

    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupMessage({ type: 'ok', text: `קובץ הגיבוי (${filename}) הורד בהצלחה.` });
  };

  const handleShareClick = async () => {
    const json = onExportJson();
    const filename = `avarti-backup-${toLocalDateString(new Date())}.json`;

    const nativeResult = await shareNativeBackupFile(filename, json);
    if (nativeResult.handled) {
      if (nativeResult.error) {
        setBackupMessage({ type: 'err', text: nativeResult.error });
      } else {
        setBackupMessage({ type: 'ok', text: 'נפתח חלון השיתוף עם קובץ הגיבוי.' });
      }
      return;
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const file = new File([json], filename, { type: 'application/json' });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'גיבוי עברתי!', files: [file] });
        } else {
          await navigator.share({ title: 'גיבוי עברתי!', text: json });
        }
        setBackupMessage({ type: 'ok', text: 'הגיבוי שותף בהצלחה.' });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    await handleCopyClick();
  };

  const handleCopyClick = async () => {
    const json = onExportJson();
    try {
      await navigator.clipboard.writeText(json);
      setBackupMessage({ type: 'ok', text: 'נתוני הגיבוי הועתקו ללוח.' });
    } catch {
      setBackupMessage({
        type: 'err',
        text: 'לא ניתן להעתיק ללוח במכשיר זה. נסה לייצא או לשתף את הקובץ.',
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await onImportJson(text);
      if (res.ok) {
        setBackupMessage({
          type: 'ok',
          text: `הגיבוי שוחזר בהצלחה (${res.importedCount ?? 0} נסיעות).`,
        });
      } else {
        setBackupMessage({
          type: 'err',
          text: res.error || 'שגיאה בקריאת קובץ הגיבוי.',
        });
      }
    } catch {
      setBackupMessage({ type: 'err', text: 'שגיאה בפתיחת הקובץ.' });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl sm:max-w-lg sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="border-b border-slate-100 px-5 pt-3 pb-3 dark:border-slate-800">
          <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
          <div className="flex items-center justify-between gap-3">
            <h2 id="settings-modal-title" className="text-lg font-extrabold">
              הגדרות וגיבוי
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור הגדרות"
              className="flex min-h-[44px] min-w-[44px] -m-2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-6 overflow-y-auto px-5 py-4 safe-bottom-inset">
          {/* Theme switch */}
          <div>
            <span className="mb-2 block text-sm font-bold text-slate-800 dark:text-slate-100">
              ערכת נושא
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleThemeChange('dark')}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition-colors ${
                  settings.theme === 'dark'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Moon className="h-4 w-4" aria-hidden="true" />
                <span>מצב כהה</span>
              </button>
              <button
                type="button"
                onClick={() => handleThemeChange('light')}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition-colors ${
                  settings.theme === 'light'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Sun className="h-4 w-4" aria-hidden="true" />
                <span>מצב בהיר</span>
              </button>
            </div>
          </div>

          {/* Dates & manual overrides */}
          <form onSubmit={handleSaveDates} className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              תאריכי תקופת המלווה
            </h3>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                אופן חישוב התחלת מלווה
              </span>
              <div
                role="group"
                aria-label="אופן חישוב תאריך המלווה"
                className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
              >
                <button
                  type="button"
                  aria-pressed={dateAnchorMode === 'test_pass'}
                  onClick={() => setDateAnchorMode('test_pass')}
                  className={`min-h-[44px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    dateAnchorMode === 'test_pass'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  תאריך מעבר טסט
                </button>
                <button
                  type="button"
                  aria-pressed={dateAnchorMode === 'license_issue'}
                  onClick={() => setDateAnchorMode('license_issue')}
                  className={`min-h-[44px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    dateAnchorMode === 'license_issue'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  קבלת אישור לנהוג
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {dateAnchorMode === 'test_pass'
                  ? 'תחילת המלווה מחושבת אוטומטית יום אחד אחרי הטסט.'
                  : 'תחילת המלווה נספרת ישירות מתאריך קבלת האישור.'}
              </p>
            </div>

            <div>
              <label
                htmlFor="settings-test-date"
                className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {dateAnchorMode === 'test_pass'
                  ? 'תאריך מעבר טסט'
                  : 'תאריך קבלת האישור / התחלת נהיגה בפועל'}
              </label>
              <input
                id="settings-test-date"
                type="date"
                value={testPassDate}
                onChange={(e) => setTestPassDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {datePreview.effectiveStartDate && datePreview.dayEndDate && datePreview.nightEndDate && (
              <div
                data-testid="settings-date-preview"
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">תחילת מלווה בפועל</span>
                  <span className="tabular-nums font-bold text-slate-900 dark:text-white">
                    {formatHebrewDate(datePreview.effectiveStartDate)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-1 text-slate-600 dark:border-slate-700/70 dark:text-slate-300">
                  <span>
                    יום עד:{' '}
                    <strong className="tabular-nums text-slate-900 dark:text-white">
                      {formatHebrewDate(datePreview.dayEndDate)}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span>
                    לילה עד:{' '}
                    <strong className="tabular-nums text-slate-900 dark:text-white">
                      {formatHebrewDate(datePreview.nightEndDate)}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-phase1-override"
                  className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  עקיפת סיום מלווה יום ולילה (אופציונלי)
                </label>
                <input
                  id="settings-phase1-override"
                  type="date"
                  value={phase1Override}
                  onChange={(e) => setPhase1Override(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-phase2-override"
                  className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  עקיפת סיום מלווה מלא (אופציונלי)
                </label>
                <input
                  id="settings-phase2-override"
                  type="date"
                  value={phase2Override}
                  onChange={(e) => setPhase2Override(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#0369A1] px-4 py-2 text-sm font-bold text-white hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:text-[#0B1120] dark:hover:bg-sky-300"
              >
                שמור תאריכים
              </button>
              {(phase1Override || phase2Override) && (
                <button
                  type="button"
                  onClick={handleResetOverrides}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>אפס לחישוב אוטומטי</span>
                </button>
              )}
            </div>
          </form>

          {/* Saved Escorts Management */}
          <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              רשימת מלווים קבועים לבחירה מהירה
            </h3>
            <form onSubmit={handleAddEscort} className="flex items-center gap-2">
              <input
                type="text"
                value={newEscort}
                onChange={(e) => setNewEscort(e.target.value)}
                placeholder="הוסף שם מלווה (למשל: דני)"
                aria-label="הוסף שם מלווה קבוע"
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                aria-label="הוסף מלווה"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-slate-900 px-3 text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                <Plus className="h-5 w-5" />
              </button>
            </form>

            {settings.savedEscorts.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {settings.savedEscorts.map((escort) => (
                  <div
                    key={escort}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 pr-2.5 pl-1 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <span>{escort}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveEscort(escort)}
                      aria-label={`הסר את המלווה ${escort}`}
                      className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Export / Import JSON */}
          <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              גיבוי ושחזור נתונים (JSON)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              שמור קובץ גיבוי של כל הנסיעות וההגדרות כדי להעביר בקלות למכשיר חדש.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleExportClick()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>ייצוא גיבוי</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>ייבוא גיבוי</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json,text/plain,*/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleShareClick()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>שתף קובץ גיבוי</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyClick()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>העתק טקסט גיבוי</span>
              </button>
            </div>

            {backupMessage && (
              <p
                role="status"
                className={`text-xs font-semibold ${
                  backupMessage.type === 'ok'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-500'
                }`}
              >
                {backupMessage.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
