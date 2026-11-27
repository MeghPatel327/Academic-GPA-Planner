/**
 * Dashboard Page Component
 * Overview of CGPA, semesters, and quick stats
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { calculateCGPA } from '../utils/gradeCalc';
import type { UserData } from '../types';

interface DashboardPageProps {
  userData?: UserData;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ userData }) => {
  const semesters = Object.entries(userData?.semesters || {});
  const cgpa = calculateCGPA(semesters.map(([_, s]) => ({ sgpa: s.sgpa, subjects: s.subjects || [] })));
  const currentSemesterId = userData?.settings?.lastOpenedSubject || '1';
  
  const currentSemester = userData?.semesters?.[currentSemesterId];
  const activeSgpa = currentSemester?.sgpa || 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 sm:mb-8"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          📊 Dashboard
        </h1>
        <p className="text-secondary">Your academic progress at a glance</p>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        {/* CGPA Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="glass-dark rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-secondary mb-1">Overall CGPA</p>
              <p className="text-3xl font-bold text-foreground">
                {cgpa.toFixed(2)}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              📈
            </div>
          </div>
        </motion.div>

        {/* Semesters Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
          className="glass-dark rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-secondary mb-1">Semesters</p>
              <p className="text-3xl font-bold text-foreground">
                {semesters.length}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              📚
            </div>
          </div>
        </motion.div>

        {/* Active Semester SGPA Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="glass-dark rounded-xl p-6 col-span-2 sm:col-span-1"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-secondary mb-1">Active Semester SGPA</p>
              <p className="text-2xl font-bold text-foreground">
                {activeSgpa.toFixed(2)}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Sem {currentSemesterId}</p>
            </div>
            <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
              🎯
            </div>
          </div>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
      >
        <Link
          to="/sgpa"
          className="glass-dark rounded-xl p-5 hover:shadow-lg transition flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
            ✏️
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Semester SGPA</h3>
            <p className="text-sm text-secondary">Calculate semester grades</p>
          </div>
        </Link>

        <Link
          to="/planning"
          className="glass-dark rounded-xl p-5 hover:shadow-lg transition flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
            🎯
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Planning</h3>
            <p className="text-sm text-secondary">Plan your target grades</p>
          </div>
        </Link>

        <Link
          to="/settings"
          className="glass-dark rounded-xl p-5 hover:shadow-lg transition flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
            ⚙️
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Settings</h3>
            <p className="text-sm text-secondary">Customize your experience</p>
          </div>
        </Link>
      </motion.div>

      {/* Recent Activity / Semesters List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-dark rounded-xl p-6"
      >
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Your Semesters
        </h2>
        
        {semesters.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">📚</div>
            <p className="text-secondary mb-4">No semesters yet</p>
            <Link
              to="/sgpa"
              className="inline-block px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90 transition"
            >
              Add subjects
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {semesters.map(([semId, semData], index) => {
                const subjectCount = semData.subjects?.length || 0;
                const isActive = semId === currentSemesterId;
                
                return (
                  <motion.div
                    key={semId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => {
                      // Update current semester
                      const newSettings = {
                        ...userData?.settings,
                        lastOpenedSubject: semId
                      };
                      localStorage.setItem('user-settings', JSON.stringify(newSettings));
                      window.location.reload();
                    }}
                    className={`p-4 rounded-lg cursor-pointer transition ${
                      isActive ? 'bg-primary/10 border border-primary/20' : 'bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-medium text-foreground">Semester {semId}</h3>
                        <p className="text-sm text-secondary">{subjectCount} subjects</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">{semData.sgpa.toFixed(2)}</p>
                        <p className="text-sm text-secondary">SGPA</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </div>
  );
};