import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { UserData, Subject } from '../types';
import {
  calculateSGPA,
  computeFinalGrade,
  calculateMarkTotal,
  getGradePoint,
  redistributeTargetMarks,
  isSubjectFinalized,
} from '../utils/gradeCalc';
import { generateAcademicAdvice, AIAdviceResult } from '../utils/aiAdvisor';

interface PlanningPageProps {
  userData?: UserData;
  onUpdateMarks?: (semId: string, subjectId: string, field: 'ia' | 'mid' | 'end', val: string) => void;
}

export const PlanningPage: React.FC<PlanningPageProps> = ({ userData, onUpdateMarks }) => {
  const activeSemester = userData?.settings?.lastOpenedSubject || '1';
  const semesterData = userData?.semesters?.[activeSemester];
  const subjects: Subject[] = semesterData?.subjects || [];
  const currentSgpa = calculateSGPA(subjects);

  // Target SGPA state
  const [targetSgpa, setTargetSgpa] = useState<number>(9.0);

  // Locked subjects set
  const [lockedIds, setLockedIds] = useState<Set<string>>(() => {
    const s = new Set<string>();
    subjects.forEach((subj, idx) => {
      if (isSubjectFinalized(subj)) {
        s.add(subj.id || String(idx));
      }
    });
    return s;
  });

  // What-If Simulation marks state: record of subjectId -> simulated end marks
  const [simulatedEndMarks, setSimulatedEndMarks] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    subjects.forEach((s, idx) => {
      init[s.id || String(idx)] = parseFloat(s.end) || 35;
    });
    return init;
  });

  const [distributeStatus, setDistributeStatus] = useState<string | null>(null);

  // Toggle lock
  const toggleLock = (sId: string) => {
    setLockedIds((prev) => {
      const next = new Set(prev);
      if (next.has(sId)) {
        next.delete(sId);
      } else {
        next.add(sId);
      }
      return next;
    });
  };

  // Run auto redistribution
  const handleAutoDistribute = () => {
    const res = redistributeTargetMarks(subjects, targetSgpa, lockedIds);
    setSimulatedEndMarks((prev) => ({
      ...prev,
      ...res.distributedMarks,
    }));

    if (res.achievable) {
      setDistributeStatus(`✅ Achievable! Projected SGPA: ${res.predictedSgpa.toFixed(2)}`);
    } else {
      setDistributeStatus(
        `⚠️ Target ${targetSgpa.toFixed(2)} cannot be fully reached with current lock state. Max projected: ${res.predictedSgpa.toFixed(2)}`
      );
    }

    setTimeout(() => setDistributeStatus(null), 5000);
  };

  // Calculate simulated SGPA
  const simulatedSubjects: Subject[] = subjects.map((s, idx) => {
    const sId = s.id || String(idx);
    const endSim = simulatedEndMarks[sId] ?? (parseFloat(s.end) || 0);
    const simSubj: Subject = {
      ...s,
      end: String(endSim),
    };
    simSubj.grade = computeFinalGrade(simSubj);
    simSubj.grade_point = getGradePoint(simSubj.grade);
    return simSubj;
  });
  const simulatedSgpa = calculateSGPA(simulatedSubjects);

  // AI Advice state
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiResult, setAiResult] = useState<AIAdviceResult | null>(null);

  const handleGenerateAi = async () => {
    if (!userData) return;
    setLoadingAi(true);
    try {
      const result = await generateAcademicAdvice(userData, activeSemester, targetSgpa);
      setAiResult(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAi(false);
    }
  };

  const handleApplySimulatedMarks = () => {
    if (!onUpdateMarks) return;
    Object.entries(simulatedEndMarks).forEach(([sId, endVal]) => {
      onUpdateMarks(activeSemester, sId, 'end', String(endVal));
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
              <span>🎯</span> AI Academic & Grade Planner
            </h1>
            <p className="text-secondary text-sm">
              Target SGPA optimization, greedy mark redistribution, and Gemini AI study strategies
            </p>
          </div>

          <button
            onClick={handleGenerateAi}
            disabled={loadingAi || subjects.length === 0}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold shadow-lg shadow-purple-500/30 transition flex items-center gap-2 disabled:opacity-50 text-xs sm:text-sm"
          >
            {loadingAi ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Consulting Gemini AI...</span>
              </>
            ) : (
              <>
                <span>✨</span>
                <span>Generate AI Study Strategy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Target SGPA & What-If Simulator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Target SGPA Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-dark rounded-3xl p-6 border shadow-xl flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <span>🎯</span> SGPA Target
              </h2>
              <span className="text-xs px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-400 font-bold border border-purple-500/30">
                Sem {activeSemester}
              </span>
            </div>

            <p className="text-xs text-secondary mb-4">
              Slide to set target SGPA. Click "Auto-Distribute" to calculate required End marks across unlocked courses.
            </p>

            <div className="text-center py-4 bg-black/5 dark:bg-white/5 rounded-2xl border mb-4">
              <span className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-pink-500">
                {targetSgpa.toFixed(2)}
              </span>
              <span className="block text-xs text-secondary mt-1">
                Current: <strong>{currentSgpa.toFixed(2)}</strong>
              </span>
            </div>

            {/* Range Slider */}
            <input
              type="range"
              min="5.0"
              max="10.0"
              step="0.1"
              value={targetSgpa}
              onChange={(e) => setTargetSgpa(parseFloat(e.target.value))}
              className="w-full accent-purple-500 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-secondary mt-1 font-mono">
              <span>5.0</span>
              <span>7.5</span>
              <span>10.0</span>
            </div>

            <button
              onClick={handleAutoDistribute}
              className="mt-5 w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition flex items-center justify-center gap-1.5"
            >
              <span>⚡</span>
              <span>Auto-Distribute for Target {targetSgpa.toFixed(2)}</span>
            </button>

            {distributeStatus && (
              <div className="mt-3 p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-[11px] text-purple-300">
                {distributeStatus}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-black/10 dark:border-white/10 text-xs text-secondary space-y-1">
            <div className="flex justify-between">
              <span>Simulated SGPA:</span>
              <strong className="text-purple-400 font-bold">{simulatedSgpa.toFixed(2)}</strong>
            </div>
            <div className="flex justify-between">
              <span>SGPA Difference:</span>
              <strong className={simulatedSgpa >= targetSgpa ? 'text-green-500' : 'text-yellow-500'}>
                {(simulatedSgpa - targetSgpa >= 0 ? '+' : '') + (simulatedSgpa - targetSgpa).toFixed(2)}
              </strong>
            </div>
          </div>
        </motion.div>

        {/* What-If Interactive Simulator */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-dark rounded-3xl p-6 border shadow-xl lg:col-span-2 flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <span>🎛️</span> "What-If" Exam Simulator & Lock Controls
                </h2>
                <p className="text-xs text-secondary">
                  Toggle 🔒 to freeze known marks. Drag sliders to preview projected grades in real time.
                </p>
              </div>

              <button
                onClick={handleApplySimulatedMarks}
                className="px-3 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition font-bold whitespace-nowrap shadow-sm"
              >
                Apply to Real Marks
              </button>
            </div>

            {subjects.length === 0 ? (
              <div className="text-center py-8 text-secondary text-sm">
                No subjects found in Semester {activeSemester}. Add subjects in the SGPA page first.
              </div>
            ) : (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {subjects.map((s, idx) => {
                  const sId = s.id || String(idx);
                  const endVal = simulatedEndMarks[sId] ?? (parseFloat(s.end) || 0);
                  const simSubj = simulatedSubjects[idx];
                  const grade = simSubj?.grade;
                  const isPract = s.is_practical;
                  const isLocked = lockedIds.has(sId);

                  return (
                    <div
                      key={sId}
                      className="glass rounded-2xl p-3 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                    >
                      {/* Name & Lock */}
                      <div className="flex items-center gap-2.5 min-w-[150px]">
                        <button
                          onClick={() => toggleLock(sId)}
                          className={`p-1.5 rounded-lg text-xs transition border ${
                            isLocked
                              ? 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                              : 'bg-black/5 dark:bg-white/5 text-secondary border-black/10 dark:border-white/10 hover:text-foreground'
                          }`}
                          title={isLocked ? 'Locked (will not be modified by auto-distribution)' : 'Unlocked'}
                        >
                          {isLocked ? '🔒' : '🔓'}
                        </button>
                        <div>
                          <p className="text-xs font-bold truncate max-w-[170px]">{s.name}</p>
                          <p className="text-[10px] text-secondary">
                            {s.credits} Credits · {isPract ? 'Practical' : 'Theory'}
                          </p>
                        </div>
                      </div>

                      {/* Slider */}
                      <div className="flex-1 w-full sm:w-auto flex items-center gap-2">
                        <span className="text-xs font-mono font-bold w-7 text-right">
                          {endVal}
                        </span>
                        <input
                          type="range"
                          min="0"
                          max={s.end_max}
                          value={endVal}
                          onChange={(e) =>
                            setSimulatedEndMarks((prev) => ({
                              ...prev,
                              [sId]: parseInt(e.target.value) || 0,
                            }))
                          }
                          className="flex-1 accent-purple-500 cursor-pointer"
                        />
                        <span className="text-[10px] font-mono text-secondary w-7">
                          /{s.end_max}
                        </span>
                      </div>

                      {/* Grade Badge */}
                      <div className="flex items-center gap-2 min-w-[75px] justify-end">
                        <span
                          className={`text-xs font-black px-2 py-0.5 rounded ${
                            grade === 'O'
                              ? 'bg-emerald-500 text-white'
                              : grade === 'A+'
                              ? 'bg-blue-600 text-white'
                              : grade === 'A'
                              ? 'bg-cyan-600 text-white'
                              : grade === 'B+'
                              ? 'bg-yellow-500 text-black'
                              : grade === 'F'
                              ? 'bg-red-600 text-white'
                              : 'bg-gray-600 text-white'
                          }`}
                        >
                          {grade || '—'}
                        </span>
                        <span className="text-xs text-purple-400 font-extrabold">
                          {simSubj?.grade_point || 0} pts
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* AI Advice Output Card */}
      <AnimatePresence>
        {aiResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="glass-dark rounded-3xl p-6 sm:p-8 border shadow-2xl space-y-6"
          >
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-black/10 dark:border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">✨</span>
                  <h2 className="text-xl font-bold">{aiResult.title}</h2>
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                      aiResult.source === 'gemini'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                    }`}
                  >
                    {aiResult.source === 'gemini' ? 'Gemini AI' : 'Academic Heuristic'}
                  </span>
                </div>
                <p className="text-xs text-secondary mt-1">{aiResult.summary}</p>
              </div>

              <button
                onClick={() => setAiResult(null)}
                className="text-secondary hover:text-foreground text-xs px-2.5 py-1 rounded-lg glass"
              >
                Dismiss
              </button>
            </div>

            {/* High Priority Subjects */}
            {aiResult.highPrioritySubjects.length > 0 && (
              <div>
                <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5">
                  <span>⚡</span> High Leverage Subjects (Highest GPA Impact)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {aiResult.highPrioritySubjects.map((item, idx) => (
                    <div
                      key={idx}
                      className="glass rounded-2xl p-4 border space-y-2"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-sm">{item.name}</h4>
                          <span className="text-xs text-purple-400 font-semibold">
                            {item.credits} Credits Course
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            item.urgency === 'high'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                          }`}
                        >
                          {item.urgency} priority
                        </span>
                      </div>
                      <p className="text-xs text-secondary">{item.reason}</p>
                      <div className="text-xs font-bold text-emerald-500 pt-1">
                        🎯 Recommended End Sem Target: {item.targetEndMarks} marks
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full Report Details */}
            {aiResult.fullReport && (
              <div className="glass rounded-2xl p-5 border space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Detailed Academic Assessment
                </h3>
                <div className="text-xs leading-relaxed whitespace-pre-line font-sans">
                  {aiResult.fullReport}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
