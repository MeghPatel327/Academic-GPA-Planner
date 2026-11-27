/**
 * SGPA Overview Page Component
 * Semester-wise subject grade calculation
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { calculateSGPA, computeFinalGrade, calculateMarkTotal, getGradePoint } from '../utils/gradeCalc';
import type { UserData, Subject, Grade } from '../types';

interface SGPAOverviewPageProps {
  userData?: UserData;
}

const GRADE_NAMES: Grade[] = ['O', 'A+', 'A', 'B+', 'B', 'C', 'P', 'F'];

export const SGPAOverviewPage: React.FC<SGPAOverviewPageProps> = ({ userData }) => {
  const [activeSemester, setActiveSemester] = useState<string>(
    (userData?.settings?.lastOpenedSubject as string) || '1'
  );
  
  const semesters = Object.entries(userData?.semesters || {});
  const activeSemData = userData?.semesters?.[activeSemester];
  const subjects = activeSemData?.subjects || [];

  // Calculate SGPA for current semester
  const sgpa = calculateSGPA(subjects);

  // Handle subject mark changes
  const handleMarkChange = (subjectId: string, field: keyof Subject, value: string) => {
    // In a real app, this would update Firestore
    console.log(`Updating ${field} for subject ${subjectId}:`, value);
  };

  // Get subject row
  const getSubjectRow = (subject: Subject, index: number) => {
    const total = calculateMarkTotal(subject);
    const grade = computeFinalGrade(subject);
    const gradePoint = getGradePoint(grade);
    const isPract = subject.is_practical;
    
    return (
      <motion.div
        key={subject.id || index}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0 }}
        transition={{ delay: index * 0.05 }}
        className="glass-dark rounded-lg p-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-8 gap-3 items-center">
          {/* Subject Name */}
          <div className="sm:col-span-2">
            <p className="font-medium text-foreground">{subject.name}</p>
            <p className="text-xs text-secondary">{isPract ? 'Practical' : 'Theory'}</p>
          </div>
          
          {/* Credits */}
          <div className="text-center">
            <p className="text-xs text-secondary">Cr</p>
            <p className="font-semibold text-foreground">{subject.credits}</p>
          </div>
          
          {/* IA */}
          <div>
            <label className="block text-xs text-secondary mb-1">IA</label>
            <input
              type="number"
              min="0"
              max={subject.ia_max}
              value={subject.ia}
              onChange={(e) => handleMarkChange(subject.id || String(index), 'ia', e.target.value)}
              className="w-full px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-sm text-foreground text-center"
              placeholder={String(subject.ia_max)}
            />
          </div>
          
          {/* Mid (Theory only) */}
          <div>
            <label className="block text-xs text-secondary mb-1">Mid</label>
            {isPract ? (
              <div className="text-center text-gray-400 dark:text-gray-500 --">
                --
              </div>
            ) : (
              <input
                type="number"
                min="0"
                max={subject.mid_max}
                value={subject.mid}
                onChange={(e) => handleMarkChange(subject.id || String(index), 'mid', e.target.value)}
                className="w-full px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-sm text-foreground text-center"
                placeholder={String(subject.mid_max)}
              />
            )}
          </div>
          
          {/* End */}
          <div>
            <label className="block text-xs text-secondary mb-1">End</label>
            <input
              type="number"
              min="0"
              max={subject.end_max}
              value={subject.end}
              onChange={(e) => handleMarkChange(subject.id || String(index), 'end', e.target.value)}
              className="w-full px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-sm text-foreground text-center"
              placeholder={String(subject.end_max)}
            />
          </div>
          
          {/* Total */}
          <div>
            <label className="block text-xs text-secondary mb-1">Total</label>
            <p className="font-semibold text-foreground text-center">{total.toFixed(1)}</p>
          </div>
          
          {/* Grade */}
          <div>
            <label className="block text-xs text-secondary mb-1">Grade</label>
            <p className={`font-bold text-lg text-center ${grade ? 'text-green-500' : 'text-gray-400'}`}>
              {grade || '--'}
            </p>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 sm:mb-8"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          📝 Semester SGPA
        </h1>
        <p className="text-secondary">Calculate and track semester grades</p>
      </motion.div>

      {/* Active Semester Selector */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-xl p-4 mb-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm text-secondary mb-1">Active Semester</p>
            <select
              value={activeSemester}
              onChange={(e) => setActiveSemester(e.target.value)}
              className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-foreground font-medium"
            >
              {semesters.map(([semId]) => (
                <option key={semId} value={semId}>Semester {semId}</option>
              ))}
            </select>
          </div>
          
          <Link
            to="/subjects/editor"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90 transition"
          >
            ✏️ Edit Subjects
          </Link>
        </div>
      </motion.div>

      {/* Subjects List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-xl p-6 mb-6"
      >
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Subjects in Semester {activeSemester}
        </h2>
        
        {subjects.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📚</div>
            <p className="text-secondary mb-4">No subjects in this semester</p>
            <Link
              to="/subjects/editor"
              className="inline-block px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90 transition"
            >
              Add subjects
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {subjects.map((subject, index) => getSubjectRow(subject, index))}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* SGPA Result */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-dark rounded-xl p-6 text-center"
      >
        <p className="text-sm text-secondary mb-2">Semester SGPA</p>
        <p className="text-3xl font-bold text-foreground">
          {subjects.length > 0 ? sgpa.toFixed(2) : '--'}
        </p>
        {subjects.length > 0 && (
          <p className="text-sm text-secondary mt-2">
            Based on {subjects.reduce((sum, s) => sum + (s.credits || 0), 0)} credits
          </p>
        )}
      </motion.div>
    </div>
  );
};

