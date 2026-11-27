import { onRequest } from 'firebase-functions/v2/https';
import { setGlobalConfig } from 'firebase-functions';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
  });
}

const db = admin.firestore();

// Global configuration
const GEMINI_BASE_URL = process.env.GEMINI_BASE_URL || 'https://gemini-web2api-clone.vercel.app/v1';
const API_BASE_URL = process.env.GEMINI_BASE_URL || 'https://gemini-web2api-clone.vercel.app/v1';

// Type definitions
interface Subject {
  id?: string;
  name: string;
  credits: number;
  is_practical: boolean;
  total_marks: number;
  ia_max: number;
  mid_max: number;
  end_max: number;
  ia: string;
  mid: string;
  end: string;
  grade?: string;
  grade_point?: number;
  finalized: boolean;
}

interface Semester {
  id: string;
  sgpa: number;
  subjects: Subject[];
  last_updated?: FirebaseFirestore.Timestamp;
}

interface UserSettings {
  appearanceMode: 'dark' | 'light';
  uiScale: number;
}

interface UserProfile {
  email: string;
  displayName: string;
  createdAt: FirebaseFirestore.Timestamp;
  role?: 'user' | 'admin';
}

// Security: Check if user is admin
async function isAdmin(uid: string): Promise<boolean> {
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase());
  if (adminEmails.length === 0) return false;
  
  const userDoc = await db.collection('users').doc(uid).get();
  if (!userDoc.exists) return false;
  
  const email = (userDoc.data() as UserProfile).email?.toLowerCase();
  return email ? adminEmails.includes(email) : false;
}

// Export the API
export const api = onRequest(async (request) => {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace('Bearer ', '');
  
  if (!token) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  
  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    const uid = decodedToken.uid;
    
    const { method, url, body } = request;
    const path = new URL(url).pathname;
    
    if (method === 'GET' && path === `/api/user/profile`) {
      const userDoc = await db.collection('users').doc(uid).get();
      if (!userDoc.exists) {
        return new Response(JSON.stringify({ error: 'User not found' }), { status: 404 });
      }
      return new Response(JSON.stringify(userDoc.data()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    if (method === 'GET' && path === `/api/user/semesters`) {
      const userDoc = await db.collection('users').doc(uid).get();
      const semesters = userDoc.exists ? (userDoc.data() as any)?.semesters || {} : {};
      return new Response(JSON.stringify(semesters), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    if (method === 'POST' && path === `/api/user/semesters`) {
      const { semesterId, subjects, sgpa } = body;
      const semesterData = {
        id: semesterId,
        sgpa,
        subjects,
        last_updated: admin.firestore.FieldValue.serverTimestamp()
      };
      await db.collection('users').doc(uid).collection('semesters').doc(semesterId).set(semesterData);
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    if (method === 'DELETE' && path.startsWith('/api/user/semesters/')) {
      const semesterId = path.split('/').pop();
      await db.collection('users').doc(uid).collection('semesters').doc(semesterId).delete();
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    
  } catch (error) {
    console.error('API error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});