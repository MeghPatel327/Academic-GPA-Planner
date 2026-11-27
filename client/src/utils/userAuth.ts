import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { UserData, Semester, Grade } from '../types';

export interface AuthSession {
  username: string;
  displayName: string;
}

/**
 * Check if actual Firebase credentials were provided
 */
export function isRealFirebaseConfigured(): boolean {
  const apiKey =
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_API_KEY ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projId =
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  return Boolean(apiKey && apiKey !== 'demo-api-key' && projId && projId !== 'demo-project');
}

/**
 * Promise with timeout wrapper to prevent hanging on Firestore network
 */
export function withTimeout<T>(promise: Promise<T>, timeoutMs: number = 2000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Firestore timeout')), timeoutMs);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * SHA-256 password hashing using standard Web Crypto API
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    const msgBuffer = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    // Basic fallback if crypto.subtle is restricted in non-secure context
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      hash = (hash << 5) - hash + password.charCodeAt(i);
      hash |= 0;
    }
    return String(hash);
  }
}

export const DEFAULT_SEMESTERS: Record<string, Semester> = {
  '1': {
    id: '1',
    sgpa: 9.15,
    subjects: [
      { id: '1', name: 'Data Structures & Algorithms', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '18', mid: '26', end: '45', grade: 'O' as Grade, grade_point: 10, finalized: true },
      { id: '2', name: 'Database Management Systems', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '16', mid: '24', end: '42', grade: 'A+' as Grade, grade_point: 9, finalized: true },
      { id: '3', name: 'Operating Systems', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '15', mid: '23', end: '40', grade: 'A+' as Grade, grade_point: 9, finalized: true },
      { id: '4', name: 'DSA Lab', credits: 2, is_practical: true, total_marks: 50, ia_max: 15, mid_max: 0, end_max: 35, ia: '14', mid: '0', end: '32', grade: 'O' as Grade, grade_point: 10, finalized: true },
    ],
  },
  '2': {
    id: '2',
    sgpa: 8.85,
    subjects: [
      { id: '5', name: 'Computer Networks', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '17', mid: '25', end: '44', grade: 'A+' as Grade, grade_point: 9, finalized: true },
      { id: '6', name: 'Software Engineering', credits: 4, is_practical: false, total_marks: 100, ia_max: 20, mid_max: 30, end_max: 50, ia: '16', mid: '24', end: '41', grade: 'A+' as Grade, grade_point: 9, finalized: true },
      { id: '7', name: 'Networks Lab', credits: 2, is_practical: true, total_marks: 50, ia_max: 15, mid_max: 0, end_max: 35, ia: '13', mid: '0', end: '30', grade: 'A+' as Grade, grade_point: 9, finalized: true },
    ],
  },
};

/**
 * Sign up a new user with username and password
 */
export async function signUpWithUsername(
  username: string,
  pass: string
): Promise<{ success: boolean; user?: AuthSession; error?: string }> {
  const cleanUsername = username.trim().toLowerCase();
  if (cleanUsername.length < 3) {
    return { success: false, error: 'Username must be at least 3 characters.' };
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
    return { success: false, error: 'Username can only contain letters, numbers, and . _ -' };
  }
  if (pass.length < 4) {
    return { success: false, error: 'Password must be at least 4 characters.' };
  }

  const passwordHash = await hashPassword(pass);
  const now = new Date().toISOString();

  // Check local registry first
  const localAccountsStr = localStorage.getItem('app_accounts') || '{}';
  const localAccounts: Record<string, { passwordHash: string; displayName: string }> =
    JSON.parse(localAccountsStr);

  if (localAccounts[cleanUsername]) {
    return {
      success: false,
      error: 'Username is already taken. Please choose another or click Sign In.',
    };
  }

  const initialUserData: UserData & { passwordHash: string } = {
    uid: cleanUsername,
    passwordHash,
    profile: {
      uid: cleanUsername,
      email: `${cleanUsername}@student.edu`,
      displayName: username.trim(),
      createdAt: now,
    },
    settings: {
      appearanceMode: 'dark',
      uiScale: 1.0,
      lastOpenedSubject: '1',
    },
    semesters: DEFAULT_SEMESTERS,
  };

  // If real Firebase configured, attempt Firestore with strict timeout
  if (isRealFirebaseConfigured()) {
    try {
      const userDocRef = doc(db, 'users', cleanUsername);
      const existingSnap = await withTimeout(getDoc(userDocRef), 1500);
      if (existingSnap.exists()) {
        return { success: false, error: 'Username already taken in cloud. Please Sign In.' };
      }
      withTimeout(setDoc(userDocRef, initialUserData), 1500).catch(() => {});
    } catch (e) {
      console.warn('Firestore check skipped/timed out, saving locally:', e);
    }
  }

  // Save to local accounts & user store
  localAccounts[cleanUsername] = { passwordHash, displayName: username.trim() };
  localStorage.setItem('app_accounts', JSON.stringify(localAccounts));
  localStorage.setItem(`user_data_${cleanUsername}`, JSON.stringify(initialUserData));

  const session: AuthSession = { username: cleanUsername, displayName: username.trim() };
  localStorage.setItem('auth_session', JSON.stringify(session));

  return { success: true, user: session };
}

