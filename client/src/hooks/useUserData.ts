/**
 * Custom hook for user data management
 * Handles Firestore data fetching and caching
 */

import { useEffect, useState } from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { UserData, Semester } from '../types';

export function useUserData(userId: string | null | undefined) {
  const [userData, setUserData] = useState<UserData>({
    profile: {
      email: '',
      displayName: '',
    },
    settings: {
      appearanceMode: 'dark',
      uiScale: 1.0,
    },
    semesters: {},
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setUserData({
        profile: { email: '', displayName: '' },
        settings: { appearanceMode: 'dark', uiScale: 1.0 },
        semesters: {},
      });
      setLoading(false);
      return;
    }

    if (userId === 'guest-user') {
      const savedGuest = localStorage.getItem('guest_user_data');
      if (savedGuest) {
        try {
          setUserData(JSON.parse(savedGuest));
          setLoading(false);
          return;
        } catch (e) {}
      }
      const initialGuestData: UserData = {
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
            ]
          },
          '2': {
            id: '2',
            sgpa: 8.85,
            subjects: [
              { id: '5', name: 'Computer Networks', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '17', mid: '25', end: '44', grade: 'A+', grade_point: 9, finalized: true },
              { id: '6', name: 'Software Engineering', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '16', mid: '24', end: '41', grade: 'A+', grade_point: 9, finalized: true },
            ]
          }
        }
      };
      setUserData(initialGuestData);
      localStorage.setItem('guest_user_data', JSON.stringify(initialGuestData));
      setLoading(false);
      return;
    }

    const userDocRef = doc(db, 'users', userId);

    const unsubscribe = onSnapshot(
      userDocRef,
      (doc: any) => {
        if (doc.exists()) {
          const data = doc.data() as Omit<UserData, 'uid'>;
          setUserData({
            uid: userId,
            ...data,
            settings: {
              appearanceMode: data.settings?.appearanceMode || 'dark',
              uiScale: data.settings?.uiScale || 1.0,
            },
          });
        } else {
          // User doesn't exist yet - create default
          setUserData({
            uid: userId,
            profile: {
              email: '',
              displayName: '',
            },
            settings: {
              appearanceMode: 'dark',
              uiScale: 1.0,
            },
            semesters: {},
          });
        }
        setLoading(false);
      },
      (error: any) => {
        console.error('Error fetching user data from Firestore:', error);
        setError(error.message);
        const cached = localStorage.getItem(`user_data_${userId}`);
        if (cached) {
          try {
            setUserData(JSON.parse(cached));
          } catch (e) {}
        }
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  return { userData, loading, error };
}

/**
 * Hook to get semester data
 */
export function useSemester(semesterId: string) {
  const { userData } = useUserData(null);
  
  const semester = userData.semesters[semesterId] || null;
  
  return {
    semester,
    subjects: semester?.subjects || [],
    sgpa: semester?.sgpa || 0,
  };
}

/**
 * Hook to get current semester
 */
export function useCurrentSemester(currentSemesterId: string) {
  return useSemester(currentSemesterId);
}