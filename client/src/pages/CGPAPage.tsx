import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { calculateCGPA } from '../utils/gradeCalc';
import type { UserData } from '../types';

interface CGPAPageProps {
  userData?: UserData;
  onUpdateSgpa?: (semId: string, sgpa: number) => void;
  onAddSemester?: (semId: string) => void;
  onDeleteSemester?: (semId: string) => void;
}

export const CGPAPage: React.FC<CGPAPageProps> = ({
  userData,
  onUpdateSgpa,
  onAddSemester,
  onDeleteSemester,
}) => {
  const [editingSgpa, setEditingSgpa] = useState<string | null>(null);
  const [tempValue, setTempValue] = useState<string>('');
  const [newSemInput, setNewSemInput] = useState<string>('');
  const [showAddSem, setShowAddSem] = useState<boolean>(false);

  const semesters = Object.entries(userData?.semesters || {}).sort(
    ([a], [b]) => Number(a) - Number(b)
  );

  const totalCredits = semesters.reduce(
    (sum, [, s]) => sum + (s.subjects?.reduce((c, subj) => c + (subj.credits || 0), 0) || 0),
    0
  );

  const weightedSum = semesters.reduce((sum, [, s]) => {
    const credits = s.subjects?.reduce((c, subj) => c + (subj.credits || 0), 0) || 0;
    return sum + (s.sgpa * (credits > 0 ? credits : 20)); // default credit weight if no subjects
  }, 0);

  const totalEffectiveCredits = semesters.reduce((sum, [, s]) => {
    const credits = s.subjects?.reduce((c, subj) => c + (subj.credits || 0), 0) || 0;
    return sum + (credits > 0 ? credits : 20);
  }, 0);

  const cgpa = totalEffectiveCredits > 0 ? weightedSum / totalEffectiveCredits : 0;

  const handleEditStart = (semId: string, currentSgpa: number) => {
    setEditingSgpa(semId);
    setTempValue(currentSgpa.toString());
  };

  const handleEditSave = (semId: string) => {
    const parsed = parseFloat(tempValue);
    if (!isNaN(parsed) && parsed >= 0 && parsed <= 10 && onUpdateSgpa) {
      onUpdateSgpa(semId, parsed);
    }
    setEditingSgpa(null);
  };

  const handleAddSemSubmit = () => {
    const semNumber = newSemInput.trim() || String(semesters.length + 1);
    if (onAddSemester) {
      onAddSemester(semNumber);
    }
    setNewSemInput('');
    setShowAddSem(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
            <span>📈</span> Overall CGPA Tracker
          </h1>
          <p className="text-secondary text-sm">
            Cumulative Grade Point Average calculated with credit-weighted semester contributions
          </p>
        </div>

        <button
          onClick={() => setShowAddSem(true)}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl shadow-lg shadow-purple-500/25 transition text-sm font-semibold flex items-center gap-1.5"
        >
          <span>+</span> Add Semester
        </button>
      </div>

      {/* CGPA Big Stats Banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-dark rounded-3xl p-6 sm:p-10 border border-white/10 shadow-2xl text-center relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <p className="text-xs uppercase tracking-widest text-purple-400 font-bold mb-2">
            Cumulative Grade Point Average
          </p>
          <div className="text-5xl sm:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-300 to-pink-400 mb-3">
            {cgpa.toFixed(2)}
          </div>
          <p className="text-sm font-semibold text-foreground">
            {cgpa >= 9.0
              ? '🏆 First Class with Distinction'
              : cgpa >= 7.5
              ? '⭐ First Class'
              : cgpa >= 6.0
              ? '👍 Second Class'
              : 'Pass'}
          </p>

          <div className="mt-8 flex flex-wrap justify-center items-center gap-4 sm:gap-10 text-xs sm:text-sm text-secondary border-t border-white/10 pt-6">
            <div>
              <span className="block font-bold text-foreground text-lg">{semesters.length}</span>
              <span>Tracked Semesters</span>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div>
              <span className="block font-bold text-foreground text-lg">{totalCredits}</span>
              <span>Total Earned Credits</span>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div>
              <span className="block font-bold text-foreground text-lg">
                {(cgpa * 9.5).toFixed(1)}%
              </span>
              <span>Equivalent Percentage</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Semester List */}
      <div className="glass-dark rounded-2xl p-6 border border-white/10 shadow-xl space-y-4">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <span>📚</span> Semester Contributions
          </h2>
          <span className="text-xs text-secondary">
            Click on any SGPA value to edit directly
          </span>
        </div>

        {semesters.length === 0 ? (
          <div className="text-center py-12 text-secondary">
            No semesters available. Click "Add Semester" to begin.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {semesters.map(([semId, semData]) => {
              const semCredits =
                semData.subjects?.reduce((c, subj) => c + (subj.credits || 0), 0) || 0;
              const isEditing = editingSgpa === semId;

              return (
                <div
                  key={semId}
                  className="glass rounded-xl p-5 border border-white/10 flex items-center justify-between hover:border-purple-500/40 transition group"
                >
                  <div>
                    <h3 className="font-bold text-foreground text-base">Semester {semId}</h3>
                    <p className="text-xs text-secondary mt-0.5">
                      {semData.subjects?.length || 0} Subjects · {semCredits || 20} Credits
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="10"
                          value={tempValue}
                          onChange={(e) => setTempValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleEditSave(semId);
                            if (e.key === 'Escape') setEditingSgpa(null);
                          }}
                          className="w-20 px-2 py-1 text-center font-bold text-foreground glass border border-purple-400 rounded-lg focus:outline-none"
                          autoFocus
                        />
                        <button
                          onClick={() => handleEditSave(semId)}
                          className="px-2 py-1 text-xs bg-green-600 hover:bg-green-500 text-white rounded font-medium"
                        >
                          ✓
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => handleEditStart(semId, semData.sgpa)}
                        className="cursor-pointer px-3 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-200 font-black text-lg transition"
                        title="Click to edit SGPA"
                      >
                        {semData.sgpa.toFixed(2)}
                      </div>
                    )}

                    {onDeleteSemester && semesters.length > 1 && (
                      <button
                        onClick={() => onDeleteSemester(semId)}
                        title="Delete Semester"
                        className="p-1.5 text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition rounded-lg hover:bg-red-500/10"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Semester Modal */}
      <AnimatePresence>
        {showAddSem && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-dark border border-white/20 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
            >
              <h3 className="text-lg font-bold text-foreground mb-3">Add New Semester</h3>
              <p className="text-xs text-secondary mb-4">
                Enter the semester number to add to your plan.
              </p>
              <input
                type="number"
                placeholder={`e.g. ${semesters.length + 1}`}
                value={newSemInput}
                onChange={(e) => setNewSemInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl glass border border-white/10 text-foreground mb-4 focus:outline-none focus:border-purple-400"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddSem(false)}
                  className="flex-1 py-2 rounded-xl glass text-secondary hover:text-foreground text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddSemSubmit}
                  className="flex-1 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm"
                >
                  Add
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
