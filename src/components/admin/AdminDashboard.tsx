import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import { AdminOverview } from './AdminOverview';
import { AdminCurriculumManager } from './AdminCurriculumManager';
import { AdminUserManagement } from './AdminUserManagement';
import { AdminAIEvalConfig } from './AdminAIEvalConfig';
import {
  LayoutDashboard,
  Layers,
  Users,
  Cpu,
  Shield,
  RefreshCw,
  LogOut
} from 'lucide-react';
import { ADMIN_EMAIL } from '../../config/admin';

interface AdminDashboardProps {
  onSignOut?: () => Promise<void> | void;
  initialTab?: 'overview' | 'curriculum' | 'users' | 'ai-config';
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onSignOut,
  initialTab = 'overview'
}) => {
  const { user, logout } = useAuth();
  const { refreshMetrics, refreshUsers } = useAdmin();
  const [activeTab, setActiveTab] = useState<'overview' | 'curriculum' | 'users' | 'ai-config'>(initialTab);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleGlobalRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshMetrics(), refreshUsers()]);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      if (onSignOut) {
        await onSignOut();
      } else {
        await logout('/login');
      }
    } finally {
      setIsSigningOut(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'curriculum', label: 'Curriculum Manager', icon: Layers },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'ai-config', label: 'AI Evaluation Config', icon: Cpu }
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-50 pb-24 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] transition-colors duration-200">
      {/* Top Admin Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 dark:border-zinc-800/90 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex flex-col sm:flex-row sm:h-16 max-w-7xl sm:items-center justify-between px-3 sm:px-6 py-2.5 sm:py-0 gap-2.5 sm:gap-4">
          {/* Top Row on mobile: Brand & Title */}
          <div className="flex items-center justify-between sm:justify-start gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-white font-display font-black text-xs flex items-center justify-center shadow-xs shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h1 className="text-sm sm:text-base font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50 leading-tight">
                    Admin Dashboard
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Supabase Live
                  </span>
                </div>
                <p className="text-[10.5px] sm:text-[11px] text-slate-500 dark:text-zinc-400 hidden xs:block">
                  75-level curriculum, user management & AI evaluation
                </p>
              </div>
            </div>

            {/* Mobile Sign Out Button visible right on top row */}
            <div className="flex items-center gap-1.5 sm:hidden">
              <button
                type="button"
                id="admin-signout-btn-mobile"
                onClick={handleSignOut}
                disabled={isSigningOut}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 active:scale-95 transition-all cursor-pointer shadow-2xs"
                title="Sign out of Admin Dashboard"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Controls Row: Admin Email Identity, Live Refresh Button & Sign Out */}
          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 w-full sm:w-auto pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-zinc-800/80">
            <div className="flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-xs font-mono min-w-0 flex-1 sm:flex-initial">
              <Shield className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="max-w-[120px] xs:max-w-[160px] sm:max-w-[200px] truncate font-medium text-[11px] sm:text-xs" title={user?.email || 'Administrator'}>
                {user?.email || 'Administrator'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                id="admin-global-refresh-btn"
                onClick={handleGlobalRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer shadow-2xs"
                title="Refresh all Supabase metrics & user lists"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden md:inline">Sync Live Data</span>
                <span className="md:hidden text-[11px]">Sync</span>
              </button>

              <button
                type="button"
                id="admin-signout-btn"
                onClick={handleSignOut}
                disabled={isSigningOut}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer shadow-2xs"
                title="Sign out of Admin Dashboard"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-3 sm:px-6 pt-4 sm:pt-6 space-y-5 sm:space-y-6">
        {/* Navigation Tabs Bar — Horizontal Scrollable Carousel with Touch Scrolling */}
        <div className="relative border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none scroll-smooth">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  id={`admin-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-900/60 bg-white/50 dark:bg-zinc-900/40 border border-slate-200/60 dark:border-zinc-800/60 sm:border-0 sm:bg-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Views */}
        <div className="mt-6">
          {activeTab === 'overview' && (
            <AdminOverview
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'curriculum' && <AdminCurriculumManager />}

          {activeTab === 'users' && <AdminUserManagement />}

          {activeTab === 'ai-config' && <AdminAIEvalConfig />}
        </div>
      </main>
    </div>
  );
};
