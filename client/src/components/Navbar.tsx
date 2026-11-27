import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Semester } from '../types';

interface NavbarProps {
  currentTheme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
  username?: string | null;
  displayName?: string | null;
  onSignOut: () => void;
  semesters: Record<string, Semester>;
  activeSemester: string;
  onSelectSemester: (semId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTheme,
  onThemeChange,
  username,
  displayName,
  onSignOut,
  semesters,
  activeSemester,
  onSelectSemester,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const semesterKeys = Object.keys(semesters).sort((a, b) => Number(a) - Number(b));

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/sgpa', label: 'Semester SGPA', icon: '✏️' },
    { to: '/cgpa', label: 'Overall CGPA', icon: '📈' },
    { to: '/planning', label: 'AI Planning', icon: '🎯' },
    { to: '/settings', label: 'Settings', icon: '⚙️' },
  ];

  return (
    <nav className="sticky top-0 z-40 backdrop-blur-xl border-b transition-colors duration-250 bg-[var(--nav-bg)] border-[var(--nav-border)] text-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => navigate('/dashboard')}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center text-xl shadow-lg shadow-purple-500/20">
              🎓
            </div>
            <div>
              <span className="font-extrabold text-base sm:text-lg tracking-tight">
                Academic GPA Planner
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30 uppercase tracking-wider">
                {currentTheme === 'dark' ? 'Black Dark' : 'White Light'}
              </span>
            </div>
          </div>

          {/* Desktop Nav Items */}
          <div className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                      : 'text-secondary hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5'
                  }`
                }
              >
                <span>{link.icon}</span>
                <span>{link.label}</span>
              </NavLink>
            ))}
          </div>

          {/* Right Controls */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Quick Semester Selector */}
            {semesterKeys.length > 0 && (
              <div className="flex items-center bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl p-1 text-xs">
                {semesterKeys.map((semKey) => (
                  <button
                    key={semKey}
                    onClick={() => onSelectSemester(semKey)}
                    className={`px-2.5 py-1 rounded-lg transition font-bold ${
                      activeSemester === semKey
                        ? 'bg-purple-600 text-white shadow'
                        : 'text-secondary hover:text-foreground'
                    }`}
                  >
                    Sem {semKey}
                  </button>
                ))}
              </div>
            )}

            {/* Theme Toggle Button */}
            <button
              onClick={() => onThemeChange(currentTheme === 'dark' ? 'light' : 'dark')}
              title={`Switch to ${currentTheme === 'dark' ? 'White Light' : 'Black Dark'} mode`}
              className="p-2 rounded-xl glass border hover:scale-105 transition flex items-center gap-1.5 text-xs font-semibold"
            >
              <span>{currentTheme === 'dark' ? '☀️' : '🌙'}</span>
              <span className="hidden lg:inline">{currentTheme === 'dark' ? 'White' : 'Black'}</span>
            </button>

            {/* User Pill & Sign Out */}
            <div className="flex items-center gap-2 pl-2 border-l border-black/10 dark:border-white/10">
              <span
                className="text-xs font-bold max-w-[120px] truncate"
                title={username || displayName || 'Student'}
              >
                👤 {displayName || username || 'Guest'}
              </span>
              <button
                onClick={onSignOut}
                title="Sign out"
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20 transition"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Mobile hamburger button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => onThemeChange(currentTheme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-xl glass text-xs"
            >
              {currentTheme === 'dark' ? '☀️' : '🌙'}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl glass text-secondary hover:text-foreground"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden px-4 pt-2 pb-4 space-y-1 bg-[var(--bg-color)] border-b border-[var(--nav-border)]">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-xl text-sm font-bold ${
                  isActive ? 'bg-purple-600 text-white' : 'text-secondary hover:bg-black/5 dark:hover:bg-white/5'
                }`
              }
            >
              <span className="mr-2">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between">
            <span className="text-xs font-bold">
              👤 {displayName || username || 'Guest'}
            </span>
            <button
              onClick={onSignOut}
              className="px-3 py-1 text-xs font-semibold bg-red-600 text-white rounded-lg"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};
