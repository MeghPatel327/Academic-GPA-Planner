import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { UserProfile } from './types';
import { getCurrentSession, clearSession } from './utils/auth';
import { useUserData } from './hooks/useUserData';
import { ThemeProvider } from './components/ThemeProvider';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingSpinner } from './components/LoadingSpinner';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CGPAPage } from './pages/CGPAPage';
import { SGPAOverviewPage } from './pages/SGPAOverviewPage';
import { PlanningPage } from './pages/PlanningPage';
import { SettingsPage } from './pages/SettingsPage';

function AuthenticatedApp({
  user,
  onLogout,
}: {
  user: UserProfile;
  onLogout: () => void;
}) {
  const {
    data,
    loading,
    saving,
    syncOffline,
    updateSemesterSGPA,
    updateSemesterSubjects,
    updateSubjectMarks,
    updateSettings,
    clearAllData,
  } = useUserData(user);

  const activeSemester = data.settings?.last_selected_semester || '1';

  const handleSelectSemester = (sem: string) => {
    updateSettings({ last_selected_semester: sem });
  };

  return (
    <ThemeProvider mode={data.settings?.appearance_mode || 'Dark'}>
      <div className="min-h-screen flex flex-col lg:flex-row">
        <Navbar
          user={user}
          activeSemester={activeSemester}
          onSemesterChange={handleSelectSemester}
          onLogout={onLogout}
          saving={saving}
          syncOffline={syncOffline}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <LoadingSpinner label="Syncing academic profile..." />
          ) : (
            <Routes>
              <Route
                path="/dashboard"
                element={
                  <DashboardPage
                    data={data}
                    activeSemester={activeSemester}
                    onSelectSemester={handleSelectSemester}
                  />
                }
              />
              <Route
                path="/cgpa"
                element={
                  <CGPAPage
                    data={data}
                    activeSemester={activeSemester}
                    onSelectSemester={handleSelectSemester}
                    onUpdateSGPA={updateSemesterSGPA}
                  />
                }
              />
              <Route
                path="/sgpa"
                element={
                  <SGPAOverviewPage
                    data={data}
                    activeSemester={activeSemester}
                    onUpdateSubjects={updateSemesterSubjects}
                    onUpdateMarks={updateSubjectMarks}
                  />
                }
              />
              <Route
                path="/planning"
                element={<PlanningPage data={data} activeSemester={activeSemester} />}
              />
              <Route
                path="/settings"
                element={
                  <SettingsPage
                    user={user}
                    data={data}
                    onUpdateSettings={updateSettings}
                    onClearAll={clearAllData}
                  />
                }
              />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          )}
        </main>
      </div>
    </ThemeProvider>
  );
}

export function App() {
  const [user, setUser] = useState<UserProfile | null>(() => getCurrentSession());

  const handleLogout = () => {
    clearSession();
    setUser(null);
  };

  return (
    <ErrorBoundary>
      <BrowserRouter>
        {!user ? (
          <ThemeProvider mode="Dark">
            <LoginPage onLogin={setUser} />
          </ThemeProvider>
        ) : (
          <AuthenticatedApp user={user} onLogout={handleLogout} />
        )}
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
