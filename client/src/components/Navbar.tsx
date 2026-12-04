import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  BookOpen,
  Target,
  Settings,
  LogOut,
  GraduationCap,
  Menu,
  X,
  Cloud,
  CloudOff,
  Loader2,
} from 'lucide-react';
import { UserProfile } from '../types';
import { cn } from '../utils/cn';

interface NavbarProps {
  user: UserProfile;
  activeSemester: string;
  onSemesterChange: (sem: string) => void;
  onLogout: () => void;
  saving?: boolean;
  syncOffline?: boolean;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/cgpa', label: 'Overall CGPA', icon: TrendingUp },
  { to: '/sgpa', label: 'Semester SGPA', icon: BookOpen },
  { to: '/planning', label: 'Planning & AI', icon: Target },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Navbar({
  user,
  activeSemester,
  onSemesterChange,
  onLogout,
  saving = false,
  syncOffline = false,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-purple-500/20">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-bold text-sm tracking-tight">GPA Planner</h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Academic Tracker</p>
        </div>
      </div>

      {/* Active Semester Selector */}
      <div className="p-3 mx-3 mt-3 glass-panel space-y-1.5">
        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Active Semester
        </label>
        <select
          value={activeSemester}
          onChange={(e) => onSemesterChange(e.target.value)}
          className="w-full glass-input font-semibold text-cyan-600 dark:text-cyan-400 cursor-pointer"
        >
          {Array.from({ length: 8 }, (_, i) => String(i + 1)).map((sem) => (
            <option key={sem} value={sem}>
              Semester {sem}
            </option>
          ))}
        </select>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                isActive
                  ? 'bg-gradient-to-r from-purple-600/90 to-cyan-600/90 text-white shadow-md shadow-purple-500/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Sync & User Footer */}
      <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2.5">
        <div className="flex items-center justify-between px-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate font-medium max-w-[130px]">
            {user.displayName || user.username}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px]">
            {user.isGuest ? (
              <>
                <CloudOff className="w-3.5 h-3.5 text-amber-400" />
                <span>Local</span>
              </>
            ) : saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                <span>Saving</span>
              </>
            ) : syncOffline ? (
              <>
                <CloudOff className="w-3.5 h-3.5 text-rose-400" />
                <span>Offline</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                <span>Synced</span>
              </>
            )}
          </span>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 glass-card rounded-none border-x-0 border-t-0 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-white">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm">GPA Planner</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2 py-1 rounded-md bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
            Sem {activeSemester}
          </span>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/60"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full glass-card rounded-none border-y-0 border-l-0">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen glass-card rounded-none border-y-0 border-l-0">
        {sidebarContent}
      </aside>
    </>
  );
}
