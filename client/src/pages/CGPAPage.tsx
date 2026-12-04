import { AppStateData } from '../types';
import { calculateCGPA } from '../utils/gradeCalc';
import { cn } from '../utils/cn';

interface CGPAPageProps {
  data: AppStateData;
  activeSemester: string;
  onSelectSemester: (sem: string) => void;
  onUpdateSGPA: (semKey: string, sgpa: number | null) => void;
}

export function CGPAPage({
  data,
  activeSemester,
  onSelectSemester,
  onUpdateSGPA,
}: CGPAPageProps) {
  const { cgpa, totalCredits, countedSemesters } = calculateCGPA(data.semesters);

  const handleInput = (semKey: string, raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      onUpdateSGPA(semKey, null);
      return;
    }
    const val = parseFloat(trimmed);
    if (!isNaN(val) && val >= 0 && val <= 10) {
      onUpdateSGPA(semKey, val);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Overall CGPA</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Enter SGPA per semester (weighted by subject credits, defaults to 20 credits if no subjects)
          </p>
        </div>

        <div className="glass-card px-6 py-3 flex items-center gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cumulative CGPA
            </div>
            <div className="text-2xl font-extrabold text-emerald-500 dark:text-emerald-400">
              {cgpa !== null ? cgpa.toFixed(2) : '--'}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <div>{countedSemesters} semesters</div>
            <div>{totalCredits} credits</div>
          </div>
        </div>
      </div>

      <div className="glass-card p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 8 }, (_, i) => String(i + 1)).map((semKey) => {
            const sem = data.semesters[semKey];
            const subjects = sem?.subjects || [];
            const semCredits = subjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
            const sgpa = sem?.sgpa;
            const isActive = semKey === activeSemester;

            return (
              <div
                key={semKey}
                onClick={() => onSelectSemester(semKey)}
                className={cn(
                  'glass-panel p-4 flex items-center justify-between gap-4 cursor-pointer transition-all',
                  isActive && 'ring-2 ring-purple-500/60 border-purple-500/40'
                )}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">Semester {semKey}</span>
                    {isActive && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {subjects.length} subjects • {semCredits > 0 ? `${semCredits} credits` : 'Default 20 cr'}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    SGPA
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    placeholder="--"
                    value={sgpa !== undefined && sgpa !== null ? sgpa : ''}
                    onChange={(e) => handleInput(semKey, e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    className="w-24 glass-input text-center font-bold"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
