/**
 * Login Page Component
 * Google and Email authentication options
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, type User } from 'firebase/auth';
import { auth } from '../config/firebase';
import type { UserData } from '../types';

interface LoginPageProps {
  userData?: UserData;
  onGuestLogin?: () => void;
  onLoginSuccess?: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onGuestLogin, onLoginSuccess }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getRedirectResult(auth)
      .catch((err: any) => {
        if (err.code !== 'auth/popup-closed-by-user') {
          console.warn('Redirect auth error:', err);
        }
      });
  }, []);

  const signInWithGoogle = async (forceRedirect = false) => {
    setLoading(true);
    setError(null);
    
    const provider = new GoogleAuthProvider();

    if (forceRedirect) {
      try {
        await signInWithRedirect(auth, provider);
      } catch (err: any) {
        setError(err.message || 'Failed to redirect');
        setLoading(false);
      }
      return;
    }

    try {
      const res = await signInWithPopup(auth, provider);
      if (res?.user && onLoginSuccess) {
        onLoginSuccess(res.user);
      }
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      if (err.code === 'auth/popup-blocked' || err.message?.includes('popup-blocked')) {
        setError('Popup was blocked by browser. Redirecting to Google Sign-In...');
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr: any) {
          setError('Popup was blocked. Please allow popups or use Continue as Guest.');
        }
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError(null);
      } else {
        setError(err.message || 'Failed to sign in');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2 text-foreground">
            Academic GPA Planner
          </h1>
          <p className="text-secondary">Calculate, track, and optimize your grades</p>
        </div>

        {/* Login Card */}
        <div className="glass-dark rounded-xl p-8 shadow-lg">
          <h2 className="text-xl font-semibold mb-6 text-center text-foreground">
            Sign In to Your Account
          </h2>

          {/* Google Sign In Button */}
          <button
            onClick={() => signInWithGoogle(false)}
            disabled={loading}
            className="w-full py-3 rounded-lg bg-white border border-gray-200 text-gray-800 font-medium hover:shadow-lg transition flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.18 3.31v2.77h3.46c1.14-.85 1.96-1.96 2.18-3.31z" />
                  <path d="M12 23c1.66 0 3.07-.54 4.29-1.47l-3.46-2.67c-.93.61-2.13.97-3.43.97-2.63 0-4.88-1.71-5.71-4.01h-3.46v2.77C3.53 20.68 7.13 23 12 23z" />
                  <path d="M5.71 9.01C4.95 9.77 4.37 10.71 4.09 11.71H12v4.26H6.21C5.93 15.73 5.26 16.65 4.38 17.22L3.92 17.77V17.23C2.87 16.31 2.22 15.11 2.05 13.77H0v4.26C0.53 21 5.12 23 12 23c7.45 0 13.76-5.34 14.82-13.27l-1.31-4.92-3.46 2.77z" />
                </svg>
                Sign in with Google
              </>
            )}
          </button>

          {/* Error Message */}
          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* Divider */}
          <div className="my-6 flex items-center">
            <div className="flex-1 h-px bg-gray-300" />
            <span className="px-4 text-sm text-secondary">or</span>
            <div className="flex-1 h-px bg-gray-300" />
          </div>

          {/* Guest Mode Button */}
          <button
            onClick={() => {
              if (onGuestLogin) {
                onGuestLogin();
              } else {
                localStorage.setItem('guest_mode', 'true');
              }
              navigate('/dashboard', { replace: true });
            }}
            disabled={loading}
            className="w-full py-3 rounded-lg bg-gray-100 border border-gray-200 text-gray-700 font-medium hover:shadow transition"
          >
            Continue as Guest
          </button>

          {/* Footer */}
          <p className="mt-6 text-xs text-secondary text-center">
            By signing in, you agree to our Terms of Service.
          </p>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-secondary">
          © 2024 Academic GPA Planner. All rights reserved.
        </div>
      </div>
    </div>
  );
};