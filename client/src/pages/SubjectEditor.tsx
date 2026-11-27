import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import type { UserData, Subject } from '../types';

interface SubjectEditorProps {
  userData?: UserData;
  onAddSubject?: (semId: string, subject: Omit<Subject, 'id'>) => void;
  onDeleteSubject?: (semId: string, subjectId: string) => void;
}

export const SubjectEditor: React.FC<SubjectEditorProps> = ({
  userData,
  onAddSubject,
  onDeleteSubject,
}) => {
  const activeSemester = userData?.settings?.lastOpenedSubject || '1';
  const subjects: Subject[] = userData?.semesters?.[activeSemester]?.subjects || [];

  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [credits, setCredits] = useState('4');
  const [type, setType] = useState<'theory' | 'practical'>('theory');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !onAddSubject) return;

    const isPractical = type === 'practical';
    onAddSubject(activeSemester, {
      name: name.trim(),
      credits: parseInt(credits) || 4,
      is_practical: isPractical,
      total_marks: isPractical ? 50 : 100,
      ia_max: isPractical ? 15 : 20,
      mid_max: isPractical ? 0 : 30,
      end_max: isPractical ? 35 : 50,
      ia: '0',
      mid: '0',
      end: '0',
      finalized: false,
    });

    setName('');
    setCredits('4');
    setShowAddForm(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1 flex items-center gap-2">
            <span>📚</span> Subject Manager (Semester {activeSemester})
          </h1>
          <p className="text-secondary text-sm">
            Add, configure credits, and remove subjects for Semester {activeSemester}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/sgpa"
            className="px-4 py-2 glass hover:bg-white/10 text-foreground rounded-xl transition text-sm font-medium"
          >
            ← Back to Calculator
          </Link>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl shadow-lg shadow-purple-600/20 transition text-sm font-semibold flex items-center gap-1.5"
          >
            <span>+</span> Add Subject
          </button>
        </div>
      </div>

      {/* Subjects List */}
      <div className="glass-dark rounded-2xl p-6 border border-white/10 shadow-xl">
        {subjects.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📝</div>
            <h3 className="text-lg font-semibold text-foreground">No subjects found</h3>
            <p className="text-secondary text-sm mb-4">
              Add your first subject to start calculating your GPA.
            </p>
            <button
              onClick={() => setShowAddForm(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-medium"
            >
              + Add Subject
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((subject, index) => {
              const sId = subject.id || String(index);
              return (
                <div
                  key={sId}
                  className="glass rounded-xl p-5 border border-white/10 flex items-center justify-between hover:border-purple-500/40 transition group"
                >
                  <div className="space-y-1">
                    <h3 className="font-bold text-foreground text-base">{subject.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-secondary">
                      <span className="font-semibold text-purple-300">
                        {subject.credits} Credits
                      </span>
                      <span>•</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          subject.is_practical
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-blue-500/20 text-blue-300'
                        }`}
                      >
                        {subject.is_practical ? 'Practical' : 'Theory'}
                      </span>
                      <span>•</span>
                      <span>Max: {subject.total_marks} Marks</span>
                    </div>
                  </div>

                  {onDeleteSubject && (
                    <button
                      onClick={() => onDeleteSubject(activeSemester, sId)}
                      className="p-2 text-gray-400 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition"
                      title="Delete Subject"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-dark border border-white/20 rounded-2xl p-6 w-full max-w-md shadow-2xl"
            >
              <h2 className="text-xl font-bold text-foreground mb-4">Add New Subject</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Distributed Systems"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass border border-white/10 text-foreground focus:outline-none focus:border-purple-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-secondary mb-1">Credits</label>
                    <select
                      value={credits}
                      onChange={(e) => setCredits(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass border border-white/10 text-foreground bg-gray-900 focus:outline-none focus:border-purple-400"
                    >
                      <option value="4">4 Credits (Core)</option>
                      <option value="3">3 Credits</option>
                      <option value="2">2 Credits (Lab)</option>
                      <option value="1">1 Credit</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-secondary mb-1">Type</label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value as 'theory' | 'practical')}
                      className="w-full px-3 py-2 rounded-xl glass border border-white/10 text-foreground bg-gray-900 focus:outline-none focus:border-purple-400"
                    >
                      <option value="theory">Theory (100 M)</option>
                      <option value="practical">Practical (50 M)</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="flex-1 py-2 rounded-xl glass text-secondary hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold shadow-lg shadow-purple-600/25"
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
