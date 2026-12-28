import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getGoogleOAuthUrl, getGoogleOAuthUrlSync } from '../../services/supabase';
import { ExternalLink, ArrowRight, X, ShieldAlert } from 'lucide-react';

interface GoogleAuthButtonProps {
  onStart?: () => void;
  onError?: (msg: string) => void;
  disabled?: boolean;
}

export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({
  onStart,
  onError,
  disabled = false
}) => {
  const {
    loginWithGoogle,
    cancelGoogleLogin,
    popupBlockedUrl,
    redirectToGoogleAuth,
    clearPopupBlockedUrl,
    clearError
  } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [directOAuthUrl, setDirectOAuthUrl] = useState<string | null>(null);

  // Synchronously pre-calculate direct OAuth URL on mount
  useEffect(() => {
    try {
      const url = getGoogleOAuthUrlSync();
      if (url) setDirectOAuthUrl(url);
    } catch {}
  }, []);

  // Active fallback target URL
  const activeFallbackUrl = popupBlockedUrl || directOAuthUrl;

  const currentRedirectTo = typeof window !== 'undefined'
    ? `${window.location.origin.replace(/\/$/, '')}/auth/callback`
    : '/auth/callback';

  // Ensure fallback URL is stored
  const ensureFallbackUrl = async (): Promise<string | null> => {
    if (activeFallbackUrl) return activeFallbackUrl;
    try {
      const { url } = await getGoogleOAuthUrl();
      if (url) {
        setDirectOAuthUrl(url);
        return url;
      }
    } catch (e) {
      console.error('[GoogleAuthButton] Exception fetching fallback OAuth URL:', e);
    }
    return null;
  };

  const handleClick = async () => {
    setIsLoading(true);
    setOauthError(null);
    clearError();
    clearPopupBlockedUrl();
    onStart?.();

    console.log('[GoogleAuthButton] Initiating Google sign-in. Configured redirectTo:', currentRedirectTo);

    try {
      await loginWithGoogle();
      console.log('[GoogleAuthButton] loginWithGoogle completed successfully.');
    } catch (err: any) {
      const rawErrorMessage = err?.message || 'Google sign-in was cancelled or encountered an error.';
      if (rawErrorMessage !== 'Sign-in cancelled') {
        console.error('[GoogleAuthButton] Google sign-in failed or was cancelled:', {
          message: rawErrorMessage,
          errorObject: err,
          stack: err?.stack,
          configuredRedirectTo: currentRedirectTo
        });

        await ensureFallbackUrl();
        setOauthError(rawErrorMessage);
        onError?.(rawErrorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    cancelGoogleLogin();
    setIsLoading(false);
    setOauthError(null);
  };

  const handleClearError = () => {
    setOauthError(null);
    clearError();
    clearPopupBlockedUrl();
  };

  return (
    <div className="w-full space-y-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          id="continue-with-google-btn"
          onClick={handleClick}
          disabled={disabled || isLoading}
          className="flex-1 flex items-center justify-center gap-3 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 py-2.5 px-4 text-sm font-semibold text-slate-700 dark:text-zinc-200 shadow-xs hover:bg-slate-50 dark:hover:bg-zinc-700/80 hover:border-slate-300 dark:hover:border-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-1 transition-all disabled:opacity-50 cursor-pointer"
        >
          {isLoading ? (
            <div className="h-4 w-4 border-2 border-slate-600 dark:border-zinc-400 border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>{isLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        {isLoading && (
          <button
            type="button"
            onClick={handleCancel}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
            title="Cancel waiting"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Detailed Diagnostic & Fallback Card */}
      {(oauthError || (popupBlockedUrl && !isLoading)) && (
        <div
          id="google-auth-fallback-card"
          className="p-3.5 rounded-xl bg-amber-50/95 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-800/60 text-slate-800 dark:text-zinc-200 text-left space-y-2.5 transition-all shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950 dark:text-amber-200">
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Google Sign-In Notice</span>
            </div>
            <button
              type="button"
              onClick={handleClearError}
              className="text-amber-700 dark:text-amber-400 hover:text-amber-950 dark:hover:text-amber-200 p-0.5 rounded cursor-pointer"
              title="Dismiss notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Exact error message output */}
          {oauthError && (
            <div className="rounded-lg bg-amber-100/80 dark:bg-amber-900/40 p-2 text-xs font-mono text-amber-900 dark:text-amber-200 break-all leading-tight border border-amber-200 dark:border-amber-800/60">
              <span className="font-semibold text-amber-950 dark:text-amber-100">Notice: </span>
              {oauthError}
            </div>
          )}

          <p className="text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
            If your browser blocked the sign-in popup or disconnected the session, use one of the direct methods below:
          </p>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            {activeFallbackUrl && (
              <a
                id="open-direct-google-auth-btn"
                href={activeFallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setOauthError(null);
                  clearError();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg transition-colors text-xs cursor-pointer shadow-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Sign in in new window</span>
              </a>
            )}

            <button
              type="button"
              id="redirect-direct-btn"
              onClick={() => {
                setOauthError(null);
                clearError();
                redirectToGoogleAuth(activeFallbackUrl || undefined);
              }}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 font-semibold rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors text-xs cursor-pointer"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>Direct redirect</span>
            </button>
          </div>

          <div className="pt-1 text-[11px] text-slate-500 dark:text-zinc-400 flex items-center justify-between">
            <span className="truncate">Redirect URI: <code className="bg-slate-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-[10px] text-slate-700 dark:text-zinc-300">{currentRedirectTo}</code></span>
          </div>
        </div>
      )}
    </div>
  );
};
