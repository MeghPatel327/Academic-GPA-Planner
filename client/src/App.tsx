/**
 * Academic GPA Planner - Main App Component
 * Professional multi-user web application with glassmorphic UI
 */

import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, type User, signOut } from 'firebase/auth';
import { auth } from './config/firebase';
import { useUserData } from './hooks/useUserData';
import { Navbar } from './components/Navbar';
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

  const {
    userData,
    loading: dataLoading,
    updateSubjectMarks,
    addSubject,
    deleteSubject,
    addSemester,
    deleteSemester,
    updateSemesterSgpa,
    updateSettings,
    exportData,
    importData,
    resetData,
  } = useUserData(effectiveUser?.uid);

  const navigate = useNavigate();

  const handleGuestLogin = () => {
    localStorage.setItem('guest_mode', 'true');
    setIsGuest(true);
  };

  const handleSignOut = async () => {
    localStorage.removeItem('guest_mode');
    setIsGuest(false);
    setUser(null);
    try {
      await signOut(auth);
    } catch (e) {}
    navigate('/login');
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser: any) => {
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

  if (loading || (effectiveUser && dataLoading)) {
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
        <LoginPage onGuestLogin={handleGuestLogin} />
      </ThemeProvider>
    );
  }

  const activeSemesterId = userData.settings.lastOpenedSubject || '1';

  // Authenticated - show main app
  return (
    <ThemeProvider theme={theme} onThemeChange={setTheme}>
      <ErrorBoundary>
        <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
          <Navbar
            currentTheme={theme}
            onThemeChange={setTheme}
            userEmail={effectiveUser?.email}
            displayName={effectiveUser?.displayName}
            onSignOut={handleSignOut}
            semesters={userData.semesters}
            activeSemester={activeSemesterId}
            onSelectSemester={(semId) => updateSettings({ lastOpenedSubject: semId })}
          />

          <main className="pb-12">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage userData={userData} />} />
              <Route
                path="/cgpa"
                element={
                  <CGPAPage
                    userData={userData}
                    onUpdateSgpa={updateSemesterSgpa}
                    onAddSemester={addSemester}
                    onDeleteSemester={deleteSemester}
                  />
                }
              />
              <Route
                path="/sgpa"
                element={
                  <SGPAOverviewPage
                    userData={userData}
                    onUpdateMarks={updateSubjectMarks}
                    onAddSubject={addSubject}
                    onDeleteSubject={deleteSubject}
                    onSelectSemester={(semId) => updateSettings({ lastOpenedSubject: semId })}
                    onAddSemester={addSemester}
                  />
                }
              />
              <Route
                path="/planning"
                element={
                  <PlanningPage
                    userData={userData}
                    onUpdateMarks={updateSubjectMarks}
                  />
                }
              />
              <Route
                path="/settings"
                element={
                  <SettingsPage
                    userData={userData}
                    onUpdateSettings={updateSettings}
                    onExportData={exportData}
                    onImportData={importData}
                    onResetData={resetData}
                    onSignOut={handleSignOut}
                  />
                }
              />
              <Route
                path="/subjects/editor"
                element={
                  <SubjectEditor
                    userData={userData}
                    onAddSubject={addSubject}
                    onDeleteSubject={deleteSubject}
                  />
                }
              />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;
