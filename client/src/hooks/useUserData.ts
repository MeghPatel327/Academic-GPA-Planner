import { useState, useEffect, useRef, useCallback } from 'react';
import { ref, get, set } from 'firebase/database';
import { rtdb, isFirebaseConfigured, sanitizeFirebaseKey, withTimeout } from '../config/firebase';
import { AppStateData, UserProfile, Subject, SemesterData } from '../types';
import { calculateSGPA } from '../utils/gradeCalc';

const DEFAULT_SUBJECTS: Subject[] = [
  {
    id: 'sub-1',
    name: 'Mathematics I',
    credits: 4,
    total_marks: 100,
    is_practical: false,
    ia_max: 25,
    mid_max: 25,
    end_max: 100,
    ia: '22',
    mid: '20',
    end: '78',
  },
  {
    id: 'sub-2',
    name: 'Computer Programming',
    credits: 4,
    total_marks: 100,
    is_practical: false,
    ia_max: 25,
    mid_max: 25,
    end_max: 100,
    ia: '24',
    mid: '22',
    end: '85',
  },
  {
    id: 'sub-3',
    name: 'Programming Lab',
    credits: 2,
    total_marks: 100,
    is_practical: true,
    ia_max: 50,
    mid_max: 0,
    end_max: 50,
    ia: '45',
    mid: '',
    end: '42',
  },
  {
    id: 'sub-4',
    name: 'Engineering Physics',
    credits: 3,
    total_marks: 100,
    is_practical: false,
    ia_max: 25,
    mid_max: 25,
    end_max: 100,
    ia: '18',
    mid: '19',
    end: '65',
  },
];

const INITIAL_DATA: AppStateData = {
  semesters: {
    '1': { sgpa: 9.15, subjects: DEFAULT_SUBJECTS },
    '2': { sgpa: 8.8, subjects: [] },
    '3': { sgpa: null, subjects: [] },
    '4': { sgpa: null, subjects: [] },
    '5': { sgpa: null, subjects: [] },
    '6': { sgpa: null, subjects: [] },
    '7': { sgpa: null, subjects: [] },
    '8': { sgpa: null, subjects: [] },
  },
  settings: {
    appearance_mode: 'Dark',
    last_selected_semester: '1',
    target_cgpa: 9.0,
  },
};

/**
 * RTDB strips null values and empty arrays, so normalize loaded data cleanly.
 */
function normalizeAppData(raw: Partial<AppStateData> | null | undefined): AppStateData {
  const semesters: Record<string, SemesterData> = {};
  for (let i = 1; i <= 8; i++) {
    const key = String(i);
    const src = raw?.semesters?.[key];
    const subjectsList = Array.isArray(src?.subjects)
      ? src.subjects
      : src?.subjects
      ? (Object.values(src.subjects) as Subject[])
      : [];
    semesters[key] = {
      sgpa: src?.sgpa ?? null,
      subjects: subjectsList,
    };
  }

  return {
    semesters,
    settings: {
      ...INITIAL_DATA.settings,
      ...(raw?.settings || {}),
    },
  };
}

function getCachedUserData(uid: string): AppStateData | null {
  try {
    const cached = localStorage.getItem(`academic_data_${uid}`);
    return cached ? normalizeAppData(JSON.parse(cached)) : null;
  } catch {
    return null;
  }
}

