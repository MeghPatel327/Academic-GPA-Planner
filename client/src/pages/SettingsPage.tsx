import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { UserData, UserSettings } from '../types';

interface SettingsPageProps {
  userData?: UserData;
  onUpdateSettings?: (settings: Partial<UserSettings>) => void;
  onExportData?: () => string;
  onImportData?: (jsonStr: string) => boolean;
  onResetData?: () => void;
  onSignOut?: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  userData,
  onUpdateSettings,
  onExportData,
  onImportData,
  onResetData,
  onSignOut,
}) => {
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleExport = () => {
    if (!onExportData) return;
    const jsonStr = onExportData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `academic_gpa_data_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportData) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = onImportData(content);
        if (success) {
          setImportStatus('✅ Data imported successfully!');
          setTimeout(() => setImportStatus(null), 3000);
        } else {
          setImportStatus('❌ Invalid JSON format.');
          setTimeout(() => setImportStatus(null), 4000);
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
          <span>⚙️</span> Settings & Preferences
        </h1>
        <p className="text-secondary text-sm">
          Manage your account, export/import academic records, and personalize your experience
        </p>
      </div>

      {/* Account Info */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-2xl p-6 border border-white/10 shadow-xl space-y-4"
      >
        <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
          <span>👤</span> Account Profile
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="glass rounded-xl p-4 border border-white/5">
            <span className="text-xs text-secondary block mb-1">User Identifier</span>
            <span className="text-sm font-semibold text-foreground truncate block">
              {userData?.profile?.displayName || 'Guest Student'}
            </span>
          </div>

          <div className="glass rounded-xl p-4 border border-white/5">
            <span className="text-xs text-secondary block mb-1">Email Address</span>
            <span className="text-sm font-semibold text-foreground truncate block">
              {userData?.profile?.email || 'guest@student.edu'}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Data Backup & Restore */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-dark rounded-2xl p-6 border border-white/10 shadow-xl space-y-4"
      >
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <span>💾</span> Data Backup & Recovery
          </h2>
          <p className="text-xs text-secondary mt-1">
            Export your entire grade history as JSON or restore from a previously exported backup file.
          </p>
        </div>

        {importStatus && (
          <div className="p-3 text-xs rounded-xl bg-purple-500/20 text-purple-200 border border-purple-500/30">
            {importStatus}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Export */}
          <div className="glass rounded-xl p-5 border border-white/5 flex flex-col justify-between space-y-3">
            <div>
              <h3 className="font-semibold text-foreground text-sm">Export Grades (JSON)</h3>
              <p className="text-xs text-secondary mt-1">
                Download all semesters, subjects, and marks into a standalone backup file.
              </p>
            </div>
            <button
              onClick={handleExport}
              className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/20 transition flex items-center justify-center gap-2"
            >
              <span>📥</span> Download Backup JSON
            </button>
          </div>

          {/* Import */}
          <div className="glass rounded-xl p-5 border border-white/5 flex flex-col justify-between space-y-3">
            <div>
              <h3 className="font-semibold text-foreground text-sm">Restore from Backup</h3>
              <p className="text-xs text-secondary mt-1">
                Upload a valid GPA Planner JSON file to restore your academic data.
              </p>
            </div>
            <label className="w-full py-2 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs shadow-md shadow-purple-600/20 transition flex items-center justify-center gap-2 cursor-pointer text-center">
              <span>📤</span> Select JSON File
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Reset to Default */}
        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h4 className="text-sm font-semibold text-foreground">Reset to Sample Template</h4>
            <p className="text-xs text-secondary">
              Restore default semesters and subjects for a fresh demonstration.
            </p>
          </div>
          <button
            onClick={() => {
              if (window.confirm('Reset all semester records to the initial sample template?')) {
                onResetData && onResetData();
              }
            }}
            className="px-4 py-2 rounded-xl bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30 text-xs font-semibold transition"
          >
            Reset Data
          </button>
        </div>
      </motion.div>

      {/* Session / Logout */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-dark rounded-2xl p-6 border border-white/10 shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
      >
        <div>
          <h2 className="text-base font-bold text-foreground">Sign Out</h2>
          <p className="text-xs text-secondary">
            End your current session and return to the login screen.
          </p>
        </div>

        <button
          onClick={onSignOut}
          className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-lg shadow-red-600/20 transition"
        >
          Sign Out of Account
        </button>
      </motion.div>
    </div>
  );
};
