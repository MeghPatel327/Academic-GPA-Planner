import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Semester } from '../types';

interface NavbarProps {
  currentTheme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
  userEmail?: string | null;
  displayName?: string | null;
  onSignOut: () => void;
  semesters: Record<string, Semester>;
  activeSemester: string;
  onSelectSemester: (semId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTheme,
  onThemeChange,
  userEmail,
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
    <nav className="sticky top-0 z-40 backdrop-blur-xl bg-gray-900/80 dark:bg-gray-950/80 border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-xl shadow-lg shadow-purple-500/20">
              🎓
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
                GPA Planner
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                PRO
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
                  `px-3 py-2 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-purple-600/30 text-purple-200 border border-purple-500/30 shadow-sm'
                      : 'text-gray-300 hover:text-white hover:bg-white/5'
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
              <div className="flex items-center bg-white/5 border border-white/10 rounded-lg p-0.5 text-xs">
                {semesterKeys.map((semKey) => (
                  <button
                    key={semKey}
                    onClick={() => {
                      onSelectSemester(semKey);
                    }}
                    className={`px-2.5 py-1 rounded-md transition ${
                      activeSemester === semKey
                        ? 'bg-purple-600 text-white font-semibold shadow'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Sem {semKey}
                  </button>
                ))}
              </div>
            )}

            {/* Theme Toggle */}
            <button
              onClick={() => onThemeChange(currentTheme === 'dark' ? 'light' : 'dark')}
              title={`Switch to ${currentTheme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition border border-white/10"
            >
              {currentTheme === 'dark' ? '☀️' : '🌙'}
            </button>

            {/* User Pill & Sign Out */}
            <div className="flex items-center gap-2 pl-2 border-l border-white/10">
              <span className="text-xs text-gray-300 max-w-[120px] truncate" title={userEmail || displayName || 'User'}>
                {displayName || (userEmail ? userEmail.split('@')[0] : 'Guest')}
              </span>
              <button
                onClick={onSignOut}
                title="Sign out"
                className="px-2.5 py-1 text-xs rounded-lg bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30 transition"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Mobile hamburger button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => onThemeChange(currentTheme === 'dark' ? 'light' : 'dark')}
              className="p-1.5 rounded-lg bg-white/5 text-sm"
            >
              {currentTheme === 'dark' ? '☀️' : '🌙'}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden px-4 pt-2 pb-4 space-y-1 bg-gray-900 border-b border-white/10">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-lg text-base font-medium ${
                  isActive ? 'bg-purple-600/30 text-purple-200' : 'text-gray-300 hover:bg-white/5'
                }`
              }
            >
              <span className="mr-2">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between">
            <span className="text-sm text-gray-400">
              {displayName || (userEmail ? userEmail.split('@')[0] : 'Guest')}
            </span>
            <button
              onClick={onSignOut}
              className="px-3 py-1 text-xs bg-red-600 text-white rounded-lg"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};
