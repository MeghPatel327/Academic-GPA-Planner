/// <reference types="vite/client" />

declare module 'firebase/auth' {
  export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
    [key: string]: any;
  }
  export const auth: any;
  export function getAuth(app?: any): any;
  export function onAuthStateChanged(auth: any, callback: (user: any) => void): () => void;
  export function signInWithPopup(auth: any, provider: any): Promise<any>;
  export function signInWithRedirect(auth: any, provider: any): Promise<void>;
  export function getRedirectResult(auth: any): Promise<any>;
  export function signOut(auth: any): Promise<void>;
  export class GoogleAuthProvider {
    constructor();
  }
}

declare module 'firebase/firestore' {
  export function getFirestore(app?: any): any;
  export function doc(db: any, ...pathSegments: string[]): any;
  export function getDoc(ref: any): Promise<any>;
  export function setDoc(ref: any, data: any, options?: any): Promise<void>;
  export function onSnapshot(ref: any, callback: (doc: any) => void, onError?: (error: any) => void): () => void;
  export namespace FirebaseFirestore {
    export interface Timestamp {
      seconds: number;
      nanoseconds: number;
    }
  }
}
