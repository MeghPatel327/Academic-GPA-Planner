import { useEffect, useState, useCallback } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { UserData, Semester, Subject, UserSettings } from '../types';
import { calculateSGPA, computeFinalGrade, calculateSubjectGradePoint } from '../utils/gradeCalc';

const DEFAULT_GUEST_DATA: UserData = {
  uid: 'guest-user',
  profile: {
    email: 'guest@student.edu',
    displayName: 'Guest Student',
  },
  settings: {
    appearanceMode: 'dark',
    uiScale: 1.0,
    lastOpenedSubject: '1',
  },
  semesters: {
    '1': {
      id: '1',
      sgpa: 9.15,
      subjects: [
        { id: '1', name: 'Data Structures & Algorithms', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '18', mid: '26', end: '45', grade: 'O', grade_point: 10, finalized: true },
        { id: '2', name: 'Database Management Systems', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '16', mid: '24', end: '42', grade: 'A+', grade_point: 9, finalized: true },
        { id: '3', name: 'Operating Systems', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '15', mid: '23', end: '40', grade: 'A+', grade_point: 9, finalized: true },
        { id: '4', name: 'DSA Lab', credits: 2, is_practical: true, total_marks: 50, ia_max: 15, mid_max: 0, end_max: 35, ia: '14', mid: '0', end: '32', grade: 'O', grade_point: 10, finalized: true },
      ],
    },
    '2': {
      id: '2',
      sgpa: 8.85,
      subjects: [
        { id: '5', name: 'Computer Networks', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '17', mid: '25', end: '44', grade: 'A+', grade_point: 9, finalized: true },
        { id: '6', name: 'Software Engineering', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '16', mid: '24', end: '41', grade: 'A+', grade_point: 9, finalized: true },
        { id: '7', name: 'Networks Lab', credits: 2, is_practical: true, total_marks: 50, ia_max: 15, mid_max: 0, end_max: 35, ia: '13', mid: '0', end: '30', grade: 'A+', grade_point: 9, finalized: true },
      ],
    },
  },
};

