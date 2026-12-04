import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Target,
  Sparkles,
  Lock,
  Unlock,
  Calculator,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Send,
  Trash2,
  Bot,
  User,
} from 'lucide-react';
import { AppStateData, Subject } from '../types';
import {
  GRADE_SCALE,
  GRADE_NAMES,
  isSubjectFinalized,
  computeSubjectGrade,
  gradePointForEnd,
  redistributeSGPATarget,
  calculateCGPA,
} from '../utils/gradeCalc';
import { sendAdvisorChat, ChatMessage } from '../utils/aiAdvisor';
import { cn } from '../utils/cn';

interface PlanningPageProps {
  data: AppStateData;
  activeSemester: string;
}

const CHAT_STORAGE_KEY = 'academic_ai_chat_history_v1';
const MAX_CHAT_HISTORY = 20;

const QUICK_PROMPTS = [
  'How can I maximize my SGPA this semester?',
  'Which subjects need urgent attention?',
  'How can I raise my CGPA in the next 2 semesters?',
];

function loadChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function PlanningPage({ data, activeSemester }: PlanningPageProps) {
  const [activeTab, setActiveTab] = useState<'subject' | 'sgpa' | 'ai'>('sgpa');
  const subjects = useMemo(
    () => data.semesters[activeSemester]?.subjects || [],
    [data.semesters, activeSemester]
  );

  // --- Subject Grade Predictor State ---
  const [selectedSubjId, setSelectedSubjId] = useState<string>('');
  const [predIA, setPredIA] = useState<string>('');
  const [predMid, setPredMid] = useState<string>('');
  const [predEnd, setPredEnd] = useState<string>('');
  const [targetGrade, setTargetGrade] = useState<string>('O');

  useEffect(() => {
    if (subjects.length > 0) {
      const first = subjects.find((s) => s.id === selectedSubjId) || subjects[0];
      setSelectedSubjId(first.id);
      setPredIA(String(first.ia ?? ''));
      setPredMid(String(first.mid ?? ''));
      setPredEnd(String(first.end ?? ''));
    } else {
      setSelectedSubjId('');
    }
  }, [subjects, selectedSubjId]);

  const selectedSubj: Subject | undefined = subjects.find((s) => s.id === selectedSubjId);

  const handleSelectSubject = (id: string) => {
    setSelectedSubjId(id);
    const s = subjects.find((x) => x.id === id);
    if (s) {
      setPredIA(String(s.ia ?? ''));
      setPredMid(String(s.mid ?? ''));
      setPredEnd(String(s.end ?? ''));
    }
  };

  const subjectPrediction = useMemo(() => {
    if (!selectedSubj) return null;
    const isPrac = selectedSubj.is_practical;
    const totalMax = selectedSubj.total_marks || 100;
    const endMax = selectedSubj.end_max || (isPrac ? 50 : 100);
    const iaMax = selectedSubj.ia_max || (isPrac ? 50 : 25);
    const midMax = selectedSubj.mid_max || 25;

    const ia = predIA.trim() !== '' ? parseFloat(predIA) : null;
    const mid = !isPrac && predMid.trim() !== '' ? parseFloat(predMid) : null;
    const end = predEnd.trim() !== '' ? parseFloat(predEnd) : null;

    const gradeObj = GRADE_SCALE.find((g) => g.grade === targetGrade);
    if (!gradeObj) return null;
    const minNeeded = (gradeObj.min / 100) * totalMax;

    const messages: string[] = [];
    let achievable = true;

    if (isPrac) {
      const iaVal = ia ?? 0;
      const endVal = end ?? 0;
      const curTotal = iaVal + endVal;
      if (ia !== null && end !== null) {
        if (curTotal >= minNeeded) {
          messages.push(`Achieved ${targetGrade}! Total: ${curTotal.toFixed(1)}/${totalMax}`);
        } else {
          achievable = false;
          messages.push(`Short by ${(minNeeded - curTotal).toFixed(1)} marks for ${targetGrade}.`);
        }
      } else if (ia !== null) {
        const neededEnd = minNeeded - iaVal;
        if (neededEnd <= 0) messages.push(`IA alone secures ${targetGrade}!`);
        else if (neededEnd <= endMax)
          messages.push(`Need End >= ${neededEnd.toFixed(1)} / ${endMax}`);
        else {
          achievable = false;
          messages.push(`Impossible: would need End = ${neededEnd.toFixed(1)} (max ${endMax}).`);
        }
      } else {
        messages.push(`Need total >= ${minNeeded.toFixed(1)} / ${totalMax}.`);
      }
    } else {
      const iaVal = ia ?? 0;
      const midVal = mid ?? 0;
      const endVal = end ?? 0;
      const curTotal = iaVal + midVal + endVal / 2;
      const filled = [ia, mid, end].filter((x) => x !== null).length;

      if (filled === 3) {
        if (curTotal >= minNeeded && endVal >= 35) {
          messages.push(`Achieved ${targetGrade}! Total: ${curTotal.toFixed(1)}/${totalMax}`);
        } else {
          achievable = false;
          if (curTotal < minNeeded) {
            messages.push(`Short by ${(minNeeded - curTotal).toFixed(1)} marks.`);
          }
          if (endVal < 35) {
            messages.push('End < 35 triggers automatic Fail rule.');
          }
        }
      } else if (filled === 2 && end === null) {
        const neededEnd = Math.max(35, 2 * (minNeeded - iaVal - midVal));
        if (neededEnd <= endMax) {
          messages.push(`Need End >= ${neededEnd.toFixed(1)} / ${endMax} (min 35 pass rule applied).`);
        } else {
          achievable = false;
          messages.push(`Impossible: would need End = ${neededEnd.toFixed(1)} (max ${endMax}).`);
        }
      } else if (filled === 2 && mid === null) {
        const neededMid = minNeeded - iaVal - endVal / 2;
        if (endVal < 35) {
          achievable = false;
          messages.push('End < 35 triggers automatic Fail rule.');
        } else if (neededMid <= midMax) {
          messages.push(`Need Mid >= ${Math.max(0, neededMid).toFixed(1)} / ${midMax}.`);
        } else {
          achievable = false;
          messages.push(`Impossible: would need Mid = ${neededMid.toFixed(1)} (max ${midMax}).`);
        }
      } else if (filled === 2 && ia === null) {
        const neededIA = minNeeded - midVal - endVal / 2;
        if (endVal < 35) {
          achievable = false;
          messages.push('End < 35 triggers automatic Fail rule.');
        } else if (neededIA <= iaMax) {
          messages.push(`Need IA >= ${Math.max(0, neededIA).toFixed(1)} / ${iaMax}.`);
        } else {
          achievable = false;
          messages.push(`Impossible: would need IA = ${neededIA.toFixed(1)} (max ${iaMax}).`);
        }
      } else {
        messages.push(`Formula: IA + Mid + End/2 >= ${minNeeded.toFixed(1)} (with End >= 35).`);
      }
    }

    return { achievable, messages };
  }, [selectedSubj, predIA, predMid, predEnd, targetGrade]);

  // --- SGPA Redistribution Planner State ---
  const [targetSGPAInput, setTargetSGPAInput] = useState<string>('8.5');
  const [planState, setPlanState] = useState<
    Record<string, { targetEnd: number; locked: boolean; manual: boolean }>
  >({});
  const [planAnalyzed, setPlanAnalyzed] = useState(false);
  const [planSuccess, setPlanSuccess] = useState(true);
  const [predictedSGPA, setPredictedSGPA] = useState<number>(0);

  useEffect(() => {
    setPlanAnalyzed(false);
    setPlanState({});
  }, [activeSemester, subjects.length]);

  const runDistribution = (
    nextState: Record<string, { targetEnd: number; locked: boolean; manual: boolean }>,
    targetVal: number
  ) => {
    const res = redistributeSGPATarget(subjects, targetVal, nextState);
    const merged: Record<string, { targetEnd: number; locked: boolean; manual: boolean }> = {};
    for (const s of subjects) {
      const isFinal = isSubjectFinalized(s);
      const prev = nextState[s.id];
      merged[s.id] = {
        targetEnd: res.allocations[s.id] ?? 0,
        locked: isFinal ? true : prev?.locked ?? false,
        manual: isFinal ? true : prev?.manual ?? false,
      };
    }
    setPlanState(merged);
    setPlanSuccess(res.success);
    setPredictedSGPA(res.predictedSGPA);
    setPlanAnalyzed(true);
  };

  const handleAnalyzeSGPA = () => {
    const targetVal = parseFloat(targetSGPAInput);
    if (isNaN(targetVal) || targetVal < 0 || targetVal > 10) return;

    const initialState: Record<string, { targetEnd: number; locked: boolean; manual: boolean }> =
      {};
    for (const s of subjects) {
      const isFinal = isSubjectFinalized(s);
      initialState[s.id] = {
        targetEnd: isFinal ? parseFloat(String(s.end || '0')) || 0 : 0,
        locked: isFinal,
        manual: isFinal,
      };
    }
    runDistribution(initialState, targetVal);
  };

  const handleToggleLock = (subjId: string) => {
    const s = subjects.find((x) => x.id === subjId);
    if (!s || isSubjectFinalized(s)) return;
    const targetVal = parseFloat(targetSGPAInput) || 8.5;
    const cur = planState[subjId] || { targetEnd: 0, locked: false, manual: false };
    const nextLocked = !cur.locked;
    const nextState = {
      ...planState,
      [subjId]: {
        ...cur,
        locked: nextLocked,
        manual: nextLocked ? cur.manual : false,
      },
    };
    runDistribution(nextState, targetVal);
  };

  const handleManualEndChange = (subjId: string, valStr: string) => {
    const s = subjects.find((x) => x.id === subjId);
    if (!s || isSubjectFinalized(s)) return;
    const val = Math.max(0, Math.min(parseFloat(valStr) || 0, s.end_max || 100));
    const targetVal = parseFloat(targetSGPAInput) || 8.5;
    const cur = planState[subjId] || { targetEnd: 0, locked: false, manual: false };
    const nextState = {
      ...planState,
      [subjId]: {
        ...cur,
        targetEnd: val,
        manual: true,
      },
    };
    runDistribution(nextState, targetVal);
  };

  // --- Gemini AI Chatbot State ---
  const [chatInput, setChatInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatHistory());
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const { cgpa } = calculateCGPA(data.semesters);

  useEffect(() => {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-MAX_CHAT_HISTORY)));
  }, [messages]);

  useEffect(() => {
    if (activeTab === 'ai') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, aiLoading, activeTab]);

  const handleSendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? chatInput).trim();
    if (!text || aiLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg].slice(-MAX_CHAT_HISTORY);
    setMessages(nextHistory);
    if (!textOverride) setChatInput('');
    setAiLoading(true);

    try {
      const targetVal = parseFloat(targetSGPAInput);
      const reply = await sendAdvisorChat({
        userData: data,
        activeSemester,
        targetSGPA: !isNaN(targetVal) ? targetVal : undefined,
        history: nextHistory,
        userMessage: text,
      });

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isFallback: reply.isFallback,
      };
      setMessages((prev) => [...prev, botMsg].slice(-MAX_CHAT_HISTORY));
    } finally {
      setAiLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    localStorage.removeItem(CHAT_STORAGE_KEY);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Planning & AI Advisor</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Semester {activeSemester} • Predict grades, solve target SGPAs, and consult Gemini AI
          </p>
        </div>

        {/* Tabs */}
        <div className="glass-panel p-1 inline-flex gap-1 self-start">
          {[
            { id: 'sgpa', label: 'SGPA Planner', icon: Target },
            { id: 'subject', label: 'Subject Predictor', icon: Calculator },
            { id: 'ai', label: 'AI Advisor', icon: Sparkles },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as 'sgpa' | 'subject' | 'ai')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all',
                activeTab === id
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: SGPA Target Planner */}
      {activeTab === 'sgpa' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 glass-card p-5 space-y-4">
            <h2 className="font-bold text-base">Target SGPA</h2>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={targetSGPAInput}
                onChange={(e) => setTargetSGPAInput(e.target.value)}
                placeholder="e.g. 8.5"
                className="flex-1 glass-input font-bold"
              />
              <button
                onClick={handleAnalyzeSGPA}
                disabled={subjects.length === 0}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white text-sm font-semibold disabled:opacity-50 transition-all"
              >
                Analyze
              </button>
            </div>

            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Loaded Subjects ({subjects.length})
              </div>
              {subjects.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No subjects in Semester {activeSemester}. Add subjects in Semester SGPA.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                  {subjects.map((s) => {
                    const isFinal = isSubjectFinalized(s);
                    const calc = computeSubjectGrade(s);
                    return (
                      <div
                        key={s.id}
                        className="glass-panel px-3 py-2 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-semibold">{s.name}</span>
                          <span className="ml-1.5 text-slate-400">
                            [{s.is_practical ? 'P' : 'T'}] {s.credits} cr
                          </span>
                        </div>
                        <span
                          className={cn(
                            'font-bold px-1.5 py-0.5 rounded',
                            isFinal
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-slate-500/15 text-slate-400'
                          )}
                        >
                          {isFinal ? `Final: ${calc.grade}` : 'Open'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 glass-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base">Required End-Sem Distribution</h2>
              {planAnalyzed && (
                <div
                  className={cn(
                    'inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full',
                    planSuccess
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  )}
                >
                  {planSuccess ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  Predicted SGPA: {predictedSGPA.toFixed(2)}
                </div>
              )}
            </div>

            {!planAnalyzed ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Enter your target SGPA and click <strong className="text-slate-200">Analyze</strong>{' '}
                to distribute required End-Sem marks across unfinished subjects.
              </div>
            ) : (
              <div className="space-y-2.5">
                {subjects.map((s) => {
                  const isFinal = isSubjectFinalized(s);
                  const st = planState[s.id] || { targetEnd: 0, locked: isFinal, manual: isFinal };
                  const gp = gradePointForEnd(
                    parseFloat(String(s.ia || '0')) || 0,
                    parseFloat(String(s.mid || '0')) || 0,
                    st.targetEnd,
                    s.is_practical,
                    s.total_marks || 100
                  );
                  const gradeObj = GRADE_SCALE.find((g) => g.points === gp);

                  return (
                    <div
                      key={s.id}
                      className="glass-panel p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-[160px]">
                        <div className="font-semibold text-sm flex items-center gap-2">
                          {s.name}
                          {isFinal && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-500/20 text-slate-400">
                              Finalized
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">
                          {s.credits} Credits • Projected Grade:{' '}
                          <span className="font-bold text-cyan-400">{gradeObj?.grade || 'F'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">Target End:</span>
                          <input
                            type="number"
                            disabled={isFinal}
                            min="0"
                            max={s.end_max}
                            value={Math.round(st.targetEnd * 10) / 10}
                            onChange={(e) => handleManualEndChange(s.id, e.target.value)}
                            className="w-20 glass-input text-center font-bold py-1 disabled:opacity-50"
                          />
                          <span className="text-xs text-slate-400">/ {s.end_max}</span>
                        </div>

                        <button
                          onClick={() => handleToggleLock(s.id)}
                          disabled={isFinal}
                          title={isFinal ? 'Finalized subjects are locked' : 'Toggle lock'}
                          className={cn(
                            'p-2 rounded-lg border transition-colors disabled:opacity-40',
                            st.locked
                              ? 'bg-purple-500/20 border-purple-500/40 text-purple-400'
                              : 'border-slate-700 text-slate-400 hover:text-slate-200'
                          )}
                        >
                          {st.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Subject Predictor */}
      {activeTab === 'subject' && (
        <div className="glass-card p-6 max-w-2xl space-y-5">
          <h2 className="font-bold text-base">Subject Grade Predictor</h2>
          {subjects.length === 0 ? (
            <p className="text-sm text-slate-400">
              No subjects in Semester {activeSemester}.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Subject
                  </label>
                  <select
                    value={selectedSubjId}
                    onChange={(e) => handleSelectSubject(e.target.value)}
                    className="w-full glass-input"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.is_practical ? 'Practical' : 'Theory'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Target Grade
                  </label>
                  <select
                    value={targetGrade}
                    onChange={(e) => setTargetGrade(e.target.value)}
                    className="w-full glass-input font-bold"
                  >
                    {GRADE_NAMES.map((g) => (
                      <option key={g} value={g}>
                        Grade {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    IA (/{selectedSubj?.ia_max})
                  </label>
                  <input
                    type="number"
                    value={predIA}
                    onChange={(e) => setPredIA(e.target.value)}
                    placeholder="Optional"
                    className="w-full glass-input"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Mid (/{selectedSubj?.mid_max})
                  </label>
                  <input
                    type="number"
                    disabled={selectedSubj?.is_practical}
                    value={selectedSubj?.is_practical ? '' : predMid}
                    onChange={(e) => setPredMid(e.target.value)}
                    placeholder={selectedSubj?.is_practical ? 'N/A' : 'Optional'}
                    className="w-full glass-input disabled:opacity-40"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    End (/{selectedSubj?.end_max})
                  </label>
                  <input
                    type="number"
                    value={predEnd}
                    onChange={(e) => setPredEnd(e.target.value)}
                    placeholder="Optional"
                    className="w-full glass-input"
                  />
                </div>
              </div>

              {subjectPrediction && (
                <div
                  className={cn(
                    'p-4 rounded-xl border space-y-1.5 text-sm',
                    subjectPrediction.achievable
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  )}
                >
                  {subjectPrediction.messages.map((m, idx) => (
                    <div key={idx} className="font-medium">
                      {m}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab 3: Gemini AI Chatbot */}
      {activeTab === 'ai' && (
        <div className="glass-card flex flex-col h-[620px] max-h-[75vh] overflow-hidden">
          {/* Chat Header */}
          <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-sm">Gemini Academic Advisor</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Context: Sem {activeSemester} ({subjects.length} subjects) • CGPA{' '}
                  {cgpa !== null ? cgpa.toFixed(2) : '--'}
                </p>
              </div>
            </div>

            {messages.length > 0 && (
              <button
                onClick={handleClearChat}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                title="Clear local chat history"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-8">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <Bot className="w-6 h-6" />
                </div>
                <div className="space-y-1 max-w-md">
                  <h3 className="font-semibold text-sm">Ask anything about your grades</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    I have your Semester {activeSemester} marks, credit weights, and CGPA loaded.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      onClick={() => handleSendMessage(q)}
                      className="glass-panel px-3 py-1.5 text-xs font-medium hover:border-cyan-500/50 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'flex items-start gap-2.5',
                    m.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {m.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={cn(
                      'max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
                      m.role === 'user'
                        ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-br-sm'
                        : 'glass-panel rounded-bl-sm'
                    )}
                  >
                    <div>{m.content}</div>
                    <div
                      className={cn(
                        'text-[10px] mt-1 flex items-center gap-2',
                        m.role === 'user' ? 'text-white/70 justify-end' : 'text-slate-400'
                      )}
                    >
                      <span>{m.timestamp}</span>
                      {m.isFallback && <span className="text-amber-400">• Offline fallback</span>}
                    </div>
                  </div>

                  {m.role === 'user' && (
                    <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))
            )}

            {aiLoading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="glass-panel px-4 py-2.5 rounded-2xl rounded-bl-sm inline-flex items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                  Thinking...
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3.5 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center gap-2.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about your CGPA, target SGPA, or study strategy..."
              className="flex-1 glass-input"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || aiLoading}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white text-sm font-semibold shadow-md shadow-purple-500/20 disabled:opacity-50 transition-all"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
