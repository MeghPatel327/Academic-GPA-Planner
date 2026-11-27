/**
 * Settings Page Component
 * Theme and application preferences
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { UserData } from '../types';

interface SettingsPageProps {
  userData?: UserData;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ userData }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(
    (userData?.settings?.appearanceMode as 'dark' | 'light') || 'dark'
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 sm:mb-8"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          ⚙️ Settings
        </h1>
        <p className="text-secondary">Customize your experience</p>
      </motion.div>

      {/* Theme Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-xl p-6 mb-6"
      >
        <h2 className="text-xl font-semibold text-foreground mb-4">Appearance</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-secondary mb-2">Theme Mode</label>
            <div className="flex gap-2">
              <button
                onClick={() => setTheme('dark')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${
                  theme === 'dark'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600'
                }`}
              >
                Dark
              </button>
              <button
                onClick={() => setTheme('light')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${
                  theme === 'light'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600'
                }`}
              >
                Light
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Account Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-dark rounded-xl p-6"
      >
        <h2 className="text-xl font-semibold text-foreground mb-4">Account</h2>
        
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <p className="font-medium text-foreground">User Profile</p>
              <p className="text-sm text-secondary">Manage your account details</p>
            </div>
            <button className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:opacity-90 transition">
              Edit Profile
            </button>
          </div>
          
          <div className="flex justify-between items-center">
            <div>
              <p className="font-medium text-foreground">Data Export</p>
              <p className="text-sm text-secondary">Download your GPA data</p>
            </div>
            <button className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:opacity-90 transition">
              Export Data
            </button>
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
            <div>
              <p className="font-medium text-foreground">Sign Out</p>
              <p className="text-sm text-secondary">Sign out of your session</p>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem('guest_mode');
                window.location.reload();
              }}
              className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:opacity-90 transition"
            >
              Sign Out
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};