/**
 * Sign in existing user with username and password
 */
export async function signInWithUsername(
  username: string,
  pass: string
): Promise<{ success: boolean; user?: AuthSession; error?: string }> {
  const cleanUsername = username.trim().toLowerCase();
  if (!cleanUsername) {
    return { success: false, error: 'Please enter your username.' };
  }
  if (!pass) {
    return { success: false, error: 'Please enter your password.' };
  }

  const inputHash = await hashPassword(pass);

  // 1. Check local registry first (instant response)
  const localAccountsStr = localStorage.getItem('app_accounts') || '{}';
  const localAccounts: Record<string, { passwordHash: string; displayName: string }> =
    JSON.parse(localAccountsStr);

  if (localAccounts[cleanUsername]) {
    if (localAccounts[cleanUsername].passwordHash === inputHash) {
      const session: AuthSession = {
        username: cleanUsername,
        displayName: localAccounts[cleanUsername].displayName || username.trim(),
      };
      localStorage.setItem('auth_session', JSON.stringify(session));
      return { success: true, user: session };
    } else {
      return { success: false, error: 'Incorrect password. Please try again.' };
    }
  }

  // 2. If not found locally and real Firebase is configured, check Firestore
  if (isRealFirebaseConfigured()) {
    try {
      const userDocRef = doc(db, 'users', cleanUsername);
      const userSnap = await withTimeout(getDoc(userDocRef), 1800);

      if (userSnap.exists()) {
        const data = userSnap.data();
        if (data?.passwordHash === inputHash) {
          const session: AuthSession = {
            username: cleanUsername,
            displayName: data.profile?.displayName || username.trim(),
          };
          localStorage.setItem('auth_session', JSON.stringify(session));
          localStorage.setItem(`user_data_${cleanUsername}`, JSON.stringify(data));
          // Cache in local accounts
          localAccounts[cleanUsername] = {
            passwordHash: inputHash,
            displayName: session.displayName,
          };
          localStorage.setItem('app_accounts', JSON.stringify(localAccounts));
          return { success: true, user: session };
        } else {
          return { success: false, error: 'Incorrect password. Please try again.' };
        }
      }
    } catch (err) {
      console.warn('Firestore lookup error or timeout:', err);
    }
  }

  return {
    success: false,
    error: 'Account not found. Click "Create Account" above to register this username.',
  };
}

/**
 * Sign in as quick guest/demo
 */
export function signInAsGuest(): AuthSession {
  const session: AuthSession = { username: 'guest-user', displayName: 'Guest Student' };
  localStorage.setItem('auth_session', JSON.stringify(session));
  return session;
}

/**
 * Get active user session
 */
export function getActiveSession(): AuthSession | null {
  const saved = localStorage.getItem('auth_session');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {}
  }
  return null;
}

/**
 * Clear session
 */
export function clearAuthSession(): void {
  localStorage.removeItem('auth_session');
}
