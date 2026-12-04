import { useNavigate } from 'react-router-dom';
import { TrendingUp, BookOpen, Award, Target, ChevronRight } from 'lucide-react';
import { AppStateData } from '../types';
import { calculateCGPA, calculateSGPA } from '../utils/gradeCalc';
import { cn } from '../utils/cn';

interface DashboardPageProps {
  data: AppStateData;
  activeSemester: string;
  onSelectSemester: (sem: string) => void;
}

export function DashboardPage({ data, activeSemester, onSelectSemester }: DashboardPageProps) {
  const navigate = useNavigate();
  const { cgpa, totalCredits, countedSemesters } = calculateCGPA(data.semesters);
  const activeSem = data.semesters[activeSemester];
  const activeSGPA = calculateSGPA(activeSem?.subjects || []);
  const targetCGPA = data.settings?.target_cgpa ?? 9.0;

  const handleOpenSemester = (semKey: string) => {
    onSelectSemester(semKey);
    navigate('/sgpa');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Academic performance overview across all semesters
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Current CGPA</span>
            <TrendingUp className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-extrabold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            {cgpa !== null ? cgpa.toFixed(2) : '--'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {totalCredits} total credits
          </p>
        </div>

        <div className="glass-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Semesters</span>
            <BookOpen className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold text-cyan-500 dark:text-cyan-400">
            {countedSemesters}
            <span className="text-base font-medium text-slate-400"> / 8</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">With recorded SGPA</p>
        </div>

        <div className="glass-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Sem {activeSemester} SGPA
            </span>
            <Award className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-500 dark:text-emerald-400">
            {activeSGPA.sgpa !== null
              ? activeSGPA.sgpa.toFixed(2)
              : activeSem?.sgpa != null
              ? Number(activeSem.sgpa).toFixed(2)
              : '--'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeSem?.subjects?.length || 0} subjects
          </p>
        </div>

        <div className="glass-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Target CGPA</span>
            <Target className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-extrabold text-amber-500 dark:text-amber-400">
            {targetCGPA.toFixed(2)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {cgpa !== null
              ? cgpa >= targetCGPA
                ? 'On target'
                : `${(targetCGPA - cgpa).toFixed(2)} gap`
              : 'Set in Settings'}
          </p>
        </div>
      </div>

      {/* Semesters Overview */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base">Semesters Overview</h2>
          <button
            onClick={() => navigate('/cgpa')}
            className="text-xs font-semibold text-cyan-500 hover:text-cyan-400 transition-colors"
          >
            Edit all SGPAs →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }, (_, i) => String(i + 1)).map((semKey) => {
            const sem = data.semesters[semKey];
            const subjectsCount = sem?.subjects?.length || 0;
            const sgpaVal = sem?.sgpa;
            const isActive = semKey === activeSemester;

            return (
              <button
                key={semKey}
                onClick={() => handleOpenSemester(semKey)}
                className={cn(
                  'glass-panel p-4 text-left flex items-center justify-between hover:border-cyan-500/50 transition-all group',
                  isActive && 'ring-2 ring-purple-500/60 border-purple-500/40'
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">Sem {semKey}</span>
                    {isActive && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-lg font-bold text-emerald-500 dark:text-emerald-400">
                    {sgpaVal !== undefined && sgpaVal !== null ? Number(sgpaVal).toFixed(2) : '--'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {subjectsCount} {subjectsCount === 1 ? 'subject' : 'subjects'}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
