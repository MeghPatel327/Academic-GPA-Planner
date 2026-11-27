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
        console.error('Error fetching user data:', error);
        setError(error.message);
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