export function useUserData(user: UserProfile | null) {
  const cachedInitial = user ? getCachedUserData(user.uid) : null;

  const [data, setData] = useState<AppStateData>(() => cachedInitial || INITIAL_DATA);
  const [loading, setLoading] = useState<boolean>(
    Boolean(user && !user.isGuest && isFirebaseConfigured && !cachedInitial)
  );
  const [saving, setSaving] = useState<boolean>(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync with Firebase RTDB on mount or user change
  useEffect(() => {
    if (!user || user.isGuest || !isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    const safeUid = sanitizeFirebaseKey(user.uid);

    async function loadRemoteData() {
      try {
        const userDataRef = ref(rtdb, `userdata/${safeUid}`);
        const snap = await withTimeout(get(userDataRef), 3500, 'Load user data');
        if (snap.exists() && isMounted) {
          const normalized = normalizeAppData(snap.val() as Partial<AppStateData>);
          setData(normalized);
          localStorage.setItem(`academic_data_${user!.uid}`, JSON.stringify(normalized));
        } else if (isMounted) {
          const seedData = getCachedUserData(user!.uid) || INITIAL_DATA;
          await withTimeout(set(userDataRef, seedData), 3500, 'Init user data');
        }
      } catch (err) {
        console.warn('RTDB load failed, using cached/initial data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadRemoteData();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Local immediate save + debounced Firebase RTDB sync
  const persistData = useCallback(
    (nextData: AppStateData) => {
      if (!user) return;
      localStorage.setItem(`academic_data_${user.uid}`, JSON.stringify(nextData));

      if (user.isGuest || !isFirebaseConfigured) return;

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      const safeUid = sanitizeFirebaseKey(user.uid);
      setSaving(true);
      debounceTimerRef.current = setTimeout(async () => {
        try {
          const userDataRef = ref(rtdb, `userdata/${safeUid}`);
          await withTimeout(set(userDataRef, nextData), 3500, 'Save user data');
        } catch (err) {
          console.warn('Auto-save to RTDB failed (saved locally):', err);
        } finally {
          setSaving(false);
        }
      }, 400);
    },
    [user]
  );

  const updateSemesterSGPA = useCallback(
    (semKey: string, sgpa: number | null) => {
      setData((prev) => {
        const updated = {
          ...prev,
          semesters: {
            ...prev.semesters,
            [semKey]: {
              ...prev.semesters[semKey],
              sgpa,
              subjects: prev.semesters[semKey]?.subjects || [],
            },
          },
        };
        persistData(updated);
        return updated;
      });
    },
    [persistData]
  );

  const updateSemesterSubjects = useCallback(
    (semKey: string, subjects: Subject[]) => {
      setData((prev) => {
        const calc = calculateSGPA(subjects);
        const updated = {
          ...prev,
          semesters: {
            ...prev.semesters,
            [semKey]: {
              ...prev.semesters[semKey],
              subjects,
              sgpa: calc.sgpa,
            },
          },
        };
        persistData(updated);
        return updated;
      });
    },
    [persistData]
  );

  const updateSubjectMarks = useCallback(
    (semKey: string, subjectId: string, marks: { ia?: string; mid?: string; end?: string }) => {
      setData((prev) => {
        const sem = prev.semesters[semKey];
        if (!sem) return prev;

        const subjects = sem.subjects.map((s) => {
          if (s.id !== subjectId) return s;
          return {
            ...s,
            ia: marks.ia !== undefined ? marks.ia : s.ia,
            mid: marks.mid !== undefined ? marks.mid : s.mid,
            end: marks.end !== undefined ? marks.end : s.end,
          };
        });

        const calc = calculateSGPA(subjects);
        const updated = {
          ...prev,
          semesters: {
            ...prev.semesters,
            [semKey]: {
              ...sem,
              subjects,
              sgpa: calc.sgpa,
            },
          },
        };
        persistData(updated);
        return updated;
      });
    },
    [persistData]
  );

  const updateSettings = useCallback(
    (partialSettings: Partial<AppStateData['settings']>) => {
      setData((prev) => {
        const updated = {
          ...prev,
          settings: {
            ...prev.settings,
            ...partialSettings,
          },
        };
        persistData(updated);
        return updated;
      });
    },
    [persistData]
  );

  const clearAllData = useCallback(() => {
    setData(INITIAL_DATA);
    persistData(INITIAL_DATA);
  }, [persistData]);

  return {
    data,
    loading,
    saving,
    updateSemesterSGPA,
    updateSemesterSubjects,
    updateSubjectMarks,
    updateSettings,
    clearAllData,
  };
}
