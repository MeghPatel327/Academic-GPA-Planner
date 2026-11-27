/**
 * Subject Editor Modal/Page
 * Add and edit subjects for current semester
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import type { Subject } from '../types';

export const SubjectEditor: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 sm:mb-8"
      >
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
              📚 Subject Editor
            </h1>
            <p className="text-secondary">Add or edit subjects for your semester</p>
          </div>
          <Link
            to="/sgpa"
            className="px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90 transition"
          >
            ← Back to SGPA
          </Link>
        </div>
      </motion.div>

      {/* Subjects List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-xl p-6 mb-6"
      >
        <button
          onClick={() => setShowAddForm(true)}
          className="w-full sm:w-auto px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90 transition mb-4"
        >
          ➕ Add Subject
        </button>

        {subjects.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📝</div>
            <p className="text-secondary">No subjects yet</p>
          </div>
        ) : (
          <AnimatePresence>
            <div className="space-y-3">
              {subjects.map((subject, index) => (
                <motion.div
                  key={subject.id || index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="glass rounded-lg p-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div>
                      <label className="text-xs text-secondary">Name</label>
                      <p className="text-foreground font-medium">{subject.name}</p>
                    </div>
                    <div>
                      <label className="text-xs text-secondary">Credits</label>
                      <p className="text-foreground font-medium">{subject.credits}</p>
                    </div>
                    <div>
                      <label className="text-xs text-secondary">Type</label>
                      <p className="text-foreground font-medium">
                        {subject.is_practical ? 'Practical' : 'Theory'}
                      </p>
                    </div>
                    <div className="text-right">
                      <button className="px-3 py-1 text-sm bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded hover:opacity-90">
                        Delete
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </AnimatePresence>
        )}
      </motion.div>

      {/* Add Subject Form Modal */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="glass-dark rounded-xl p-6 w-full max-w-md mx-4"
            >
              <h2 className="text-xl font-bold text-foreground mb-4">Add New Subject</h2>
              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Subject Name"
                  className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg"
                />
                <input
                  type="number"
                  placeholder="Credits (e.g., 4)"
                  className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg"
                />
                <select className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg">
                  <option value="theory">Theory</option>
                  <option value="practical">Practical</option>
                </select>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg"
                >
                  Cancel
                </button>
                <button className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90">
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};