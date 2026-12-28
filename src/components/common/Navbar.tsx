import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useProgress } from '../../context/ProgressContext';
import { useJourney } from '../../context/JourneyContext';
import {
  Compass,
  BookOpen,
  Target,
  BarChart3,
  User,
  LogOut,
  Menu,
  X,
  Sparkles,
  Flame,
  Layers
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onNavigate }) => {
  const { user, logout } = useAuth();
  const { stats } = useProgress();
  const { journeyState } = useJourney();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'journey', label: 'Map', icon: Compass },
    { id: 'learn', label: 'Curriculum', icon: BookOpen },
    { id: 'frameworks', label: 'Frameworks', icon: Layers },
    { id: 'practice', label: 'Practice', icon: Target },
    { id: 'profile', label: 'Profile', icon: User }
  ];

  const currentLevelNum = journeyState?.currentLevel || 1;
  const currentStage = journeyState?.stages.find(s => s.stageNumber === (journeyState ? Math.ceil(currentLevelNum / 9) : 1));

  const handleNavClick = (tabId: string) => {
    onNavigate(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/90 backdrop-blur-md text-slate-900 dark:text-zinc-100">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <div
          id="nav-brand-logo"
          onClick={() => handleNavClick(user ? 'home' : 'landing')}
          className="flex cursor-pointer items-center gap-3 transition-opacity hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <span className="text-base font-bold tracking-tight">IN</span>
          </div>
          <div>
            <span className="text-base font-display font-bold tracking-tight text-slate-900 dark:text-zinc-50">
              Infirien
            </span>
            <span className="hidden text-xs text-slate-500 dark:text-zinc-400 sm:inline-block sm:ml-2 font-normal">
              Pause. See Clearly. Respond.
            </span>
          </div>
        </div>

        {/* Desktop Navigation for Authenticated User */}
        {user ? (
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-link-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/80 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="hidden md:flex items-center space-x-4">
            <button
              id="nav-btn-signin"
              onClick={() => onNavigate('login')}
              className="text-sm font-medium text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              id="nav-btn-signup"
              onClick={() => onNavigate('signup')}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer"
            >
              Start Learning
            </button>
          </div>
        )}

        {/* Right Section: Streak & User Profile */}
        {user ? (
          <div className="hidden md:flex items-center space-x-3">
            {journeyState && (
              <button
                onClick={() => handleNavClick('journey')}
                className="flex items-center gap-1.5 rounded-full bg-amber-500/10 dark:bg-amber-950/40 px-2.5 py-1 text-xs font-mono font-semibold text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 transition-colors cursor-pointer"
                title="Your current Mastery Level"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span>Level {currentLevelNum}</span>
              </button>
            )}

            {stats && stats.streakDays > 0 && (
              <div
                title="Active streak"
                className="flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60"
              >
                <Flame className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>{stats.streakDays}d Streak</span>
              </div>
            )}

            <button
              id="nav-btn-profile"
              onClick={() => onNavigate('profile')}
              className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                currentTab === 'profile'
                  ? 'bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-semibold'
                  : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800/60'
              }`}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 dark:bg-zinc-800 text-indigo-700 dark:text-indigo-400 text-xs font-bold">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <span className="max-w-[120px] truncate">{user.displayName}</span>
            </button>

            <button
              id="nav-btn-logout"
              onClick={logout}
              title="Sign Out"
              className="rounded-xl p-2 text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/80 hover:text-slate-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Mobile Hamburger Button */}
        <div className="flex md:hidden items-center">
          <button
            id="nav-btn-mobile-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-xl p-2 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 pt-2 pb-5 md:hidden space-y-2">
          {user ? (
            <>
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 dark:bg-zinc-800 font-bold text-indigo-700 dark:text-indigo-400">
                  {user.displayName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100">{user.displayName}</p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">{user.email}</p>
                </div>
              </div>

              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                        : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <button
                onClick={() => handleNavClick('profile')}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <User className="h-4 w-4" />
                <span>Profile & Settings</span>
              </button>

              <button
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <div className="pt-2 space-y-2">
              <button
                onClick={() => handleNavClick('login')}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 py-2.5 text-center text-sm font-semibold text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={() => handleNavClick('signup')}
                className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-2.5 text-center text-sm font-semibold text-white shadow-xs cursor-pointer"
              >
                Start Learning
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