export function useUserData(userId: string | null | undefined) {
  const [userData, setUserData] = useState<UserData>(DEFAULT_GUEST_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load data on userId change
  useEffect(() => {
    if (!userId) {
      setUserData({
        profile: { email: '', displayName: '' },
        settings: { appearanceMode: 'dark', uiScale: 1.0, lastOpenedSubject: '1' },
        semesters: {},
      });
      setLoading(false);
      return;
    }

    if (userId === 'guest-user') {
      const saved = localStorage.getItem('guest_user_data');
      if (saved) {
        try {
          setUserData(JSON.parse(saved));
          setLoading(false);
          return;
        } catch (e) {
          console.warn('Failed to parse guest data from localStorage', e);
        }
      }
      setUserData(DEFAULT_GUEST_DATA);
      localStorage.setItem('guest_user_data', JSON.stringify(DEFAULT_GUEST_DATA));
      setLoading(false);
      return;
    }

    // Check local storage first for instantaneous load
    const cached = localStorage.getItem(`user_data_${userId}`);
    if (cached) {
      try {
        setUserData(JSON.parse(cached));
        setLoading(false);
      } catch (e) {}
    } else {
      setLoading(false);
    }

    // Safety timeout: ensure loading never gets stuck
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 800);

    // Authenticated Firebase / Firestore Sync in background
    try {
      const userDocRef = doc(db, 'users', userId);
      const unsubscribe = onSnapshot(
        userDocRef,
        (docSnap: any) => {
          clearTimeout(safetyTimer);
          if (docSnap.exists()) {
            const data = docSnap.data() as UserData;
            setUserData({ ...data, uid: userId });
            localStorage.setItem(`user_data_${userId}`, JSON.stringify(data));
          } else {
            // First time - initialize with template
            const initData: UserData = {
              ...DEFAULT_GUEST_DATA,
              uid: userId,
              profile: { email: `${userId}@student.edu`, displayName: userId },
            };
            setUserData(initData);
            setDoc(userDocRef, initData).catch(() => {});
          }
          setLoading(false);
        },
        (err: any) => {
          clearTimeout(safetyTimer);
          console.warn('Firestore offline/permission fallback to local storage:', err);
          setLoading(false);
        }
      );
      return () => {
        clearTimeout(safetyTimer);
        unsubscribe();
      };
    } catch (e) {
      clearTimeout(safetyTimer);
      console.warn('Firebase init error, using local data:', e);
      setLoading(false);
    }
  }, [userId]);

  // Persist helper
  const persistUserData = useCallback((updated: UserData) => {
    setUserData(updated);
    if (!userId || userId === 'guest-user') {
      localStorage.setItem('guest_user_data', JSON.stringify(updated));
    } else {
      localStorage.setItem(`user_data_${userId}`, JSON.stringify(updated));
      try {
        const userDocRef = doc(db, 'users', userId);
        setDoc(userDocRef, updated, { merge: true }).catch(() => {});
      } catch (e) {}
    }
  }, [userId]);

  // Mutation: Update marks
  const updateSubjectMarks = useCallback((
    semId: string,
    subjectId: string,
    field: 'ia' | 'mid' | 'end',
    val: string
  ) => {
    setUserData((prev) => {
      const sem = prev.semesters[semId];
      if (!sem) return prev;

      const updatedSubjects = sem.subjects.map((subj, idx) => {
        const sId = subj.id || String(idx);
        if (sId !== subjectId) return subj;

        const updatedSubject: Subject = { ...subj, [field]: val };
        updatedSubject.grade = computeFinalGrade(updatedSubject);
        updatedSubject.grade_point = calculateSubjectGradePoint(updatedSubject);
        return updatedSubject;
      });

      const newSgpa = calculateSGPA(updatedSubjects);

      const nextData: UserData = {
        ...prev,
        semesters: {
          ...prev.semesters,
          [semId]: {
            ...sem,
            sgpa: Number(newSgpa.toFixed(2)),
            subjects: updatedSubjects,
          },
        },
      };

      persistUserData(nextData);
      return nextData;
    });
  }, [persistUserData]);

  // Mutation: Add subject
  const addSubject = useCallback((semId: string, newSubj: Omit<Subject, 'id'>) => {
    setUserData((prev) => {
      const sem = prev.semesters[semId] || { id: semId, sgpa: 0, subjects: [] };
      const id = String(Date.now());
      const fullSubject: Subject = {
        ...newSubj,
        id,
        grade: computeFinalGrade(newSubj as Subject),
        grade_point: calculateSubjectGradePoint(newSubj as Subject),
      };

      const subjects = [...sem.subjects, fullSubject];
      const sgpa = calculateSGPA(subjects);

      const nextData: UserData = {
        ...prev,
        semesters: {
          ...prev.semesters,
          [semId]: {
            ...sem,
            sgpa: Number(sgpa.toFixed(2)),
            subjects,
          },
        },
      };

      persistUserData(nextData);
      return nextData;
    });
  }, [persistUserData]);

  // Mutation: Delete subject
  const deleteSubject = useCallback((semId: string, subjectId: string) => {
    setUserData((prev) => {
      const sem = prev.semesters[semId];
      if (!sem) return prev;

      const subjects = sem.subjects.filter((s, idx) => (s.id || String(idx)) !== subjectId);
      const sgpa = calculateSGPA(subjects);

      const nextData: UserData = {
        ...prev,
        semesters: {
          ...prev.semesters,
          [semId]: {
            ...sem,
            sgpa: Number(sgpa.toFixed(2)),
            subjects,
          },
        },
      };

      persistUserData(nextData);
      return nextData;
    });
  }, [persistUserData]);

  // Mutation: Add semester
  const addSemester = useCallback((semId: string) => {
    setUserData((prev) => {
      if (prev.semesters[semId]) return prev;
      const nextData: UserData = {
        ...prev,
        settings: {
          ...prev.settings,
          lastOpenedSubject: semId,
        },
        semesters: {
          ...prev.semesters,
          [semId]: {
            id: semId,
            sgpa: 0,
            subjects: [],
          },
        },
      };
      persistUserData(nextData);
      return nextData;
    });
  }, [persistUserData]);

  // Mutation: Delete semester
  const deleteSemester = useCallback((semId: string) => {
    setUserData((prev) => {
      const remaining = { ...prev.semesters };
      delete remaining[semId];
      const remainingKeys = Object.keys(remaining);
      const nextActive = remainingKeys.length > 0 ? remainingKeys[0] : '1';

      const nextData: UserData = {
        ...prev,
        settings: {
          ...prev.settings,
          lastOpenedSubject: nextActive,
        },
        semesters: remaining,
      };
      persistUserData(nextData);
      return nextData;
    });
  }, [persistUserData]);

  // Mutation: Update semester SGPA directly (e.g. from CGPA tab)
  const updateSemesterSgpa = useCallback((semId: string, sgpa: number) => {
    setUserData((prev) => {
      const sem = prev.semesters[semId] || { id: semId, sgpa: 0, subjects: [] };
      const nextData: UserData = {
        ...prev,
        semesters: {
          ...prev.semesters,
          [semId]: {
            ...sem,
            sgpa: Number(sgpa.toFixed(2)),
          },
        },
      };
      persistUserData(nextData);
      return nextData;
    });
  }, [persistUserData]);

  // Mutation: Update Settings
  const updateSettings = useCallback((newSettings: Partial<UserSettings>) => {
    setUserData((prev) => {
      const nextData: UserData = {
        ...prev,
        settings: {
          ...prev.settings,
          ...newSettings,
        },
      };
      persistUserData(nextData);
      return nextData;
    });
  }, [persistUserData]);

  // Export JSON
  const exportData = useCallback((): string => {
    return JSON.stringify(userData, null, 2);
  }, [userData]);

  // Import JSON
  const importData = useCallback((jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr) as UserData;
      if (parsed.semesters) {
        persistUserData(parsed);
        return true;
      }
    } catch (e) {
      console.error('Failed to import user data JSON', e);
    }
    return false;
  }, [persistUserData]);

  // Reset to sample data
  const resetData = useCallback(() => {
    persistUserData(DEFAULT_GUEST_DATA);
  }, [persistUserData]);

  return {
    userData,
    loading,
    error,
    updateSubjectMarks,
    addSubject,
    deleteSubject,
    addSemester,
    deleteSemester,
    updateSemesterSgpa,
    updateSettings,
    exportData,
    importData,
    resetData,
  };
}
