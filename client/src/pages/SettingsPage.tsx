import { useState } from 'react';
import { Moon, Sun, Monitor, Download, Trash2, Target } from 'lucide-react';
import { AppStateData, UserProfile } from '../types';
import { cn } from '../utils/cn';

interface SettingsPageProps {
  user: UserProfile;
  data: AppStateData;
  onUpdateSettings: (partial: Partial<AppStateData['settings']>) => void;
  onClearAll: () => void;
}

export function SettingsPage({
  user,
  data,
  onUpdateSettings,
  onClearAll,
}: SettingsPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gpa-planner-${user.username}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Customize theme, target CGPA, and manage your academic data.
        </p>
      </div>

      {/* Appearance Mode */}
      <div className="glass-card p-5 space-y-3">
        <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Appearance Mode
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {[
            { mode: 'Dark' as const, icon: Moon },
            { mode: 'Light' as const, icon: Sun },
            { mode: 'System' as const, icon: Monitor },
          ].map(({ mode, icon: Icon }) => {
            const active = data.settings.appearance_mode === mode;
            return (
              <button
                key={mode}
                onClick={() => onUpdateSettings({ appearance_mode: mode })}
                className={cn(
                  'glass-panel py-3 px-4 flex flex-col items-center gap-2 text-xs font-semibold transition-all',
                  active && 'ring-2 ring-purple-500 border-purple-500/50 text-purple-400'
                )}
              >
                <Icon className="w-5 h-5" />
                {mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* Target CGPA */}
      <div className="glass-card p-5 space-y-3">
        <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
          <Target className="w-4 h-4 text-amber-400" />
          Target CGPA
        </h2>
        <div className="flex items-center gap-3">
          <input
            type="number"
            step="0.1"
            min="0"
            max="10"
            value={data.settings.target_cgpa ?? 9.0}
            onChange={(e) =>
              onUpdateSettings({ target_cgpa: parseFloat(e.target.value) || 0 })
            }
            className="w-32 glass-input font-bold"
          />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Displayed on your Dashboard overview
          </span>
        </div>
      </div>

      {/* Data Management */}
      <div className="glass-card p-5 space-y-4">
        <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Data Management
        </h2>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl glass-panel hover:bg-slate-200/70 dark:hover:bg-slate-800/80 text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            Export JSON Backup
          </button>

          {!confirmClear ? (
            <button
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-sm font-semibold transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="px-3 py-2 rounded-xl text-sm text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
