import { ref, get, set } from 'firebase/database';
import { rtdb, isFirebaseConfigured, sanitizeFirebaseKey, withTimeout } from '../config/firebase';
import { UserProfile } from '../types';

const SESSION_KEY = 'academic_planner_session';
const LOCAL_USERS_KEY = 'academic_local_users';

async function hashPassword(password: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function getCurrentSession(): UserProfile | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setSession(profile: UserProfile): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

function getLocalUsers(): Record<string, { passwordHash: string; createdAt: string }> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveLocalUser(username: string, passwordHash: string, createdAt: string) {
  const users = getLocalUsers();
  users[username] = { passwordHash, createdAt };
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

export async function loginWithUsername(usernameInput: string, passwordInput: string): Promise<UserProfile> {
  const username = usernameInput.trim().toLowerCase();
  if (!username) throw new Error('Username cannot be empty');
  if (!passwordInput) throw new Error('Password cannot be empty');

  const safeKey = sanitizeFirebaseKey(username);
  const passwordHash = await hashPassword(passwordInput);
  const localUsers = getLocalUsers();

  if (isFirebaseConfigured) {
    try {
      const userRef = ref(rtdb, `users/${safeKey}`);
      const snap = await withTimeout(get(userRef), 3500, 'User lookup');

      if (snap.exists()) {
        const data = snap.val() as { passwordHash?: string; displayName?: string; createdAt?: string };
        if (data.passwordHash !== passwordHash) {
          throw new Error('Incorrect password');
        }
        const createdAt = data.createdAt || new Date().toISOString();
        saveLocalUser(username, passwordHash, createdAt);
        const profile: UserProfile = {
          uid: safeKey,
          username,
          displayName: data.displayName || username,
          isGuest: false,
          createdAt,
        };
        setSession(profile);
        return profile;
      } else {
        const createdAt = new Date().toISOString();
        await withTimeout(
          set(userRef, {
            username,
            displayName: username,
            passwordHash,
            createdAt,
          }),
          3500,
          'User registration'
        );
        saveLocalUser(username, passwordHash, createdAt);
        const newProfile: UserProfile = {
          uid: safeKey,
          username,
          displayName: username,
          isGuest: false,
          createdAt,
        };
        setSession(newProfile);
        return newProfile;
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'Incorrect password') {
        throw err;
      }
      console.warn('Firebase RTDB auth failed, falling back to local storage:', err);
    }
  }

  // Offline / local fallback
  if (localUsers[username]) {
    if (localUsers[username].passwordHash !== passwordHash) {
      throw new Error('Incorrect password');
    }
  } else {
    saveLocalUser(username, passwordHash, new Date().toISOString());
  }

  const profile: UserProfile = {
    uid: safeKey,
    username,
    displayName: username,
    isGuest: false,
    createdAt: localUsers[username]?.createdAt || new Date().toISOString(),
  };
  setSession(profile);
  return profile;
}

export function loginAsGuest(): UserProfile {
  const guestProfile: UserProfile = {
    uid: 'guest_' + Math.random().toString(36).substring(2, 9),
    username: 'Guest Student',
    displayName: 'Guest Student',
    isGuest: true,
    createdAt: new Date().toISOString(),
  };
  setSession(guestProfile);
  return guestProfile;
}
