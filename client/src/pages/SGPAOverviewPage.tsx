import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { calculateSGPA, computeFinalGrade, calculateMarkTotal, getGradePoint } from '../utils/gradeCalc';
import type { UserData, Subject } from '../types';

interface SGPAOverviewPageProps {
  userData?: UserData;
  onUpdateMarks?: (semId: string, subjectId: string, field: 'ia' | 'mid' | 'end', val: string) => void;
  onAddSubject?: (semId: string, subject: Omit<Subject, 'id'>) => void;
  onDeleteSubject?: (semId: string, subjectId: string) => void;
  onSelectSemester?: (semId: string) => void;
  onAddSemester?: (semId: string) => void;
}

export const SGPAOverviewPage: React.FC<SGPAOverviewPageProps> = ({
  userData,
  onUpdateMarks,
  onAddSubject,
  onDeleteSubject,
  onSelectSemester,
  onAddSemester,
}) => {
  const activeSemester = userData?.settings?.lastOpenedSubject || '1';
  const semesters = Object.entries(userData?.semesters || {}).sort(
    ([a], [b]) => Number(a) - Number(b)
  );

  const activeSemData = userData?.semesters?.[activeSemester];
  const subjects = activeSemData?.subjects || [];
  const liveSgpa = calculateSGPA(subjects);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjCredits, setNewSubjCredits] = useState('4');
  const [newSubjType, setNewSubjType] = useState<'theory' | 'practical'>('theory');

  const [newSemInput, setNewSemInput] = useState('');
  const [showNewSemInput, setShowNewSemInput] = useState(false);

  const handleAddSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjName.trim() || !onAddSubject) return;

    const isPractical = newSubjType === 'practical';
    onAddSubject(activeSemester, {
      name: newSubjName.trim(),
      credits: parseInt(newSubjCredits) || 4,
      is_practical: isPractical,
      total_marks: isPractical ? 50 : 100,
      ia_max: isPractical ? 15 : 20,
      mid_max: isPractical ? 0 : 30,
      end_max: isPractical ? 35 : 50,
      ia: '0',
      mid: isPractical ? '0' : '0',
      end: '0',
      finalized: false,
    });

    setNewSubjName('');
    setNewSubjCredits('4');
    setShowAddModal(false);
  };

  const handleCreateSemester = () => {
    const semNumber = newSemInput.trim() || String(semesters.length + 1);
    if (onAddSemester) {
      onAddSemester(semNumber);
      if (onSelectSemester) onSelectSemester(semNumber);
    }
    setNewSemInput('');
    setShowNewSemInput(false);
  };

  const totalCredits = subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header & Semester Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
            <span>✏️</span> Semester SGPA Calculator
          </h1>
          <p className="text-secondary text-sm">
            Enter your internal, mid, and end semester marks for instant real-time SGPA
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl shadow-lg shadow-purple-500/25 transition text-sm font-semibold flex items-center gap-1.5"
          >
            <span>+</span> Add Subject
          </button>
        </div>
      </div>

      {/* Semester Switcher Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10">
        {semesters.map(([semId]) => (
          <button
            key={semId}
            onClick={() => onSelectSemester && onSelectSemester(semId)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition flex items-center gap-2 ${
              activeSemester === semId
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'glass-dark text-secondary hover:text-foreground'
            }`}
          >
            Semester {semId}
          </button>
        ))}

        {showNewSemInput ? (
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              placeholder="Sem #"
              value={newSemInput}
              onChange={(e) => setNewSemInput(e.target.value)}
              className="w-20 px-2.5 py-1.5 text-xs rounded-lg glass-dark border border-white/20 text-foreground"
            />
            <button
              onClick={handleCreateSemester}
              className="px-2.5 py-1.5 text-xs bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium"
            >
              Add
            </button>
            <button
              onClick={() => setShowNewSemInput(false)}
              className="px-2 py-1.5 text-xs bg-gray-700 text-gray-300 rounded-lg"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowNewSemInput(true)}
            className="px-3 py-2 rounded-xl text-xs glass-dark border border-dashed border-white/20 hover:border-purple-400 text-secondary hover:text-foreground transition"
          >
            + New Sem
          </button>
        )}
      </div>

      {/* SGPA Summary Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-2xl p-6 border border-white/10 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6"
      >
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center text-3xl font-black text-white shadow-lg shadow-purple-500/30">
            {liveSgpa.toFixed(2)}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-purple-400 mb-1">
              Semester {activeSemester} SGPA
            </div>
            <h2 className="text-2xl font-bold text-foreground">
              {liveSgpa >= 9.0
                ? 'Outstanding (O Grade)'
                : liveSgpa >= 8.0
                ? 'Excellent (A+ Grade)'
                : liveSgpa >= 7.0
                ? 'Very Good (A Grade)'
                : liveSgpa >= 6.0
                ? 'Good (B+ Grade)'
                : 'In Progress'}
            </h2>
            <p className="text-xs text-secondary mt-1">
              {subjects.length} Subjects | {totalCredits} Total Semester Credits
            </p>
          </div>
        </div>

        {/* Performance Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full md:w-auto text-center">
          <div className="glass rounded-xl p-3 border border-white/5">
            <span className="text-xs text-secondary block">Total Credits</span>
            <span className="text-xl font-bold text-foreground">{totalCredits}</span>
          </div>
          <div className="glass rounded-xl p-3 border border-white/5">
            <span className="text-xs text-secondary block">Completed</span>
            <span className="text-xl font-bold text-green-400">
              {subjects.filter((s) => s.grade && s.grade !== 'F').length} / {subjects.length}
            </span>
          </div>
          <div className="glass rounded-xl p-3 border border-white/5 col-span-2 sm:col-span-1">
            <span className="text-xs text-secondary block">Theory Rule</span>
            <span className="text-xs font-semibold text-purple-300">End Sem ≥ 35</span>
          </div>
        </div>
      </motion.div>

      {/* Subjects Table */}
      <div className="glass-dark rounded-2xl p-4 sm:p-6 border border-white/10 shadow-xl overflow-hidden">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <span>📚</span> Subjects & Marks Breakdown
          </h2>
          <span className="text-xs text-secondary hidden sm:inline">
            Formulas: Theory = IA + Mid + End/2 | Practical = IA + End
          </span>
        </div>

        {subjects.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📝</div>
            <h3 className="text-lg font-semibold text-foreground">No subjects in this semester yet</h3>
            <p className="text-sm text-secondary mb-4">Click below to add your first subject</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-medium"
            >
              + Add Subject
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-white/10 text-xs text-secondary uppercase tracking-wider">
                  <th className="py-3 px-3">Subject Name</th>
                  <th className="py-3 px-2 text-center">Type</th>
                  <th className="py-3 px-2 text-center">Cr</th>
                  <th className="py-3 px-2 text-center">IA (Max {20})</th>
                  <th className="py-3 px-2 text-center">Mid (Max {30})</th>
                  <th className="py-3 px-2 text-center">End (Max {50})</th>
                  <th className="py-3 px-2 text-center">Total</th>
                  <th className="py-3 px-2 text-center">Grade</th>
                  <th className="py-3 px-2 text-center">Pts</th>
                  <th className="py-3 px-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {subjects.map((subject, idx) => {
                  const sId = subject.id || String(idx);
                  const isPract = subject.is_practical;
                  const total = calculateMarkTotal(subject);
                  const grade = computeFinalGrade(subject);
                  const gradePt = getGradePoint(grade);
                  const endNum = parseFloat(subject.end) || 0;
                  const failsEndRule = !isPract && endNum > 0 && endNum < 35;

                  return (
                    <tr key={sId} className="hover:bg-white/5 transition group">
                      {/* Name */}
                      <td className="py-3 px-3 font-medium text-foreground">
                        {subject.name}
                        {failsEndRule && (
                          <span className="block text-[10px] text-red-400 font-normal">
                            ⚠️ End Sem &lt; 35 (Theory Fail)
                          </span>
                        )}
                      </td>

                      {/* Type badge */}
                      <td className="py-3 px-2 text-center">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            isPract
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          }`}
                        >
                          {isPract ? 'Practical' : 'Theory'}
                        </span>
                      </td>

                      {/* Credits */}
                      <td className="py-3 px-2 text-center font-semibold text-foreground">
                        {subject.credits}
                      </td>

                      {/* IA Input */}
                      <td className="py-3 px-2 text-center">
                        <input
                          type="number"
                          min="0"
                          max={subject.ia_max}
                          value={subject.ia}
                          onChange={(e) => onUpdateMarks && onUpdateMarks(activeSemester, sId, 'ia', e.target.value)}
                          className="w-16 mx-auto text-center px-2 py-1 rounded-lg glass border border-white/10 text-foreground font-semibold focus:border-purple-400 focus:outline-none"
                        />
                      </td>

                      {/* Mid Input */}
                      <td className="py-3 px-2 text-center">
                        {isPract ? (
                          <span className="text-gray-500 text-xs">—</span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            max={subject.mid_max}
                            value={subject.mid}
                            onChange={(e) => onUpdateMarks && onUpdateMarks(activeSemester, sId, 'mid', e.target.value)}
                            className="w-16 mx-auto text-center px-2 py-1 rounded-lg glass border border-white/10 text-foreground font-semibold focus:border-purple-400 focus:outline-none"
                          />
                        )}
                      </td>

                      {/* End Input */}
                      <td className="py-3 px-2 text-center">
                        <input
                          type="number"
                          min="0"
                          max={subject.end_max}
                          value={subject.end}
                          onChange={(e) => onUpdateMarks && onUpdateMarks(activeSemester, sId, 'end', e.target.value)}
                          className={`w-16 mx-auto text-center px-2 py-1 rounded-lg glass border font-semibold focus:outline-none ${
                            failsEndRule
                              ? 'border-red-500 text-red-400'
                              : 'border-white/10 text-foreground focus:border-purple-400'
                          }`}
                        />
                      </td>

                      {/* Total */}
                      <td className="py-3 px-2 text-center font-bold text-foreground">
                        {total.toFixed(1)}
                        <span className="text-[10px] text-secondary font-normal">/{subject.total_marks}</span>
                      </td>

                      {/* Grade */}
                      <td className="py-3 px-2 text-center">
                        {grade ? (
                          <span
                            className={`inline-block w-8 text-center py-0.5 rounded-md font-bold text-xs ${
                              grade === 'O'
                                ? 'bg-emerald-500 text-white'
                                : grade === 'A+'
                                ? 'bg-blue-600 text-white'
                                : grade === 'A'
                                ? 'bg-cyan-600 text-white'
                                : grade === 'B+'
                                ? 'bg-yellow-500 text-black'
                                : grade === 'B'
                                ? 'bg-amber-600 text-white'
                                : grade === 'F'
                                ? 'bg-red-600 text-white'
                                : 'bg-gray-600 text-white'
                            }`}
                          >
                            {grade}
                          </span>
                        ) : (
                          <span className="text-secondary text-xs">...</span>
                        )}
                      </td>

                      {/* Grade Point */}
                      <td className="py-3 px-2 text-center font-semibold text-purple-300">
                        {gradePt}
                      </td>

                      {/* Delete */}
                      <td className="py-3 px-2 text-center">
                        <button
                          onClick={() => onDeleteSubject && onDeleteSubject(activeSemester, sId)}
                          title="Delete Subject"
                          className="p-1 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Subject Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-dark border border-white/20 rounded-2xl p-6 w-full max-w-md shadow-2xl text-foreground"
            >
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <span>➕</span> Add Subject to Sem {activeSemester}
                </h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddSubjectSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Compiler Design"
                    value={newSubjName}
                    onChange={(e) => setNewSubjName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass border border-white/10 focus:border-purple-400 focus:outline-none text-foreground"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-secondary mb-1">
                      Credits
                    </label>
                    <select
                      value={newSubjCredits}
                      onChange={(e) => setNewSubjCredits(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass border border-white/10 focus:border-purple-400 focus:outline-none text-foreground bg-gray-900"
                    >
                      <option value="4">4 Credits (Core)</option>
                      <option value="3">3 Credits</option>
                      <option value="2">2 Credits (Lab)</option>
                      <option value="1">1 Credit</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-secondary mb-1">
                      Type
                    </label>
                    <select
                      value={newSubjType}
                      onChange={(e) => setNewSubjType(e.target.value as 'theory' | 'practical')}
                      className="w-full px-3 py-2 rounded-xl glass border border-white/10 focus:border-purple-400 focus:outline-none text-foreground bg-gray-900"
                    >
                      <option value="theory">Theory (IA+Mid+End)</option>
                      <option value="practical">Practical (IA+End)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-xl glass hover:bg-white/10 text-secondary transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 font-semibold text-white shadow-lg shadow-purple-500/25 transition"
                  >
                    Save Subject
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
