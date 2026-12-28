import React, { useEffect, useState } from 'react';
import { ShieldAlert, ArrowLeft, Lock, ArrowRightLeft, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isAuthorizedAdmin, ADMIN_EMAIL } from '../../config/admin';
import { getSupabase } from '../../services/supabase';
import { getStoredUser } from '../../services/api';

interface AdminAccessDeniedProps {
  onReturnToJourney: () => void;
  onGrantAccess?: () => void;
}

export const AdminAccessDenied: React.FC<AdminAccessDeniedProps> = ({
  onReturnToJourney,
  onGrantAccess
}) => {
  const { user, logout } = useAuth();
  const [checkingDirectSession, setCheckingDirectSession] = useState(true);
  const [detectedEmail, setDetectedEmail] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    // Clean up any stale bypass flags
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('admin_force_bypass');
      }
    } catch {}

    const verifySessions = async () => {
      // 1. Check AuthContext user
      if (user?.email && isAuthorizedAdmin(user.email)) {
        if (isMounted && onGrantAccess) {
          onGrantAccess();
          return;
        }
      }

      // 2. Check stored user in localStorage
      const cached = getStoredUser();
      if (cached?.email && isAuthorizedAdmin(cached.email)) {
        if (isMounted && onGrantAccess) {
          onGrantAccess();
          return;
        }
      }

      // 3. Query Supabase session directly
      try {
        const supabase = getSupabase();
        if (supabase) {
          const { data: { session } } = await supabase.auth.getSession();
          const supabaseEmail = session?.user?.email;
          if (supabaseEmail) {
            if (isMounted) setDetectedEmail(supabaseEmail);
            if (isAuthorizedAdmin(supabaseEmail)) {
              if (isMounted && onGrantAccess) {
                onGrantAccess();
                return;
              }
            }
          }
        }
      } catch (err) {
        console.warn('[AdminAccessDenied] Error querying direct Supabase session:', err);
      }

      if (isMounted) {
        setCheckingDirectSession(false);
      }
    };

    verifySessions();

    return () => {
      isMounted = false;
    };
  }, [user, onGrantAccess]);

  const handleSwitchToAdmin = async () => {
    try {
      await logout(`/login?email=${encodeURIComponent(ADMIN_EMAIL)}&admin=true`);
    } catch {
      window.location.href = `/login?email=${encodeURIComponent(ADMIN_EMAIL)}&admin=true`;
    }
  };

  if (checkingDirectSession) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 dark:text-indigo-400" />
          <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
            Verifying Supabase administrative credentials...
          </span>
        </div>
      </div>
    );
  }

  const effectiveEmail = user?.email || detectedEmail || getStoredUser()?.email || 'Guest / Unauthenticated';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center p-4 selection:bg-rose-100 selection:text-rose-900">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl text-center space-y-5 animate-subtle-fade">
        {/* Warning Icon Badge */}
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-xs">
          <ShieldAlert className="w-7 h-7" />
        </div>

        {/* Title & Message */}
        <div className="space-y-1.5">
          <h1 className="text-xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
            Admin Access Restricted
          </h1>
          <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
            The Admin Dashboard requires an authorized administrator account. Please sign in with an authorized administrator email.
          </p>
        </div>

        {/* User Session Info */}
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60 p-3 text-xs text-left space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Active Account
          </div>
          <div className="font-mono text-slate-800 dark:text-zinc-200 truncate font-semibold">
            {effectiveEmail}
          </div>
          <div className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-1">
            <Lock className="w-3 h-3 shrink-0" />
            <span>Authorized administrators only</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
          {/* Direct Switch to Admin button */}
          <button
            type="button"
            id="admin-access-denied-switch-admin-btn"
            onClick={handleSwitchToAdmin}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2.5 px-4 shadow-sm transition-all cursor-pointer"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Sign In as Administrator</span>
          </button>

          {/* Return to Journey Map */}
          <button
            type="button"
            id="admin-access-denied-return-btn"
            onClick={onReturnToJourney}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-xs py-2 px-4 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Journey Map</span>
          </button>
        </div>
      </div>
    </div>
  );
};
