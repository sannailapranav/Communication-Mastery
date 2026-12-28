import React from 'react';
import { useAdmin } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  Target,
  TrendingUp,
  Cpu,
  CheckCircle2,
  Sliders,
  ExternalLink,
  Layers,
  ArrowUpRight,
  Database,
  ShieldCheck,
  Activity,
  RefreshCw
} from 'lucide-react';
import { ADMIN_EMAIL, isAuthorizedAdmin } from '../../config/admin';

interface AdminOverviewProps {
  onNavigateTab: (tab: 'overview' | 'curriculum' | 'users' | 'ai-config') => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({ onNavigateTab }) => {
  const { metrics, customLevels, users, refreshMetrics, refreshUsers } = useAdmin();
  const { user } = useAuth();

  const customizedCount = Object.keys(customLevels).length;

  return (
    <div className="space-y-6 animate-subtle-fade">
      {/* 4 Metric Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Learners */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs relative overflow-hidden group hover:border-indigo-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total Learners
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            {metrics.isLoading ? (
              <div className="h-9 w-24 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
            ) : (
              <>
                <span className="text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
                  {metrics.totalLearners.toLocaleString()}
                </span>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center">
                  <TrendingUp className="w-3 h-3 mr-0.5" />
                  Live
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            Registered Supabase user profiles
          </p>
        </div>

        {/* Metric 2: Total Drills Evaluated */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs relative overflow-hidden group hover:border-indigo-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Drills Evaluated
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            {metrics.isLoading ? (
              <div className="h-9 w-24 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
            ) : (
              <>
                <span className="text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
                  {metrics.totalDrillsEvaluated.toLocaleString()}
                </span>
                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center">
                  Practice Runs
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            Completed drills logged in database
          </p>
        </div>

        {/* Metric 3: Avg Progress */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs relative overflow-hidden group hover:border-indigo-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Avg Progress
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            {metrics.isLoading ? (
              <div className="h-9 w-20 bg-slate-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
            ) : (
              <>
                <span className="text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
                  {metrics.avgProgressPercent}%
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  across curriculum
                </span>
              </>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, metrics.avgProgressPercent))}%` }}
            />
          </div>
        </div>

        {/* Metric 4: Gemini Token Health */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs relative overflow-hidden group hover:border-indigo-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Gemini API Health
            </span>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                Active
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              {metrics.geminiLatencyMs}ms
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
              avg latency
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
            <span>Uptime: {metrics.geminiUptime}%</span>
            <span>Quota: {metrics.quotaUsedPercent}% used</span>
          </div>
        </div>
      </div>

      {/* Two Column Grid: Management Hub & Live Infrastructure Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1 & 2: Administrative Management Hub */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-zinc-800 gap-2">
              <div>
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
                  <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Administrative Management Hub</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Manage live curriculum specifications, learner accounts, and AI evaluation scoring.
                </p>
              </div>
              <span className="self-start sm:self-auto px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                Supabase Connected
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
              {/* Card 1: Curriculum Overrides */}
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800/80 bg-slate-50/70 dark:bg-zinc-950/60 p-4 space-y-2 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                      <Layers className="w-4 h-4 text-indigo-500" />
                      <span>Curriculum</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold">
                      {customizedCount} Overrides
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 mt-2">
                    Modify titles, frameworks (PREP, STAR), and prompts across all 75 levels.
                  </p>
                </div>
                <button
                  type="button"
                  id="overview-nav-curriculum-btn"
                  onClick={() => onNavigateTab('curriculum')}
                  className="mt-3 inline-flex items-center justify-between w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
                >
                  <span>Manage Curriculum</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Card 2: User Management */}
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800/80 bg-slate-50/70 dark:bg-zinc-950/60 p-4 space-y-2 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                      <Users className="w-4 h-4 text-emerald-500" />
                      <span>Learners</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                      {users.length} Loaded
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 mt-2">
                    Inspect live learner profiles, levels mastered, experience points, and roles.
                  </p>
                </div>
                <button
                  type="button"
                  id="overview-nav-users-btn"
                  onClick={() => onNavigateTab('users')}
                  className="mt-3 inline-flex items-center justify-between w-full rounded-lg border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer shadow-xs"
                >
                  <span>Inspect Learners</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Card 3: AI Weights Config */}
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800/80 bg-slate-50/70 dark:bg-zinc-950/60 p-4 space-y-2 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                      <Sliders className="w-4 h-4 text-amber-500" />
                      <span>AI Evaluator</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold">
                      Gemini 2.5
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 mt-2">
                    Fine-tune Structure (40%), Directness (30%), and Clarity (30%) scoring weights.
                  </p>
                </div>
                <button
                  type="button"
                  id="overview-nav-ai-config-btn"
                  onClick={() => onNavigateTab('ai-config')}
                  className="mt-3 inline-flex items-center justify-between w-full rounded-lg border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer shadow-xs"
                >
                  <span>Tune Weights</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Live Infrastructure & Security Status */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 flex items-center justify-between">
              <span>Security & Infrastructure</span>
              <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Active
              </span>
            </h4>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">Database Engine:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1">
                  <Database className="w-3 h-3 text-emerald-500" />
                  Supabase PostgreSQL
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">Authorized Admin:</span>
                <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400 truncate max-w-[170px]" title={user?.email || ADMIN_EMAIL}>
                  {user?.email || ADMIN_EMAIL}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">Active Admin Session:</span>
                <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-zinc-100 truncate max-w-[170px]" title={user?.email || ''}>
                  {user?.email || 'Authenticated'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">Assigned Role:</span>
                {user?.email && isAuthorizedAdmin(user.email) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    <ShieldCheck className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                    Admin
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
                    Learner
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">AI Evaluation Engine:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">
                  Gemini 2.5 Flash
                </span>
              </div>
            </div>

            <div className="pt-2">
              <div className="w-full flex items-center justify-between rounded-xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700/60 px-3.5 py-2.5 text-xs text-slate-600 dark:text-zinc-400">
                <span className="font-medium">System Status:</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-mono text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Operational
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
