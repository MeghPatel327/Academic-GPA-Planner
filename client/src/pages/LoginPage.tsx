import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { signInWithUsername, signUpWithUsername, signInAsGuest, AuthSession } from '../utils/userAuth';

interface LoginPageProps {
  onLoginSuccess: (session: AuthSession) => void;
  currentTheme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  currentTheme,
  onThemeChange,
}) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!username.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    if (isSignUp && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        const res = await signUpWithUsername(username, password);
        if (res.success && res.user) {
          setSuccessMsg('Account created successfully! Logging you in...');
          setTimeout(() => {
            onLoginSuccess(res.user!);
          }, 600);
        } else {
          setError(res.error || 'Failed to create account.');
        }
      } else {
        const res = await signInWithUsername(username, password);
        if (res.success && res.user) {
          onLoginSuccess(res.user);
        } else {
          setError(res.error || 'Failed to sign in.');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = () => {
    const session = signInAsGuest();
    onLoginSuccess(session);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300">
      {/* Background glow accents */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-purple-600/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />

      {/* Floating Theme Switcher */}
      <div className="absolute top-6 right-6 z-20">
        <button
          onClick={() => onThemeChange(currentTheme === 'dark' ? 'light' : 'dark')}
          className="px-3.5 py-2 rounded-xl glass text-xs font-semibold flex items-center gap-2 hover:opacity-90 transition shadow-lg"
          title={`Switch to ${currentTheme === 'dark' ? 'White Light' : 'Black Dark'} mode`}
        >
          <span>{currentTheme === 'dark' ? '☀️' : '🌙'}</span>
          <span>{currentTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center text-3xl shadow-xl shadow-purple-600/25 mb-3">
            🎓
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Academic GPA Planner
          </h1>
          <p className="text-xs text-secondary mt-1">
            Calculate, track, and optimize your university grades
          </p>
        </div>

        {/* Glassmorphic Auth Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-dark rounded-3xl p-6 sm:p-8 shadow-2xl border"
        >
          {/* Sign In vs Create Account Toggle */}
          <div className="flex bg-black/10 dark:bg-white/5 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(false);
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                !isSignUp
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignUp(true);
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                isSignUp
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username Field */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                placeholder="e.g. student_2024"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl glass border focus:border-purple-500 focus:outline-none text-sm font-medium transition"
              />
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl glass border focus:border-purple-500 focus:outline-none text-sm font-medium transition"
              />
            </div>

            {/* Confirm Password (only on Sign Up) */}
            <AnimatePresence>
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <label className="block text-xs font-semibold mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass border focus:border-purple-500 focus:outline-none text-sm font-medium transition"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Success Message */}
            {successMsg && (
              <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-xl text-green-400 text-xs font-medium">
                {successMsg}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-white text-sm shadow-lg shadow-purple-600/25 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 mx-auto border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isSignUp ? (
                'Create Account & Enter'
              ) : (
                'Sign In to Planner'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center">
            <div className="flex-1 h-px bg-white/10 dark:bg-white/10" />
            <span className="px-3 text-[11px] text-secondary uppercase font-semibold">
              or
            </span>
            <div className="flex-1 h-px bg-white/10 dark:bg-white/10" />
          </div>

          {/* Guest Demo Button */}
          <button
            type="button"
            onClick={handleGuest}
            disabled={loading}
            className="w-full py-2.5 rounded-xl glass border hover:bg-white/10 text-xs font-bold transition flex items-center justify-center gap-2"
          >
            <span>⚡</span>
            <span>Explore as Guest (No Password Required)</span>
          </button>

          <p className="mt-5 text-[11px] text-secondary text-center">
            User credentials and grades securely stored in Firebase Firestore.
          </p>
        </motion.div>

        {/* Footer */}
        <div className="text-center mt-6 text-xs text-secondary">
          © 2026 Academic GPA Planner. Built with 2-color glassmorphism.
        </div>
      </div>
    </div>
  );
};
