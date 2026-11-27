/**
 * Firebase Configuration
 * Client-side safe values with fallback defaults
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration with actual project defaults
const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_API_KEY ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyCnmI2M30zpJkZzlj7coGEWGqHXXoZeYyM',
  authDomain:
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'academic-gpa-planner.firebaseapp.com',
  projectId:
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    'academic-gpa-planner',
  databaseURL:
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    'https://academic-gpa-planner-default-rtdb.firebaseio.com',
  storageBucket:
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'academic-gpa-planner.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    '728758844530',
  appId:
    import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_APP_ID ||
    import.meta.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    '1:728758844530:web:641e7a4c799ec852e9d6eb',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);

// API endpoints
export const API_BASE_URL = import.meta.env.NEXT_PUBLIC_API_URL || '/api';
export const AI_API_BASE_URL = import.meta.env.NEXT_PUBLIC_AI_API_URL || '/api';

// Gemini configuration
export const GEMINI_BASE_URL =
  import.meta.env.NEXT_PUBLIC_GEMINI_BASE_URL ||
  'https://gemini-web2api-clone.vercel.app/v1';

export default app;
