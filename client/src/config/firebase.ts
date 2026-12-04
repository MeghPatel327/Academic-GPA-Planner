import { initializeApp, getApps, getApp } from 'firebase/app';

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyCnmI2M30zpJkZzlj7coGEWGqHXXoZeYyM',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'academic-gpa-planner.firebaseapp.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    'academic-gpa-planner',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    'https://academic-gpa-planner-default-rtdb.firebaseio.com',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'academic-gpa-planner.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    '728758844530',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    '1:728758844530:web:641e7a4c799ec852e9d6eb',
};

export const DATABASE_URL = firebaseConfig.databaseURL.replace(/\/$/, '');

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    DATABASE_URL &&
    !firebaseConfig.apiKey.includes('your-')
);

export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export function sanitizeFirebaseKey(key: string): string {
  return key.trim().toLowerCase().replace(/[.#$[\]/]/g, '_');
}

export function withTimeout<T>(promise: Promise<T>, ms = 5000, label = 'Firebase operation'): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);
}

export async function rtdbGet<T>(path: string): Promise<T | null> {
  const cleanPath = path.replace(/^\/+/, '');
  const res = await withTimeout(
    fetch(`${DATABASE_URL}/${cleanPath}.json`, { cache: 'no-store' }),
    5000,
    `RTDB GET ${cleanPath}`
  );
  if (!res.ok) {
    throw new Error(`RTDB GET ${cleanPath} failed with status ${res.status}`);
  }
  return (await res.json()) as T | null;
}

export async function rtdbSet<T>(path: string, data: T): Promise<void> {
  const cleanPath = path.replace(/^\/+/, '');
  const res = await withTimeout(
    fetch(`${DATABASE_URL}/${cleanPath}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
    5000,
    `RTDB PUT ${cleanPath}`
  );
  if (!res.ok) {
    throw new Error(`RTDB PUT ${cleanPath} failed with status ${res.status}`);
  }
}
