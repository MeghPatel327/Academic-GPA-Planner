/**
 * Academic GPA Planner - Main App Component
 * 2-Color Glassmorphic UI (Black Dark / White Light)
 * Custom Username-Password Authentication backed by Firebase Firestore
 */

import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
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
import { getActiveSession, clearAuthSession, AuthSession } from './utils/userAuth';

function App() {
  const [session, setSession] = useState<AuthSession | null>(() => getActiveSession());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('theme') as 'dark' | 'light' | null;
    return saved || 'dark';
  });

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
  } = useUserData(session?.username);

  const navigate = useNavigate();

  const handleLoginSuccess = (userSession: AuthSession) => {
    setSession(userSession);
    navigate('/dashboard');
  };

  const handleSignOut = () => {
    clearAuthSession();
    setSession(null);
    navigate('/login');
  };

  const activeSemesterId = userData?.settings?.lastOpenedSubject || '1';

  return (
    <ThemeProvider theme={theme} onThemeChange={setTheme}>
      <ErrorBoundary>
        <div className="min-h-screen bg-[var(--bg-color)] text-[var(--text-main)] transition-colors duration-250">
          {!session ? (
            <LoginPage
              onLoginSuccess={handleLoginSuccess}
              currentTheme={theme}
              onThemeChange={setTheme}
            />
          ) : dataLoading ? (
            <div className="min-h-screen flex items-center justify-center">
              <LoadingSpinner />
            </div>
          ) : (
            <>
              <Navbar
                currentTheme={theme}
                onThemeChange={setTheme}
                username={session.username}
                displayName={session.displayName}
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
            </>
          )}
        </div>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;
