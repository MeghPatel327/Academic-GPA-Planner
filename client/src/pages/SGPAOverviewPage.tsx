import { useState } from 'react';
import { Edit3, AlertCircle } from 'lucide-react';
import { AppStateData, Subject } from '../types';
import { calculateSGPA, computeSubjectGrade } from '../utils/gradeCalc';
import { SubjectEditor } from './SubjectEditor';
import { cn } from '../utils/cn';

interface SGPAOverviewPageProps {
  data: AppStateData;
  activeSemester: string;
  onUpdateSubjects: (semKey: string, subjects: Subject[]) => void;
  onUpdateMarks: (
    semKey: string,
    subjectId: string,
    marks: { ia?: string; mid?: string; end?: string }
  ) => void;
}

export function SGPAOverviewPage({
  data,
  activeSemester,
  onUpdateSubjects,
  onUpdateMarks,
}: SGPAOverviewPageProps) {
  const [editorOpen, setEditorOpen] = useState(false);

  const sem = data.semesters[activeSemester];
  const subjects = sem?.subjects || [];
  const { sgpa, totalCredits } = calculateSGPA(subjects);

  const getGradeBadgeClass = (grade: string) => {
    if (['O', 'A+', 'A', 'B+'].includes(grade)) {
      return 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border-emerald-500/30';
    }
    if (['B', 'C', 'P'].includes(grade)) {
      return 'bg-amber-500/15 text-amber-500 dark:text-amber-400 border-amber-500/30';
    }
    return 'bg-rose-500/15 text-rose-500 dark:text-rose-400 border-rose-500/30';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Semester {activeSemester} SGPA
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Theory: IA + Mid + End/2 (End ≥ 35 required) • Practical: IA + End
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="glass-card px-5 py-2.5 flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              SGPA
            </span>
            <span className="text-2xl font-extrabold text-emerald-500 dark:text-emerald-400">
              {sgpa !== null ? sgpa.toFixed(2) : '--'}
            </span>
            <span className="text-xs text-slate-400">({totalCredits} cr)</span>
          </div>

          <button
            onClick={() => setEditorOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white text-sm font-semibold shadow-md shadow-purple-500/20 transition-all"
          >
            <Edit3 className="w-4 h-4" />
            Edit Subjects
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        {subjects.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No subjects configured for Semester {activeSemester}.
            </p>
            <button
              onClick={() => setEditorOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors"
            >
              <Edit3 className="w-4 h-4" />
              Add Subjects
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100/80 dark:bg-slate-800/60 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-semibold">Subject</th>
                  <th className="px-3 py-3 font-semibold text-center">Type</th>
                  <th className="px-3 py-3 font-semibold text-center">Cr</th>
                  <th className="px-3 py-3 font-semibold text-center">IA</th>
                  <th className="px-3 py-3 font-semibold text-center">Mid</th>
                  <th className="px-3 py-3 font-semibold text-center">End</th>
                  <th className="px-3 py-3 font-semibold text-center">Total</th>
                  <th className="px-4 py-3 font-semibold text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {subjects.map((subj) => {
                  const calc = computeSubjectGrade(subj);
                  const endNum = parseFloat(String(subj.end || ''));
                  const failedByEndRule =
                    !subj.is_practical && subj.end !== '' && !isNaN(endNum) && endNum < 35;

                  return (
                    <tr
                      key={subj.id}
                      className="hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold">
                        <div>{subj.name}</div>
                        {failedByEndRule && (
                          <div className="inline-flex items-center gap-1 text-[11px] text-rose-400 font-normal mt-0.5">
                            <AlertCircle className="w-3 h-3" />
                            End &lt; 35 fail rule
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={cn(
                            'text-[11px] font-semibold px-2 py-0.5 rounded-full',
                            subj.is_practical
                              ? 'bg-cyan-500/15 text-cyan-500 dark:text-cyan-400'
                              : 'bg-purple-500/15 text-purple-500 dark:text-purple-400'
                          )}
                        >
                          {subj.is_practical ? 'Prac' : 'Theory'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-amber-500 dark:text-amber-400">
                        {subj.credits}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max={subj.ia_max}
                          placeholder={`/${subj.ia_max}`}
                          value={subj.ia}
                          onChange={(e) =>
                            onUpdateMarks(activeSemester, subj.id, { ia: e.target.value })
                          }
                          className="w-16 glass-input text-center px-2 py-1"
                        />
                      </td>
                      <td className="px-3 py-3 text-center">
                        {subj.is_practical ? (
                          <span className="text-slate-400">--</span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            max={subj.mid_max}
                            placeholder={`/${subj.mid_max}`}
                            value={subj.mid}
                            onChange={(e) =>
                              onUpdateMarks(activeSemester, subj.id, { mid: e.target.value })
                            }
                            className="w-16 glass-input text-center px-2 py-1"
                          />
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max={subj.end_max}
                          placeholder={`/${subj.end_max}`}
                          value={subj.end}
                          onChange={(e) =>
                            onUpdateMarks(activeSemester, subj.id, { end: e.target.value })
                          }
                          className="w-16 glass-input text-center px-2 py-1"
                        />
                      </td>
                      <td className="px-3 py-3 text-center font-bold">
                        {calc.total.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={cn(
                            'inline-block min-w-[2.25rem] px-2 py-0.5 rounded-md border text-xs font-bold',
                            getGradeBadgeClass(calc.grade)
                          )}
                        >
                          {calc.grade}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editorOpen && (
        <SubjectEditor
          semester={activeSemester}
          subjects={subjects}
          onSave={(updated) => onUpdateSubjects(activeSemester, updated)}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  );
}
