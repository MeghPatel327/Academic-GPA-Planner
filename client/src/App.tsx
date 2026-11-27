/**
 * Academic GPA Planner - Main App Component
 * Professional multi-user web application with glassmorphic UI
 */

import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, getRedirectResult, type User } from 'firebase/auth';
import { auth } from './config/firebase';
import { useUserData } from './hooks/useUserData';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CGPAPage } from './pages/CGPAPage';
import { SGPAOverviewPage } from './pages/SGPAOverviewPage';
import { PlanningPage } from './pages/PlanningPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubjectEditor } from './pages/SubjectEditor';
import { LoadingSpinner } from './components/LoadingSpinner';
import { ThemeProvider } from './components/ThemeProvider';
import { ErrorBoundary } from './components/ErrorBoundary';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem('guest_mode') === 'true');
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const effectiveUser = user || (isGuest ? ({ uid: 'guest-user', email: 'guest@student.edu', displayName: 'Guest Student' } as User) : null);
  const { userData, loading: dataLoading } = useUserData(effectiveUser?.uid);

  const handleGuestLogin = () => {
    localStorage.setItem('guest_mode', 'true');
    setIsGuest(true);
  };

  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          setUser(result.user);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.warn('Redirect auth error:', err);
        setLoading(false);
      });

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Set theme based on user preference or system
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  if (loading || dataLoading) {
    return (
      <ThemeProvider theme={theme} onThemeChange={setTheme}>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <LoadingSpinner />
        </div>
      </ThemeProvider>
    );
  }

  // Not authenticated - show login
  if (!effectiveUser) {
    return (
      <ThemeProvider theme={theme} onThemeChange={setTheme}>
        <LoginPage
          onGuestLogin={handleGuestLogin}
          onLoginSuccess={(loggedInUser) => setUser(loggedInUser)}
        />
      </ThemeProvider>
    );
  }

  // Authenticated - show main app
  return (
    <ThemeProvider theme={theme} onThemeChange={setTheme}>
      <ErrorBoundary>
        <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage userData={userData} />} />
            <Route path="/cgpa" element={<CGPAPage userData={userData} />} />
            <Route path="/sgpa" element={<SGPAOverviewPage userData={userData} />} />
            <Route path="/planning" element={<PlanningPage userData={userData} />} />
            <Route path="/settings" element={<SettingsPage userData={userData} />} />
            <Route path="/subjects/editor" element={<SubjectEditor />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;