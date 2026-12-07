import { useEffect, useState } from 'react';
import { DriveCompletionSheet } from './components/DriveCompletionSheet';
import { DriveHistoryList } from './components/DriveHistoryList';
import { HoursSummaryCards } from './components/HoursSummaryCards';
import { ManualDriveModal } from './components/ManualDriveModal';
import { MelaveStatusCard } from './components/MelaveStatusCard';
import { OnboardingPrompt } from './components/OnboardingPrompt';
import { SettingsModal } from './components/SettingsModal';
import { TopActiveDriveBar } from './components/TopActiveDriveBar';
import { useDrivingTracker, type ManualDriveInput } from './hooks/useDrivingTracker';
import {
  registerHardwareBackHandler,
  registerWidgetAndResumeHandlers,
} from './services/nativeBridge';
import type { DriveLog } from './types/driving';

export default function App() {
  const {
    isLoaded,
    settings,
    drives,
    activeDrive,
    activeElapsedMs,
    isNightNow,
    melaveStatus,
    hoursSummary,
    updateSettings,
    toggleTheme,
    startDrive,
    stopAndSaveActiveDrive,
    cancelActiveDrive,
    addManualDrive,
    updateDrive,
    updateDriveMeta,
    deleteDrive,
    addSavedEscort,
    removeSavedEscort,
    exportBackupJson,
    importBackupJson,
    refreshActiveDriveFromStorage,
  } = useDrivingTracker();

  const [showSettings, setShowSettings] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingDrive, setEditingDrive] = useState<DriveLog | null>(null);
  const [completedDrive, setCompletedDrive] = useState<DriveLog | null>(null);

  // Android hardware back button: close open sheets/modals before exiting
  useEffect(() => {
    return registerHardwareBackHandler(() => {
      if (completedDrive) {
        setCompletedDrive(null);
        return true;
      }
      if (manualModalOpen) {
        setManualModalOpen(false);
        setEditingDrive(null);
        return true;
      }
      if (showSettings) {
        setShowSettings(false);
        return true;
      }
      return false;
    });
  }, [completedDrive, manualModalOpen, showSettings]);

  const handleStopDrive = async () => {
    const saved = await stopAndSaveActiveDrive();
    if (saved) {
      setCompletedDrive(saved);
    }
  };

  // Sync with Android Home Screen Widget actions & foreground resume
  useEffect(() => {
    if (!isLoaded) return;
    return registerWidgetAndResumeHandlers(
      refreshActiveDriveFromStorage,
      async () => {
        const saved = await stopAndSaveActiveDrive();
        if (saved) {
          setCompletedDrive(saved);
        }
      },
      startDrive
    );
  }, [isLoaded, refreshActiveDriveFromStorage, startDrive, stopAndSaveActiveDrive]);

  const handleSaveCompletedMeta = async (
    driveId: string,
    escortName: string,
    notes: string
  ) => {
    await updateDriveMeta(driveId, escortName, notes);
    setCompletedDrive(null);
  };

  const handleManualSubmit = async (input: ManualDriveInput, existingId?: string) => {
    if (existingId) {
      await updateDrive(existingId, input);
    } else {
      await addManualDrive(input);
    }
    setManualModalOpen(false);
    setEditingDrive(null);
  };

  const showOnboarding =
    isLoaded && !settings.testPassDate && !settings.onboardingDismissed;

  return (
    <div
      dir="rtl"
      className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100"
    >
      <TopActiveDriveBar
        activeDrive={activeDrive}
        elapsedMs={activeElapsedMs}
        isNightNow={isNightNow}
        theme={settings.theme}
        onStartDrive={() => void startDrive()}
        onStopDrive={() => void handleStopDrive()}
        onCancelDrive={() => void cancelActiveDrive()}
        onToggleTheme={() => void toggleTheme()}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="mx-auto max-w-3xl space-y-3 px-3 py-3 pb-8 sm:space-y-4 sm:px-4 sm:py-4 sm:pb-10">
        <MelaveStatusCard
          status={melaveStatus}
          onOpenSettings={() => setShowSettings(true)}
        />

        <HoursSummaryCards summary={hoursSummary} />

        <DriveHistoryList
          drives={drives}
          onAddManual={() => {
            setEditingDrive(null);
            setManualModalOpen(true);
          }}
          onEditDrive={(drive) => {
            setEditingDrive(drive);
            setManualModalOpen(true);
          }}
          onDeleteDrive={(id) => void deleteDrive(id)}
        />
      </main>

      {showOnboarding && (
        <OnboardingPrompt
          onSaveTestDate={(dateStr, dateAnchorMode) =>
            void updateSettings({
              testPassDate: dateStr,
              dateAnchorMode,
              onboardingDismissed: true,
            })
          }
          onSkip={() => void updateSettings({ onboardingDismissed: true })}
        />
      )}

      {completedDrive && (
        <DriveCompletionSheet
          drive={completedDrive}
          savedEscorts={settings.savedEscorts}
          onSaveDetails={(id, escort, notes) =>
            void handleSaveCompletedMeta(id, escort, notes)
          }
          onClose={() => setCompletedDrive(null)}
        />
      )}

      {manualModalOpen && (
        <ManualDriveModal
          initialDrive={editingDrive}
          savedEscorts={settings.savedEscorts}
          onSubmit={(input, existingId) => void handleManualSubmit(input, existingId)}
          onClose={() => {
            setManualModalOpen(false);
            setEditingDrive(null);
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={(patch) => void updateSettings(patch)}
          onAddEscort={(name) => void addSavedEscort(name)}
          onRemoveEscort={(name) => void removeSavedEscort(name)}
          onExportJson={exportBackupJson}
          onImportJson={importBackupJson}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
