import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, LearningLevel, CommunicationGoal } from '../types';
import { api, getStoredToken, getStoredUser, setStoredToken, setStoredUser, clearAuthStorage } from '../services/api';
import { isAuthorizedAdmin } from '../config/admin';
import {
  initializeSupabase,
  getSupabase,
  getGoogleOAuthUrl,
  getGoogleOAuthUrlSync,
  signInWithGoogle as sbSignInWithGoogle,
  signInWithEmailPassword as sbSignInWithEmailPassword,
  signUpWithEmailPassword as sbSignUpWithEmailPassword,
  signOutSupabase,
  isSupabaseConfigured as checkSupabaseConfigured,
  getFriendlyOAuthErrorMessage
} from '../services/supabase';

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  isSupabaseConfigured: boolean;
  popupBlockedUrl: string | null;
  clearPopupBlockedUrl: () => void;
  redirectToGoogleAuth: (targetUrl?: string) => void;
  login: (email: string, pass: string) => Promise<void>;
  signup: (email: string, pass: string, name: string) => Promise<{ requiresEmailConfirmation: boolean }>;
  loginWithGoogle: (customRedirectUri?: string) => Promise<void>;
  cancelGoogleLogin: () => void;
  logout: (targetRedirect?: string | unknown) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: (
    levelOrPayload: LearningLevel | import('../types').OnboardingPayload,
    goals?: CommunicationGoal[],
    motherTongue?: string,
    learningLanguage?: string,
    preferredAILanguage?: string,
    scriptPreference?: import('../types').ScriptPreference,
    conversationalStyle?: import('../types').ConversationalStyle
  ) => Promise<void>;
  clearError: () => void;
  syncSessionToken: (token: string) => Promise<UserProfile>;
  continueAsGuest: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean>(false);
  const [popupBlockedUrl, setPopupBlockedUrl] = useState<string | null>(null);

  const clearPopupBlockedUrl = () => setPopupBlockedUrl(null);

  const redirectToGoogleAuth = (targetUrl?: string) => {
    const dest = targetUrl || popupBlockedUrl;
    if (!dest) return;
    console.log('[AuthContext] redirectToGoogleAuth navigating to:', dest);

    try {
      // Check if we are inside an iframe and try top-level navigation
      if (typeof window !== 'undefined' && window.top && window.top !== window) {
        window.top.location.href = dest;
        return;
      }
    } catch (e) {
      console.warn('[AuthContext] Top-level navigation was restricted by iframe sandbox:', e);
    }

    // Inside an iframe where top navigation is restricted:
    // Calling window.location.href inside an iframe triggers Google's X-Frame-Options: DENY!
    // Instead, open directly in a new window/tab to escape the iframe trap:
    if (typeof window !== 'undefined' && window.top !== window) {
      console.log('[AuthContext] Opening in new window/tab to avoid iframe X-Frame-Options trap');
      const win = window.open(dest, '_blank', 'noopener,noreferrer');
      if (!win) {
        setPopupBlockedUrl(dest);
      }
      return;
    }

    window.location.href = dest;
  };

  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      // 1. Check Supabase readiness
      const ready = await initializeSupabase();
      if (isMounted) {
        setIsConfigured(ready);
      }

      const supabase = getSupabase();

      // 2. If Supabase is available, subscribe to official auth state changes
      if (ready && supabase) {
        try {
          const { data: { user: authUser } } = await supabase.auth.getUser();
          const { data: { session } } = await supabase.auth.getSession();

          if (session && session.access_token && authUser) {
            const cachedUser = getStoredUser();
            // Stale check: Never fall back to previous cached localStorage data if the active Supabase auth email does not match
            if (cachedUser?.email && authUser.email && cachedUser.email.trim().toLowerCase() !== authUser.email.trim().toLowerCase()) {
              console.warn('[AuthContext] Purging mismatched cached user data:', cachedUser.email, '!=', authUser.email);
              clearAuthStorage();
            }

            setStoredToken(session.access_token);
            try {
              const profileRes = await api.syncSupabaseUser(session.access_token);
              const activeEmail = authUser.email || profileRes.user.email || '';
              const activeUser: UserProfile = {
                ...profileRes.user,
                id: authUser.id,
                email: activeEmail,
                role: isAuthorizedAdmin(activeEmail) ? 'admin' : (profileRes.user.role === 'admin' ? 'admin' : 'learner')
              };
              setStoredUser(activeUser);
              if (isMounted) {
                setUser(activeUser);
                setIsLoading(false);
              }
            } catch (syncErr) {
              console.warn('Initial Supabase user sync error:', syncErr);
              const activeEmail = authUser.email || '';
              const fallbackUser: UserProfile = {
                id: authUser.id,
                email: activeEmail,
                displayName: authUser.user_metadata?.full_name || authUser.user_metadata?.name || (authUser.email ? authUser.email.split('@')[0] : 'Learner'),
                avatarUrl: authUser.user_metadata?.avatar_url,
                learningLevel: 'Beginner',
                goals: ['Speak English confidently'],
                motherTongue: 'English',
                learningLanguage: 'English',
                preferredAILanguage: 'English',
                scriptPreference: 'romanized',
                conversationalStyle: 'natural',
                locale: 'en-US',
                currentModule: 'communication-mastery',
                role: isAuthorizedAdmin(activeEmail) ? 'admin' : 'learner',
                isOnboarded: false,
                createdAt: authUser.created_at || new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };
              setStoredUser(fallbackUser);
              if (isMounted) {
                setUser(fallbackUser);
                setIsLoading(false);
              }
            }
          } else {
            // No valid active Supabase session/authUser: purge old cached auth keys
            clearAuthStorage();
            api.logout();
            if (isMounted) setUser(null);
            if (isMounted) setIsLoading(false);
          }
        } catch (err) {
          console.error('Error reading Supabase session:', err);
          clearAuthStorage();
          api.logout();
          if (isMounted) {
            setUser(null);
            setIsLoading(false);
          }
        }

        // Listen to live Supabase auth events
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            if (!isMounted) return;

            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
              if (session?.access_token) {
                const { data: { user: authUser } } = await supabase.auth.getUser(session.access_token);
                const cached = getStoredUser();
                if (cached?.email && authUser?.email && cached.email.trim().toLowerCase() !== authUser.email.trim().toLowerCase()) {
                  clearAuthStorage();
                }
                setStoredToken(session.access_token);
                try {
                  const sync = await api.syncSupabaseUser(session.access_token);
                  const activeEmail = authUser?.email || sync.user.email || '';
                  const activeUser: UserProfile = {
                    ...sync.user,
                    id: authUser?.id || sync.user.id,
                    email: activeEmail,
                    role: isAuthorizedAdmin(activeEmail) ? 'admin' : (sync.user.role === 'admin' ? 'admin' : 'learner')
                  };
                  setStoredUser(activeUser);
                  if (isMounted) setUser(activeUser);
                } catch {
                  if (authUser) {
                    const activeEmail = authUser.email || '';
                    const fallbackUser: UserProfile = {
                      id: authUser.id,
                      email: activeEmail,
                      displayName: authUser.user_metadata?.full_name || (authUser.email ? authUser.email.split('@')[0] : 'Learner'),
                      avatarUrl: authUser.user_metadata?.avatar_url,
                      learningLevel: 'Beginner',
                      goals: ['Speak English confidently'],
                      motherTongue: 'English',
                      learningLanguage: 'English',
                      preferredAILanguage: 'English',
                      scriptPreference: 'romanized',
                      conversationalStyle: 'natural',
                      locale: 'en-US',
                      currentModule: 'communication-mastery',
                      role: isAuthorizedAdmin(activeEmail) ? 'admin' : 'learner',
                      isOnboarded: false,
                      createdAt: authUser.created_at || new Date().toISOString(),
                      updatedAt: new Date().toISOString()
                    };
                    setStoredUser(fallbackUser);
                    if (isMounted) setUser(fallbackUser);
                  }
                }
              }
            } else if (event === 'SIGNED_OUT') {
              clearAuthStorage();
              api.logout();
              if (isMounted) setUser(null);
            }
          }
        );

        return () => {
          subscription.unsubscribe();
        };
      } else {
        // Fallback for non-Supabase or unconfigured local mode
        const token = getStoredToken();
        if (token) {
          try {
            const freshUser = await api.getMe();
            if (isMounted) setUser(freshUser);
          } catch {
            api.logout();
            if (isMounted) setUser(null);
          }
        } else {
          api.logout();
          if (isMounted) setUser(null);
        }
        if (isMounted) setIsLoading(false);
      }
    }

    initAuth();

    // Listen for OAuth message from popups if any
    const handleWindowMessage = async (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const token = event.data?.token;
        const refreshToken = event.data?.refreshToken;
        const incomingUser = event.data?.user;

        if (token) {
          setStoredToken(token);
          const supabase = getSupabase();
          if (supabase) {
            try {
              supabase.auth.setSession({
                access_token: token,
                refresh_token: refreshToken || ''
              }).catch(() => {});
            } catch {}
          }
        }

        if (incomingUser) {
          setStoredUser(incomingUser);
          if (isMounted) setUser(incomingUser);
        } else if (token) {
          try {
            const syncRes = await api.syncSupabaseUser(token);
            if (syncRes?.user) {
              setStoredUser(syncRes.user);
              if (isMounted) setUser(syncRes.user);
            }
          } catch (syncErr) {
            console.warn('[AuthContext] syncSupabaseUser warning in handleWindowMessage:', syncErr);
            const activeToken = token || getStoredToken();
            if (activeToken) {
              try {
                const fresh = await api.getMe();
                if (isMounted) setUser(fresh);
              } catch (e) {
                console.warn('[AuthContext] Fallback getMe error:', e);
              }
            }
          }
        } else {
          const activeToken = getStoredToken();
          if (activeToken) {
            try {
              const fresh = await api.getMe();
              if (isMounted) setUser(fresh);
            } catch (e) {
              console.warn('[AuthContext] getMe with existing token error:', e);
            }
          }
        }

        if (event.data?.journeyState) {
          window.dispatchEvent(new CustomEvent('journey:state-synced', { detail: event.data.journeyState }));
        }
      }
    };
    window.addEventListener('message', handleWindowMessage);

    const handleSessionExpired = () => {
      if (isMounted) {
        setUser(null);
        setIsLoading(false);
      }
      api.logout();
    };

    window.addEventListener('auth:session-expired', handleSessionExpired);

    return () => {
      isMounted = false;
      window.removeEventListener('message', handleWindowMessage);
      window.removeEventListener('auth:session-expired', handleSessionExpired);
    };
  }, []);

  const login = async (email: string, pass: string) => {
    setError(null);
    // Completely purge old cached user profile keys from localStorage
    clearAuthStorage();
    api.logout();

    const supabase = getSupabase();
    if (supabase) {
      try {
        const { session, error: sbError } = await sbSignInWithEmailPassword(email, pass);
        if (sbError || !session) {
          throw new Error(sbError || 'Invalid email or password.');
        }

        const { data: { user: authUser } } = await supabase.auth.getUser(session.access_token);
        setStoredToken(session.access_token);
        const syncResult = await api.syncSupabaseUser(session.access_token);

        const activeEmail = authUser?.email || session.user.email || email;
        // Always overwrite the user state strictly with the freshly authenticated Supabase session user
        const activeUser: UserProfile = {
          ...syncResult.user,
          id: authUser?.id || session.user.id,
          email: activeEmail,
          role: isAuthorizedAdmin(activeEmail) ? 'admin' : (syncResult.user.role === 'admin' ? 'admin' : 'learner')
        };

        setStoredUser(activeUser);
        setUser(activeUser);

        if (syncResult.journeyState) {
          window.dispatchEvent(new CustomEvent('journey:state-synced', { detail: syncResult.journeyState }));
        }
        return;
      } catch (err: any) {
        clearAuthStorage();
        api.logout();
        const actualError = err?.message || 'Invalid email or password.';
        setError(actualError);
        throw new Error(actualError);
      }
    }

    // Fallback if Supabase not configured
    try {
      const res = await api.login(email, pass);
      const activeEmail = res.user.email || email;
      const userWithRole: UserProfile = {
        ...res.user,
        role: isAuthorizedAdmin(activeEmail) ? 'admin' : (res.user.role === 'admin' ? 'admin' : 'learner')
      };
      setStoredUser(userWithRole);
      setUser(userWithRole);
    } catch (err: any) {
      clearAuthStorage();
      api.logout();
      setError(err.message || 'Login failed');
      throw err;
    }
  };

  const signup = async (email: string, pass: string, name: string): Promise<{ requiresEmailConfirmation: boolean }> => {
    setError(null);
    console.log('[AuthContext] signup invoked for email:', email);

    const supabase = getSupabase();
    if (supabase) {
      try {
        console.log('[AuthContext] Executing sbSignUpWithEmailPassword...');
        const { session, user: sbUser, error: sbError } = await sbSignUpWithEmailPassword(email, pass, name);
        if (sbError) {
          if (sbError.toLowerCase().includes('already registered')) {
            console.warn('[AuthContext] Registration notice: User is already registered with this email.');
          } else {
            console.error('[AuthContext] Supabase signup returned error:', sbError);
          }
          throw new Error(sbError);
        }
        if (session) {
          console.log('[AuthContext] Supabase session acquired. Syncing user with backend database...');
          setStoredToken(session.access_token);
          const activeEmail = session.user.email || email;
          try {
            const syncResult = await api.syncSupabaseUser(session.access_token);
            const activeUser: UserProfile = {
              ...syncResult.user,
              role: isAuthorizedAdmin(activeEmail) ? 'admin' : (syncResult.user.role === 'admin' ? 'admin' : 'learner')
            };
            setStoredUser(activeUser);
            setUser(activeUser);
          } catch (syncErr) {
            console.warn('[AuthContext] syncSupabaseUser warning, using local profile state:', syncErr);
            const activeUser: UserProfile = {
              id: session.user.id,
              email: activeEmail,
              displayName: name || (activeEmail ? activeEmail.split('@')[0] : 'Learner'),
              learningLevel: 'Beginner',
              goals: ['Speak English confidently', 'Improve conversations'],
              motherTongue: 'English',
              learningLanguage: 'English',
              preferredAILanguage: 'English',
              scriptPreference: 'romanized',
              conversationalStyle: 'natural',
              locale: 'en-US',
              currentModule: 'communication-mastery',
              role: isAuthorizedAdmin(activeEmail) ? 'admin' : 'learner',
              isOnboarded: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            setStoredUser(activeUser);
            setUser(activeUser);
          }
          return { requiresEmailConfirmation: false };
        } else if (sbUser) {
          console.log('[AuthContext] User created; email confirmation required.');
          return { requiresEmailConfirmation: true };
        }
        return { requiresEmailConfirmation: false };
      } catch (err: any) {
        const actualMessage = err?.message || 'Registration failed';
        if (actualMessage.toLowerCase().includes('already registered')) {
          console.warn('[AuthContext.signup] Handled registered user status:', actualMessage);
        } else {
          console.error('[AuthContext.signup] Caught error during Supabase signup:', err);
        }
        setError(actualMessage);
        throw new Error(actualMessage);
      }
    }

    // Fallback if Supabase not configured
    try {
      console.log('[AuthContext] Supabase not available, using fallback API register...');
      const res = await api.register(email, pass, name);
      const activeEmail = res.user.email || email;
      const userWithRole: UserProfile = {
        ...res.user,
        role: isAuthorizedAdmin(activeEmail) ? 'admin' : (res.user.role === 'admin' ? 'admin' : 'learner')
      };
      setStoredUser(userWithRole);
      setUser(userWithRole);
      return { requiresEmailConfirmation: false };
    } catch (err: any) {
      console.error('[AuthContext.signup] Caught error during fallback registration:', err);
      const actualMessage = err?.message || 'Registration failed';
      setError(actualMessage);
      throw new Error(actualMessage);
    }
  };

  let activeOAuthAbortFn: (() => void) | null = null;

  const cancelGoogleLogin = () => {
    if (activeOAuthAbortFn) {
      activeOAuthAbortFn();
      activeOAuthAbortFn = null;
    }
    clearError();
  };

  const loginWithGoogle = async (customRedirectUri?: string): Promise<void> => {
    setError(null);
    setPopupBlockedUrl(null);

    // Calculate center coordinates for the popup window
    const width = 520;
    const height = 660;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));

    // 1. Obtain the direct OAuth URL (synchronously to guarantee user gesture context)
    let targetUrl = getGoogleOAuthUrlSync(customRedirectUri);
    if (!targetUrl) {
      const res = await getGoogleOAuthUrl(customRedirectUri);
      targetUrl = res.url || '';
      if (!targetUrl) {
        const msg = res.error || 'Failed to initialize Google sign-in';
        setError(msg);
        throw new Error(msg);
      }
    }

    console.log('[AuthContext] loginWithGoogle opening popup to OAuth provider:', targetUrl);
    setPopupBlockedUrl(targetUrl);

    // 2. Open popup directly with the provider authorization URL (AI Studio iframe requirement)
    let popupWindow: Window | null = null;
    try {
      popupWindow = window.open(
        targetUrl,
        'google_oauth_popup',
        `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes,scrollbars=yes`
      );
    } catch (e) {
      console.warn('[AuthContext] Initial popup window.open exception:', e);
    }

    if (!popupWindow) {
      const blockedMsg = 'Popup was blocked by your browser. Please click "Sign in in new window" below to continue.';
      console.warn('[AuthContext]', blockedMsg);
      setError(blockedMsg);
      throw new Error('POPUP_BLOCKED');
    }

    try {
      popupWindow.focus();
    } catch {}

    // Clean up any previous stale callback token in localStorage
    try {
      localStorage.removeItem('supabase_oauth_completed');
    } catch {}

    // 3. Multi-channel listener for OAuth completion (postMessage, storage, BroadcastChannel, getSession)
    return new Promise<void>((resolve, reject) => {
      let isCompleted = false;
      let pollInterval: any = null;
      let bc: BroadcastChannel | null = null;
      let authSub: any = null;

      const cleanup = () => {
        if (pollInterval) clearInterval(pollInterval);
        window.removeEventListener('message', handlePopupMessage);
        window.removeEventListener('storage', handleStorageEvent);
        if (bc) {
          try { bc.close(); } catch {}
        }
        if (authSub) {
          try { authSub.unsubscribe(); } catch {}
        }
        activeOAuthAbortFn = null;
      };

      activeOAuthAbortFn = () => {
        if (isCompleted) return;
        isCompleted = true;
        cleanup();
        try {
          if (popupWindow && !popupWindow.closed) {
            popupWindow.close();
          }
        } catch {}
        reject(new Error('Sign-in cancelled'));
      };

      const handleAuthSuccess = async (token?: string, profile?: UserProfile, refreshToken?: string) => {
        if (isCompleted) return;
        isCompleted = true;
        cleanup();
        console.log('[AuthContext] Google OAuth sign-in successful!');

        try {
          if (popupWindow && !popupWindow.closed) {
            try { popupWindow.close(); } catch {}
          }
        } catch {}

        try {
          clearAuthStorage();
          api.logout();

          let activeToken = token;
          let authUser: any = null;
          const supabase = getSupabase();
          if (supabase) {
            if (activeToken) {
              try {
                await supabase.auth.setSession({
                  access_token: activeToken,
                  refresh_token: refreshToken || ''
                });
              } catch (e) {
                console.warn('[AuthContext] supabase setSession note:', e);
              }
              const { data } = await supabase.auth.getUser(activeToken);
              authUser = data?.user;
            } else {
              const { data: { session } } = await supabase.auth.getSession();
              if (session?.access_token) {
                activeToken = session.access_token;
                const { data } = await supabase.auth.getUser(activeToken);
                authUser = data?.user;
              }
            }
          }

          if (activeToken) {
            setStoredToken(activeToken);
          }

          let activeUser: UserProfile | null = null;
          if (activeToken) {
            try {
              const sync = await api.syncSupabaseUser(activeToken);
              const activeEmail = authUser?.email || sync.user.email || '';
              activeUser = {
                ...sync.user,
                id: authUser?.id || sync.user.id,
                email: activeEmail,
                role: isAuthorizedAdmin(activeEmail) ? 'admin' : (sync.user.role === 'admin' ? 'admin' : 'learner')
              };
            } catch (syncErr: any) {
              console.warn('[AuthContext] syncSupabaseUser fallback in handleAuthSuccess:', syncErr);
              const activeEmail = authUser?.email || profile?.email || '';
              if (activeEmail || authUser || profile) {
                const displayName = authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || profile?.displayName || (activeEmail ? activeEmail.split('@')[0] : 'Learner');
                const avatarUrl = authUser?.user_metadata?.avatar_url || authUser?.user_metadata?.picture || profile?.avatarUrl || '';
                activeUser = {
                  id: authUser?.id || profile?.id || 'usr-local',
                  email: activeEmail,
                  displayName,
                  avatarUrl,
                  learningLevel: profile?.learningLevel || 'Beginner',
                  goals: profile?.goals || ['Speak English confidently'],
                  motherTongue: profile?.motherTongue || 'English',
                  learningLanguage: profile?.learningLanguage || 'English',
                  preferredAILanguage: profile?.preferredAILanguage || 'English',
                  scriptPreference: profile?.scriptPreference || 'romanized',
                  conversationalStyle: profile?.conversationalStyle || 'natural',
                  locale: profile?.locale || 'en-US',
                  currentModule: profile?.currentModule || 'communication-mastery',
                  role: isAuthorizedAdmin(activeEmail) ? 'admin' : (profile?.role === 'admin' ? 'admin' : 'learner'),
                  isOnboarded: profile?.isOnboarded ?? false,
                  createdAt: profile?.createdAt || new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                };
              } else {
                throw syncErr;
              }
            }
          } else if (profile) {
            const activeEmail = authUser?.email || profile.email || '';
            activeUser = {
              ...profile,
              id: authUser?.id || profile.id,
              email: activeEmail,
              role: isAuthorizedAdmin(activeEmail) ? 'admin' : (profile.role === 'admin' ? 'admin' : 'learner')
            };
          }

          if (activeUser) {
            setStoredUser(activeUser);
            setUser(activeUser);
          }

          clearError();
          setPopupBlockedUrl(null);
          try { localStorage.removeItem('supabase_oauth_completed'); } catch {}
          resolve();
        } catch (err: any) {
          console.error('[AuthContext] Profile synchronization error after OAuth:', err);
          const syncErr = err?.message || 'Sign in succeeded, but failed to sync profile data.';
          setError(syncErr);
          reject(new Error(syncErr));
        }
      };

      const handleAuthError = (errMsg: string) => {
        if (isCompleted) return;
        isCompleted = true;
        cleanup();
        console.error('[AuthContext] Google OAuth sign-in error:', errMsg);

        try {
          if (popupWindow && !popupWindow.closed) {
            try { popupWindow.close(); } catch {}
          }
        } catch {}

        setError(errMsg);
        reject(new Error(errMsg));
      };

      // Channel 1: postMessage from callback window
      const handlePopupMessage = (event: MessageEvent) => {
        if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
          handleAuthSuccess(event.data.token, event.data.user, event.data.refreshToken);
        } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
          handleAuthError(event.data.error || 'Authentication failed');
        }
      };
      window.addEventListener('message', handlePopupMessage);

      // Channel 2: localStorage cross-window synchronization (unaffected by COOP window decoupling)
      const handleStorageEvent = (event: StorageEvent) => {
        if (event.key === 'supabase_oauth_completed' && event.newValue) {
          try {
            const parsed = JSON.parse(event.newValue);
            if (parsed.type === 'OAUTH_AUTH_SUCCESS') {
              handleAuthSuccess(parsed.token, parsed.user, parsed.refreshToken);
            } else if (parsed.type === 'OAUTH_AUTH_ERROR') {
              handleAuthError(parsed.error || 'Authentication failed');
            }
          } catch (e) {
            console.error('[AuthContext] Failed to parse storage event:', e);
          }
        }
      };
      window.addEventListener('storage', handleStorageEvent);

      // Channel 3: BroadcastChannel across tabs/windows
      try {
        bc = new BroadcastChannel('supabase_oauth_channel');
        bc.onmessage = (event) => {
          if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
            handleAuthSuccess(event.data.token, event.data.user, event.data.refreshToken);
          } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
            handleAuthError(event.data.error || 'Authentication failed');
          }
        };
      } catch {}

      // Channel 4: Supabase auth state change listener
      const supabase = getSupabase();
      if (supabase) {
        try {
          const { data } = supabase.auth.onAuthStateChange((_event, currentSession) => {
            if (currentSession?.access_token && !isCompleted) {
              handleAuthSuccess(currentSession.access_token);
            }
          });
          authSub = data?.subscription;
        } catch {}
      }

      // Channel 5: Polling fallback for storage and active session
      pollInterval = setInterval(async () => {
        if (isCompleted) return;

        // Check if session was completed in localStorage
        try {
          const storedEvent = localStorage.getItem('supabase_oauth_completed');
          if (storedEvent) {
            const parsed = JSON.parse(storedEvent);
            if (parsed.type === 'OAUTH_AUTH_SUCCESS') {
              handleAuthSuccess(parsed.token, parsed.user, parsed.refreshToken);
              return;
            } else if (parsed.type === 'OAUTH_AUTH_ERROR') {
              handleAuthError(parsed.error);
              return;
            }
          }
        } catch {}

        // Check Supabase session directly
        if (supabase) {
          try {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.access_token) {
              handleAuthSuccess(session.access_token);
              return;
            }
          } catch {}
        }
      }, 700);

      // Safety timeout after 10 minutes (gives user plenty of time for 2FA / account selection)
      setTimeout(() => {
        if (!isCompleted) {
          console.warn('[AuthContext] Google OAuth sign-in timed out.');
          handleAuthError('Sign-in timed out. Please try again or use the direct sign-in button.');
        }
      }, 10 * 60 * 1000);
    });
  };

  const logout = async (targetRedirect?: string) => {
    try {
      const supabase = getSupabase();
      if (supabase) {
        await supabase.auth.signOut({ scope: 'global' });
      }
      await signOutSupabase();
    } catch (e) {
      console.warn('Sign out error:', e);
    }

    // Clear all Supabase internal session keys from localStorage & sessionStorage
    try {
      if (typeof localStorage !== 'undefined') {
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith('sb-') || key.startsWith('cm_')) {
            localStorage.removeItem(key);
          }
        });
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.clear();
      }
    } catch (e) {
      console.warn('Error clearing storage on logout:', e);
    }

    clearAuthStorage();
    api.logout();
    setUser(null);

    // Redirect directly to /login with clean state
    if (typeof window !== 'undefined') {
      const dest = typeof targetRedirect === 'string' ? targetRedirect : '/login';
      window.location.href = dest;
    }
  };

  const syncSessionToken = async (token: string): Promise<UserProfile> => {
    // 1. Completely purge old cached user profile keys from localStorage
    clearAuthStorage();
    setStoredToken(token);

    const supabase = getSupabase();
    let authUser: any = null;
    let authUserEmail: string | null = null;
    let authUserId: string | null = null;
    if (supabase) {
      try {
        const { data } = await supabase.auth.getUser(token);
        if (data?.user) {
          authUser = data.user;
          authUserEmail = authUser.email || null;
          authUserId = authUser.id;
        }
      } catch (err) {
        console.warn('Error fetching Supabase auth user in syncSessionToken:', err);
      }
    }

    let activeUser: UserProfile;
    try {
      const syncRes = await api.syncSupabaseUser(token);
      const activeEmail = authUserEmail || syncRes.user.email || '';
      // Always overwrite the user state strictly with the freshly authenticated Supabase session user
      activeUser = {
        ...syncRes.user,
        id: authUserId || syncRes.user.id,
        email: activeEmail,
        role: isAuthorizedAdmin(activeEmail) ? 'admin' : (syncRes.user.role === 'admin' ? 'admin' : 'learner')
      };

      if (syncRes.journeyState) {
        window.dispatchEvent(new CustomEvent('journey:state-synced', { detail: syncRes.journeyState }));
      }
    } catch (syncErr) {
      console.warn('[AuthContext] syncSupabaseUser fallback in syncSessionToken:', syncErr);
      const activeEmail = authUserEmail || '';
      const displayName = authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || (activeEmail ? activeEmail.split('@')[0] : 'Learner');
      const avatarUrl = authUser?.user_metadata?.avatar_url || authUser?.user_metadata?.picture || '';
      activeUser = {
        id: authUserId || `usr-${Date.now()}`,
        email: activeEmail,
        displayName,
        avatarUrl,
        learningLevel: 'Beginner',
        goals: ['Speak English confidently'],
        motherTongue: 'English',
        learningLanguage: 'English',
        preferredAILanguage: 'English',
        scriptPreference: 'romanized',
        conversationalStyle: 'natural',
        locale: 'en-US',
        currentModule: 'communication-mastery',
        role: isAuthorizedAdmin(activeEmail) ? 'admin' : 'learner',
        isOnboarded: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    }

    setStoredUser(activeUser);
    setUser(activeUser);
    return activeUser;
  };

  const continueAsGuest = () => {
    const guestUser: UserProfile = {
      id: 'guest-user',
      email: 'guest@learner.internal',
      displayName: 'Guest Learner',
      learningLevel: 'Beginner',
      goals: ['Speak English confidently', 'Improve conversations'],
      motherTongue: 'English',
      learningLanguage: 'English',
      preferredAILanguage: 'English',
      scriptPreference: 'romanized',
      conversationalStyle: 'natural',
      role: 'learner',
      isOnboarded: true,
      isGuest: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setUser(guestUser);
    setStoredUser(guestUser);
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    try {
      const updated = await api.updateProfile(updates);
      setUser(updated);
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
      throw err;
    }
  };

  const completeOnboarding = async (
    levelOrPayload: LearningLevel | import('../types').OnboardingPayload,
    goals?: CommunicationGoal[],
    motherTongue?: string,
    learningLanguage?: string,
    preferredAILanguage?: string,
    scriptPreference?: import('../types').ScriptPreference,
    conversationalStyle?: import('../types').ConversationalStyle
  ) => {
    if (typeof levelOrPayload === 'object' && levelOrPayload !== null) {
      await updateProfile({
        learningLevel: levelOrPayload.learningLevel || 'Intermediate',
        goals: levelOrPayload.goals || ['Structure thoughts clearly'],
        motherTongue: levelOrPayload.motherTongue || 'Telugu',
        learningLanguage: levelOrPayload.learningLanguage || 'English',
        preferredAILanguage: levelOrPayload.preferredAILanguage || 'Telugu (Tenglish)',
        scriptPreference: levelOrPayload.scriptPreference || 'romanized',
        conversationalStyle: levelOrPayload.conversationalStyle || 'natural',
        isOnboarded: true
      });
      return;
    }

    const finalLevel: LearningLevel = typeof levelOrPayload === 'string' ? levelOrPayload : 'Intermediate';
    await updateProfile({
      learningLevel: finalLevel,
      goals: goals || ['Structure thoughts clearly'],
      motherTongue: motherTongue || 'Telugu',
      learningLanguage: learningLanguage || 'English',
      preferredAILanguage: preferredAILanguage || motherTongue || 'Telugu (Tenglish)',
      scriptPreference: scriptPreference || 'romanized',
      conversationalStyle: conversationalStyle || 'natural',
      isOnboarded: true
    });
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        isSupabaseConfigured: isConfigured,
        popupBlockedUrl,
        clearPopupBlockedUrl,
        redirectToGoogleAuth,
        login,
        signup,
        loginWithGoogle,
        cancelGoogleLogin,
        logout,
        updateProfile,
        completeOnboarding,
        clearError,
        syncSessionToken,
        continueAsGuest
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
