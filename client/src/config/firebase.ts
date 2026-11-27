/**
 * Firebase Configuration
 * All sensitive values come from environment variables
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Validate required environment variables at startup
const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
];

const validateEnvVars = () => {
  const missing = REQUIRED_ENV_VARS.filter(v => !import.meta.env[v]);
  if (missing.length > 0) {
    console.warn(`Missing environment variables: ${missing.join(', ')}`);
  }
};

validateEnvVars();

// Firebase configuration from environment
const firebaseConfig = {
  apiKey: import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_API_KEY || 
          import.meta.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
          'demo-api-key',
  authDomain: import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
              import.meta.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
              'demo-project.firebaseapp.com',
  projectId: import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
             import.meta.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
             'demo-project',
  databaseURL: import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
               import.meta.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
               'https://academic-gpa-planner-default-rtdb.firebaseio.com',
  storageBucket: import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
                 import.meta.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
                 'demo-project.appspot.com',
  messagingSenderId: import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
                       import.meta.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
                       '123456789',
  appId: import.meta.env.VITE_NEXT_PUBLIC_FIREBASE_APP_ID ||
         import.meta.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
         '1:123456789:web:abc123',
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
export const GEMINI_BASE_URL = import.meta.env.NEXT_PUBLIC_GEMINI_BASE_URL || 
                               'https://gemini-web2api-clone.vercel.app/v1';

export default app;