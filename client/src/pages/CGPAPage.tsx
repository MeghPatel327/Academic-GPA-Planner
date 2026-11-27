/**
 * CGPA Page Component
 * Overall CGPA tracking across all semesters
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { calculateCGPA } from '../utils/gradeCalc';
import type { UserData } from '../types';

interface CGPAPageProps {
  userData?: UserData;
}

export const CGPAPage: React.FC<CGPAPageProps> = ({ userData }) => {
  const [editingSgpa, setEditingSgpa] = useState<string | null>(null);
  const [tempValue, setTempValue] = useState<string>('');
  
  const semesters = Object.entries(userData?.semesters || {});
  const totalCredits = semesters.reduce((sum, [, s]) => 
    sum + (s.subjects?.reduce((c, subj) => c + (subj.credits || 0), 0) || 0), 0
  );
  
  const weightedSum = semesters.reduce((sum, [, s]) => {
    const credits = s.subjects?.reduce((c, subj) => c + (subj.credits || 0), 0) || 0;
    return sum + (s.sgpa * credits);
  }, 0);
  
  const cgpa = totalCredits > 0 ? weightedSum / totalCredits : 0;

  const handleEditStart = (semId: string, currentSgpa: number) => {
    setEditingSgpa(semId);
    setTempValue(currentSgpa.toString());
  };

  const handleEditSave = (semId: string) => {
    // In a real app, this would update Firestore
    console.log('Saving SGPA for', semId, ':', tempValue);
    setEditingSgpa(null);
  };

  const handleEditCancel = () => {
    setEditingSgpa(null);
    setTempValue('');
  };

  const handleEditKeyDown = (semId: string, e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleEditSave(semId);
    } else if (e.key === 'Escape') {
      handleEditCancel();
    }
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
          📈 Overall CGPA
        </h1>
        <p className="text-secondary">Enter SGPA for each semester</p>
      </motion.div>

      {/* CGPA Result Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-dark rounded-xl p-6 sm:p-8 mb-6"
      >
        <div className="text-center">
          <p className="text-sm text-secondary mb-2">Your CGPA</p>
          <p className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
            {cgpa.toFixed(2)}
          </p>
          <div className="flex justify-center items-center gap-6 text-sm text-secondary">
            <span>Total Credits: {totalCredits}</span>
            <span>Semesters: {semesters.length}</span>
          </div>
        </div>
      </motion.div>

      {/* Semester SGPA Entries */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-xl p-6"
      >
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Semester SGPA Entries
        </h2>
        
        {semesters.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-3xl mb-3">📚</div>
            <p className="text-secondary">No semester data available</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              Add subjects in the SGPA tab to see calculations
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {semesters.map(([semId, semData], index) => {
                const subjectCount = semData.subjects?.length || 0;
                const credits = semData.subjects?.reduce((c, subj) => c + (subj.credits || 0), 0) || 0;
                
                return (
                  <motion.div
                    key={semId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center p-4 bg-white/5 rounded-lg"
                  >
                    <div className="sm:col-span-1">
                      <p className="font-medium text-foreground">Semester {semId}</p>
                      <p className="text-sm text-secondary">{subjectCount} subjects, Cr: {credits}</p>
                    </div>
                    
                    <div className="sm:col-span-1">
                      <label className="block text-sm text-secondary mb-1">SGPA</label>
                      {editingSgpa === semId ? (
                        <input
                          type="number"
                          min="0"
                          max="10"
                          step="0.01"
                          value={tempValue}
                          onChange={(e) => setTempValue(e.target.value)}
                          onKeyDown={(e) => handleEditKeyDown(semId, e)}
                          className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-foreground text-lg font-medium"
                          autoFocus
                        />
                      ) : (
                        <div
                          className="text-lg font-medium text-foreground cursor-pointer hover:bg-white/10 px-2 py-1 rounded"
                          onClick={() => handleEditStart(semId, semData.sgpa)}
                        >
                          {semData.sgpa.toFixed(2)}
                        </div>
                      )}
                    </div>
                    
                    <div className="sm:col-span-1">
                      <label className="block text-sm text-secondary mb-1">Grade Range</label>
                      <p className="text-foreground font-medium">
                        {semData.sgpa >= 9 ? 'O/A+' : 
                         semData.sgpa >= 8 ? 'A' : 
                         semData.sgpa >= 7 ? 'B+' : 
                         semData.sgpa >= 6 ? 'B' : 
                         semData.sgpa >= 5 ? 'C' : 'Improve'}
                      </p>
                    </div>
                    
                    <div className="sm:col-span-2">
                      <label className="block text-sm text-secondary mb-1">Target SGPA</label>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        placeholder="e.g. 8.5"
                        className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-foreground placeholder:text-gray-400"
                      />
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* CGPA Improvement Tips */}
      {cgpa > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-6 glass-dark rounded-xl p-6"
        >
          <h3 className="font-semibold text-foreground mb-3">📊 CGPA Analysis</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-white/5 rounded-lg p-4">
              <p className="text-secondary mb-1">Performance Level</p>
              <p className="font-bold text-foreground">
                {cgpa >= 9 ? 'Excellent (Outstanding)' : 
                 cgpa >= 8 ? 'Very Good (First Class)' : 
                 cgpa >= 7 ? 'Good (Second Class)' : 
                 cgpa >= 6 ? 'Pass Class' : 'Needs Improvement'}
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-4">
              <p className="text-secondary mb-1">Improvement Needed</p>
              <p className="font-bold text-foreground">
                {cgpa < 8 ? `${(8 - cgpa).toFixed(2)} grade points to reach target` : 'Well above target'}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};