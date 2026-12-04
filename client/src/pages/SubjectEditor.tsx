import { useState } from 'react';
import { X, Plus, Trash2, Save } from 'lucide-react';
import { Subject } from '../types';

interface SubjectEditorProps {
  semester: string;
  subjects: Subject[];
  onSave: (subjects: Subject[]) => void;
  onClose: () => void;
}

function createEmptySubject(): Subject {
  return {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    credits: 4,
    total_marks: 100,
    is_practical: false,
    ia_max: 25,
    mid_max: 25,
    end_max: 100,
    ia: '',
    mid: '',
    end: '',
  };
}

export function SubjectEditor({ semester, subjects, onSave, onClose }: SubjectEditorProps) {
  const [rows, setRows] = useState<Subject[]>(() =>
    subjects.length > 0 ? subjects.map((s) => ({ ...s })) : [createEmptySubject()]
  );

  const updateRow = (id: string, patch: Partial<Subject>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if (patch.is_practical !== undefined) {
          if (patch.is_practical) {
            next.ia_max = 50;
            next.mid_max = 0;
            next.end_max = 50;
            next.mid = '';
          } else {
            next.ia_max = 25;
            next.mid_max = 25;
            next.end_max = 100;
          }
        }
        return next;
      })
    );
  };

  const handleAdd = () => {
    setRows((prev) => [...prev, createEmptySubject()]);
  };

  const handleRemove = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSave = () => {
    const cleaned = rows.filter((r) => r.name.trim() !== '');
    onSave(cleaned);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-card w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Edit Subjects — Semester {semester}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure subject credits, type (Theory/Practical), and max marks.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {rows.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-400">
              No subjects. Click "Add Subject" below.
            </div>
          ) : (
            rows.map((row) => (
              <div
                key={row.id}
                className="glass-panel p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-3 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Data Structures"
                    value={row.name}
                    onChange={(e) => updateRow(row.id, { name: e.target.value })}
                    className="w-full glass-input"
                  />
                </div>

                <div className="sm:col-span-1 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Credits
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={row.credits}
                    onChange={(e) =>
                      updateRow(row.id, { credits: Math.max(0, parseInt(e.target.value || '0', 10)) })
                    }
                    className="w-full glass-input text-center"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center h-9">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={row.is_practical}
                      onChange={(e) => updateRow(row.id, { is_practical: e.target.checked })}
                      className="w-4 h-4 rounded accent-purple-600"
                    />
                    Practical
                  </label>
                </div>

                <div className="sm:col-span-1 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    IA Max
                  </label>
                  <input
                    type="number"
                    value={row.ia_max}
                    onChange={(e) => updateRow(row.id, { ia_max: Number(e.target.value) || 0 })}
                    className="w-full glass-input text-center"
                  />
                </div>

                <div className="sm:col-span-1 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Mid Max
                  </label>
                  <input
                    type="number"
                    disabled={row.is_practical}
                    value={row.is_practical ? '' : row.mid_max}
                    placeholder="--"
                    onChange={(e) => updateRow(row.id, { mid_max: Number(e.target.value) || 0 })}
                    className="w-full glass-input text-center disabled:opacity-40"
                  />
                </div>

                <div className="sm:col-span-1 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    End Max
                  </label>
                  <input
                    type="number"
                    value={row.end_max}
                    onChange={(e) => updateRow(row.id, { end_max: Number(e.target.value) || 0 })}
                    className="w-full glass-input text-center"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Total Max
                  </label>
                  <input
                    type="number"
                    value={row.total_marks}
                    onChange={(e) =>
                      updateRow(row.id, { total_marks: Number(e.target.value) || 100 })
                    }
                    className="w-full glass-input text-center"
                  />
                </div>

                <div className="sm:col-span-1 flex justify-end">
                  <button
                    onClick={() => handleRemove(row.id)}
                    className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/15 transition-colors"
                    title="Delete subject"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl glass-panel hover:bg-slate-200/70 dark:hover:bg-slate-800/80 text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4 text-cyan-400" />
            Add Subject
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white text-sm font-semibold shadow-md shadow-purple-500/20 transition-all"
            >
              <Save className="w-4 h-4" />
              Save & Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
