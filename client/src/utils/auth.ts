import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { UserProfile } from '../types';

const SESSION_KEY = 'academic_planner_session';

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

export async function loginWithUsername(usernameInput: string, passwordInput: string): Promise<UserProfile> {
  const username = usernameInput.trim().toLowerCase();
  if (!username) throw new Error('Username cannot be empty');
  if (!passwordInput) throw new Error('Password cannot be empty');

  const passwordHash = await hashPassword(passwordInput);

  // Firestore user doc
  try {
    const userRef = doc(db, 'users', username);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data();
      if (data.passwordHash !== passwordHash) {
        throw new Error('Incorrect password');
      }
      const profile: UserProfile = {
        uid: username,
        username,
        displayName: data.displayName || username,
        isGuest: false,
        createdAt: data.createdAt,
      };
      setSession(profile);
      return profile;
    } else {
      // Create new user automatically or register
      const newProfile: UserProfile = {
        uid: username,
        username,
        displayName: username,
        isGuest: false,
        createdAt: new Date().toISOString(),
      };
      await setDoc(userRef, {
        username,
        displayName: username,
        passwordHash,
        createdAt: newProfile.createdAt,
      });
      setSession(newProfile);
      return newProfile;
    }
  } catch (err: unknown) {
    // If Firestore is offline or permission error, provide smooth local fallback
    console.warn('Firestore auth failed, falling back to local storage', err);
    const localUsersKey = 'academic_local_users';
    const localUsers = JSON.parse(localStorage.getItem(localUsersKey) || '{}');
    if (localUsers[username]) {
      if (localUsers[username].passwordHash !== passwordHash) {
        throw new Error('Incorrect password');
      }
    } else {
      localUsers[username] = {
        passwordHash,
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(localUsersKey, JSON.stringify(localUsers));
    }

    const profile: UserProfile = {
      uid: username,
      username,
      displayName: username,
      isGuest: false,
    };
    setSession(profile);
    return profile;
  }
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
