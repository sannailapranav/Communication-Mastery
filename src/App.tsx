import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserSettingsProvider } from './context/UserSettingsContext';
import { ProgressProvider } from './context/ProgressContext';
import { JourneyProvider } from './context/JourneyContext';
import { GameHUD } from './components/common/GameHUD';
import { Navbar } from './components/common/Navbar';
import { AchievementToast } from './components/common/AchievementToast';
import { LandingPage } from './components/landing/LandingPage';
import { LoginPage } from './components/auth/LoginPage';
import { SignupPage } from './components/auth/SignupPage';
import { OnboardingFlow } from './components/auth/OnboardingFlow';
import { AuthCallback } from './components/auth/AuthCallback';
import { HomeDashboard } from './components/home/HomeDashboard';
import { JourneyMap } from './components/journey/JourneyMap';
import { AdminProvider } from './context/AdminContext';
import { isAuthorizedAdmin } from './config/admin';
import { ENABLE_SAKSHI_AI } from './config/features';
import { getSupabase } from './services/supabase';
import { getStoredUser } from './services/api';

// Progressive Loading: Resilient Lazy load heavy components with automatic retry
function lazyWithRetry<T extends React.ComponentType<any>>(
  componentImport: () => Promise<any>,
  namedExport?: string,
  retries = 2,
  interval = 500
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    for (let i = 0; i <= retries; i++) {
      try {
        const module = await componentImport();
        if (namedExport && module[namedExport]) {
          return { default: module[namedExport] };
        }
        if (module.default) {
          return { default: module.default };
        }
        return { default: module };
      } catch (error) {
        if (i === retries) {
          console.error(`Failed to load module after ${retries + 1} attempts:`, error);
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, interval * (i + 1)));
      }
    }
    throw new Error('Module import failed');
  });
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class LazyErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.warn('Lazy import error boundary caught error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex-1 flex flex-col items-center justify-center p-8 min-h-[300px] text-center space-y-4">
            <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold text-lg">
              !
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Failed to load component
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm">
                A connection or update error occurred while loading this view.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer shadow-xs transition-colors"
            >
              Retry Loading
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}

const NormalAIExperience = lazyWithRetry(() => import('./components/normal_ai/NormalAIExperience'), 'NormalAIExperience');
const MasteryLessonPlayer = lazyWithRetry(() => import('./components/journey/MasteryLessonPlayer'), 'MasteryLessonPlayer');
const AdminDashboard = lazyWithRetry(() => import('./components/admin/AdminDashboard'), 'AdminDashboard');
const CurriculumOverview = lazyWithRetry(() => import('./components/learn/CurriculumOverview'), 'CurriculumOverview');
const FrameworksLibrary = lazyWithRetry(() => import('./components/frameworks/FrameworksLibrary'), 'FrameworksLibrary');
const PracticeArena = lazyWithRetry(() => import('./components/practice/PracticeArena'), 'PracticeArena');
const ProgressView = lazyWithRetry(() => import('./components/progress/ProgressView'), 'ProgressView');
const ProfileSettingsView = lazyWithRetry(() => import('./components/profile/ProfileSettingsView'), 'ProfileSettingsView');
const GameProfileModal = lazyWithRetry(() => import('./components/profile/GameProfileModal'), 'GameProfileModal');
const TransformationApp = lazyWithRetry(() => import('./components/transformation/TransformationApp'), 'TransformationApp');

// Background prefetch for secondary heavy modules during idle time
if (typeof window !== 'undefined') {
  const idlePrefetch = () => {
    try {
      import('./components/normal_ai/NormalAIExperience').catch(() => {});
      import('./components/journey/MasteryLessonPlayer').catch(() => {});
    } catch {
      // Ignore prefetch failures
    }
  };
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(idlePrefetch, { timeout: 3000 });
  } else {
    setTimeout(idlePrefetch, 1500);
  }
}

function RouteLoadingFallback() {
  return (
    <div className="flex-1 flex items-center justify-center p-12 min-h-[250px]">
      <div className="w-5 h-5 border-2 border-zinc-300 dark:border-slate-700 border-t-zinc-800 dark:border-t-slate-200 rounded-full animate-spin" />
    </div>
  );
}

function parseUrlRoute(): { tab: string; levelId: number | null } {
  if (typeof window === 'undefined') return { tab: 'journey', levelId: null };

  const pathname = window.location.pathname;
  const searchParams = new URLSearchParams(window.location.search);

  // 1. Check for /practice/:levelId, /journey/:levelId, /level/:levelId
  const levelMatch = pathname.match(/^\/(?:practice|journey|level)\/(\d+)/i) || searchParams.get('level') || searchParams.get('practice');
  if (levelMatch) {
    const rawId = typeof levelMatch === 'string' ? levelMatch : levelMatch[1];
    const parsedId = parseInt(rawId, 10);
    if (!isNaN(parsedId) && parsedId >= 1 && parsedId <= 75) {
      return { tab: 'journey', levelId: parsedId };
    }
  }

  // 2. Check for explicit tab names in pathname
  const tabMatch = pathname.match(/^\/([a-zA-Z0-9_-]+)/i);
  if (tabMatch) {
    const rawMatchedTab = tabMatch[1].toLowerCase();
    const matchedTab = rawMatchedTab === 'warlog' ? 'transformation' : rawMatchedTab;
    const validTabs = [
      'journey',
      'transformation',
      'home',
      'learn',
      'frameworks',
      'practice',
      'progress',
      'profile',
      'admin',
      ...(ENABLE_SAKSHI_AI ? ['normal-ai'] : []),
      'login',
      'signup',
      'landing'
    ];
    if (validTabs.includes(matchedTab)) {
      return { tab: matchedTab, levelId: null };
    }
  }

  return { tab: 'journey', levelId: null };
}

function AppContent() {
  const { user, isLoading, logout } = useAuth();
  const initialRoute = React.useMemo(() => parseUrlRoute(), []);
  const [currentTab, setCurrentTab] = useState<string>(initialRoute.tab);
  const [activeJourneyLevel, setActiveJourneyLevel] = useState<number | null>(initialRoute.levelId);
  const [targetLessonId, setTargetLessonId] = useState<string | undefined>(undefined);
  const [practicePrefill, setPracticePrefill] = useState<{ prompt?: string; framework?: string; levelNumber?: number }>({});
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [authEmailPrefill, setAuthEmailPrefill] = useState<string>('');
  const [pendingAiRoleplayPrompt, setPendingAiRoleplayPrompt] = useState<string | null>(null);

  // Router-safe URL navigation and history update
  const navigateTo = React.useCallback((tab: string, levelId: number | null = null, replace: boolean = false) => {
    setCurrentTab(tab);
    setActiveJourneyLevel(levelId);

    if (typeof window !== 'undefined') {
      let targetPath = '/';
      if (tab === 'journey') {
        targetPath = levelId ? `/practice/${levelId}` : '/journey';
      } else if (tab === 'home') {
        targetPath = '/home';
      } else {
        targetPath = `/${tab}`;
      }

      if (replace) {
        window.history.replaceState({ tab, levelId }, document.title, targetPath);
      } else {
        window.history.pushState({ tab, levelId }, document.title, targetPath);
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handlePracticeLessonWithAI = React.useCallback((prompt: string) => {
    if (!ENABLE_SAKSHI_AI) return;
    setPendingAiRoleplayPrompt(prompt);
    navigateTo('normal-ai', null);
  }, [navigateTo]);

  // Listen for browser back / forward button changes
  React.useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (e.state && typeof e.state.tab === 'string') {
        setCurrentTab(e.state.tab);
        setActiveJourneyLevel(e.state.levelId ?? null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const route = parseUrlRoute();
      setCurrentTab(route.tab);
      setActiveJourneyLevel(route.levelId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Check if we are handling an OAuth callback from Supabase/Google
  const isCallbackUrl =
    window.location.pathname.includes('/auth/callback') ||
    window.location.search.includes('code=') ||
    window.location.hash.includes('access_token=') ||
    (window.location.search.includes('error=') && !window.location.pathname.includes('/api'));

  // Multi-source Admin check strictly for sannailapranav3@gmail.com
  const [supabaseAdminEmail, setSupabaseAdminEmail] = useState<string | null>(null);

  React.useEffect(() => {
    const checkDirectSession = async () => {
      try {
        const supabase = getSupabase();
        if (supabase) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user?.email) {
            setSupabaseAdminEmail(session.user.email);
          }
        }
      } catch (err) {
        console.warn('Error querying Supabase session in App:', err);
      }
    };
    checkDirectSession();
  }, []);

  const cachedUser = typeof window !== 'undefined' ? getStoredUser() : null;
  const adminCheckEmail = (user?.email || supabaseAdminEmail || cachedUser?.email || '').trim().toLowerCase();
  const isAdmin = Boolean(
    user &&
    !user.isGuest &&
    (
      user.role === 'admin' ||
      adminCheckEmail === 'sannailapranav3@gmail.com' ||
      isAuthorizedAdmin(adminCheckEmail)
    )
  );

  // If learner is on /admin route or disabled normal-ai tab, redirect back to journey
  React.useEffect(() => {
    if (user && !isAdmin && currentTab === 'admin') {
      navigateTo('journey', null, true);
    } else if (user && !ENABLE_SAKSHI_AI && currentTab === 'normal-ai') {
      navigateTo('journey', null, true);
    }
  }, [user, isAdmin, currentTab, navigateTo]);

  // Keep admin URL clean at /admin when admin is active
  React.useEffect(() => {
    if (isAdmin && typeof window !== 'undefined' && window.location.pathname !== '/admin') {
      window.history.replaceState({ tab: 'admin' }, document.title, '/admin');
    }
  }, [isAdmin]);

  // Redirect authenticated user away from public/auth screens
  React.useEffect(() => {
    if (user && (currentTab === 'login' || currentTab === 'signup' || currentTab === 'landing')) {
      if (isAdmin) {
        setCurrentTab('admin');
        if (typeof window !== 'undefined') {
          window.history.replaceState({ tab: 'admin' }, document.title, '/admin');
        }
      } else {
        const route = parseUrlRoute();
        if (route.tab !== 'login' && route.tab !== 'signup' && route.tab !== 'landing' && route.tab !== 'admin') {
          setCurrentTab(route.tab);
          setActiveJourneyLevel(route.levelId);
        } else {
          navigateTo('journey', null, true);
        }
      }
    }
  }, [user, currentTab, isAdmin, navigateTo]);

  if (isCallbackUrl) {
    return (
      <AuthCallback
        onSuccess={(_isNewUser) => {
          // Authentication state in AuthContext handles redirection to admin or journey
        }}
        onError={(err) => {
          console.warn('OAuth callback error:', err);
          setCurrentTab('login');
        }}
        onBackToLogin={() => {
          window.history.replaceState({}, document.title, '/');
          setCurrentTab('login');
        }}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] dark:bg-slate-950 flex items-center justify-center text-zinc-800 dark:text-slate-100 transition-colors duration-200">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 dark:bg-slate-100 text-white dark:text-slate-950 font-display font-bold text-base shadow-sm">
            IN
          </div>
          <span className="text-xs font-mono font-medium tracking-wider text-zinc-500 dark:text-slate-400 uppercase">
            Loading Infirien...
          </span>
        </div>
      </div>
    );
  }

  // Not logged in view: single common sign-in / signup page for all users
  if (!user) {
    if (currentTab === 'admin') {
      return (
        <LoginPage
          initialEmail={authEmailPrefill}
          alertMessage="Please sign in with your administrator account."
          onSuccess={() => {
            // AuthContext updates user state and mounts AdminDashboard
          }}
          onSwitchToSignup={(email) => {
            if (email) setAuthEmailPrefill(email);
            setCurrentTab('signup');
          }}
          onBackToLanding={() => {
            navigateTo('landing', null);
          }}
        />
      );
    }

    if (currentTab === 'login') {
      return (
        <LoginPage
          initialEmail={authEmailPrefill}
          onSuccess={() => {
            // Handled automatically by auth state
          }}
          onSwitchToSignup={(email) => {
            if (email) setAuthEmailPrefill(email);
            setCurrentTab('signup');
          }}
          onBackToLanding={() => setCurrentTab('landing')}
        />
      );
    }
    if (currentTab === 'signup') {
      return (
        <SignupPage
          initialEmail={authEmailPrefill}
          onSuccess={() => {
            // Handled automatically by auth state
          }}
          onSwitchToLogin={(email) => {
            if (email) setAuthEmailPrefill(email);
            setCurrentTab('login');
          }}
          onBackToLanding={() => setCurrentTab('landing')}
        />
      );
    }
    if (currentTab === 'frameworks') {
      return (
        <div className="min-h-screen bg-[#f8f9fa] dark:bg-slate-950 flex flex-col text-zinc-900 dark:text-slate-100 transition-colors duration-200">
          <Navbar currentTab={currentTab} onNavigate={(tab) => setCurrentTab(tab)} />
          <main className="flex-1">
            <LazyErrorBoundary>
              <React.Suspense fallback={<RouteLoadingFallback />}>
                <FrameworksLibrary
                  onPracticeFramework={(_fw, prompt) => {
                    setPracticePrefill({ prompt });
                    setCurrentTab('login');
                  }}
                />
              </React.Suspense>
            </LazyErrorBoundary>
          </main>
        </div>
      );
    }

    // Default public landing page
    return (
      <div className="min-h-screen bg-[#f8f9fa] dark:bg-slate-950 flex flex-col text-zinc-900 dark:text-slate-100 transition-colors duration-200">
        <Navbar currentTab={currentTab} onNavigate={(tab) => setCurrentTab(tab)} />
        <main className="flex-1">
          <LandingPage
            onStartLearning={() => setCurrentTab('signup')}
            onSignIn={() => setCurrentTab('login')}
            onExploreFrameworks={() => setCurrentTab('frameworks')}
          />
        </main>
      </div>
    );
  }

  // =========================================================================
  // 1. STRICT ADMIN BIFURCATION:
  // If the authenticated user is an administrator (sannailapranav3@gmail.com / role: 'admin'),
  // automatically and exclusively mount ONLY <AdminDashboard /> as the full-screen view.
  // GameHUD, Navbar, Bottom Navigation, Level Player, and Journey Map are never rendered.
  // =========================================================================
  if (isAdmin) {
    return (
      <LazyErrorBoundary>
        <React.Suspense fallback={<RouteLoadingFallback />}>
          <AdminDashboard
            onSignOut={async () => {
              await logout('/login');
              setCurrentTab('login');
              if (typeof window !== 'undefined') {
                window.history.replaceState({ tab: 'login' }, document.title, '/login');
              }
            }}
          />
        </React.Suspense>
      </LazyErrorBoundary>
    );
  }

  // =========================================================================
  // 2. STRICT LEARNER APP:
  // For all other users (role: 'learner'), mount strictly the normal Learner App.
  // Zero admin controls, zero admin toggles, zero admin links anywhere in their UI.
  // =========================================================================
  if (!user.isOnboarded) {
    return (
      <OnboardingFlow
        onComplete={() => {
          setCurrentTab('journey');
        }}
      />
    );
  }

  // Normal AI Screen when requested via tab
  if (currentTab === 'normal-ai') {
    if (!ENABLE_SAKSHI_AI) {
      return null;
    }
    return (
      <div className="sakshi-ai-theme-scope min-h-screen bg-[#f8f9fa] dark:bg-[#0b1120] transition-colors duration-200">
        <LazyErrorBoundary>
          <React.Suspense fallback={<RouteLoadingFallback />}>
            <NormalAIExperience
              onOpenCommunicationMastery={() => {
                navigateTo('journey', null);
              }}
              initialAutoSendPrompt={pendingAiRoleplayPrompt}
              onInitialAutoSendConsumed={() => setPendingAiRoleplayPrompt(null)}
            />
          </React.Suspense>
        </LazyErrorBoundary>
      </div>
    );
  }

  // Dedicated standalone TRANSFORMATION app-within-an-app shell (hides Infirien header & bottom bar)
  // Strictly isolated in pure black & white monochrome regardless of Infirien theme
  if (currentTab === 'transformation') {
    return (
      <div data-realm="transformation" className="min-h-screen bg-[#000000] text-[#FFFFFF]">
        <LazyErrorBoundary>
          <React.Suspense fallback={<RouteLoadingFallback />}>
            <TransformationApp
              onBackToInfirien={() => {
                navigateTo('journey', null);
              }}
              onSetupWithSakshi={ENABLE_SAKSHI_AI ? handlePracticeLessonWithAI : undefined}
            />
          </React.Suspense>
        </LazyErrorBoundary>
      </div>
    );
  }

  // Fallback protection: non-admin attempting to access admin route (redirect handled in useEffect)
  if (currentTab === 'admin') {
    return null;
  }

  // Main Learning & Curriculum Workspace
  return (
    <div className="min-h-screen bg-[#f8f9fa] dark:bg-slate-950 flex flex-col text-zinc-900 dark:text-slate-100 selection:bg-zinc-200 dark:selection:bg-slate-800 transition-colors duration-200">
      {/* Game HUD */}
      <GameHUD
        currentView={currentTab}
        onNavigate={(tab) => {
          navigateTo(tab, null);
        }}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <main className="flex-1 pb-24 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full pt-4 sm:pt-6">
        <LazyErrorBoundary>
          <React.Suspense fallback={<RouteLoadingFallback />}>
          {currentTab === 'journey' && (
            activeJourneyLevel ? (
              <MasteryLessonPlayer
                key={`mastery-level-${activeJourneyLevel}`}
                levelNumber={activeJourneyLevel}
                onBackToMap={() => navigateTo('journey', null)}
                onAdvanceToNextLevel={(next) => navigateTo('journey', next)}
                onPracticeWithAI={ENABLE_SAKSHI_AI ? handlePracticeLessonWithAI : undefined}
              />
            ) : (
              <JourneyMap
                onSelectLevel={(lvl) => navigateTo('journey', lvl)}
              />
            )
          )}

          {currentTab === 'home' && (
            <HomeDashboard
              onNavigate={(tab, lessonId) => {
                navigateTo(tab, lessonId ? Number(lessonId) : null);
              }}
            />
          )}

          {currentTab === 'learn' && (
            <CurriculumOverview
              initialLessonId={targetLessonId}
              onGoToPractice={(exercisePrompt, levelNumber) => {
                const targetLvl = levelNumber || 1;
                if (exercisePrompt) {
                  setPracticePrefill({ prompt: exercisePrompt, levelNumber: targetLvl });
                } else {
                  setPracticePrefill({ levelNumber: targetLvl });
                }
                navigateTo('practice', targetLvl);
              }}
            />
          )}

          {currentTab === 'frameworks' && (
            <FrameworksLibrary
              onPracticeFramework={(frameworkName, promptText) => {
                setPracticePrefill({ framework: frameworkName, prompt: promptText });
                navigateTo('practice', null);
              }}
            />
          )}

          {currentTab === 'practice' && (
            practicePrefill.levelNumber ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                  <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 font-medium">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-mono font-bold text-[11px] border border-amber-500/20">
                      Level {practicePrefill.levelNumber}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">Practice Tab:</span>
                    <span>6-Exercise Tap Practice</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPracticePrefill({});
                      navigateTo('practice', null);
                    }}
                    className="text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 underline cursor-pointer"
                  >
                    ← Return to Freeform Practice Scenarios
                  </button>
                </div>

                <MasteryLessonPlayer
                  key={`practice-mandatory-${practicePrefill.levelNumber}`}
                  levelNumber={practicePrefill.levelNumber}
                  onBackToMap={() => {
                    setPracticePrefill({});
                    navigateTo('practice', null);
                  }}
                  onAdvanceToNextLevel={(next) => {
                    setPracticePrefill((prev) => ({ ...prev, levelNumber: next }));
                    navigateTo('practice', next);
                  }}
                  onPracticeWithAI={ENABLE_SAKSHI_AI ? handlePracticeLessonWithAI : undefined}
                />
              </div>
            ) : (
              <PracticeArena
                initialPrompt={practicePrefill.prompt}
                initialFramework={practicePrefill.framework}
                onLaunchMandatoryExercises={(lvl) => {
                  setPracticePrefill({ levelNumber: lvl || 1 });
                  navigateTo('practice', lvl || 1);
                }}
              />
            )
          )}

          {currentTab === 'progress' && <ProgressView />}

          {currentTab === 'profile' && (
            <ProfileSettingsView
              onSelectLevel={(lvl) => navigateTo('journey', lvl)}
              onNavigate={(tab) => navigateTo(tab, null)}
            />
          )}
        </React.Suspense>
        </LazyErrorBoundary>
      </main>

      {/* Game Profile & Achievements Modal */}
      {isProfileModalOpen && (
        <React.Suspense fallback={null}>
          <GameProfileModal
            isOpen={isProfileModalOpen}
            onClose={() => setIsProfileModalOpen(false)}
            onSelectLevel={(lvl) => {
              setIsProfileModalOpen(false);
              navigateTo('journey', lvl);
            }}
          />
        </React.Suspense>
      )}

      <AchievementToast />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <UserSettingsProvider>
        <ProgressProvider>
          <JourneyProvider>
            <AdminProvider>
              <AppContent />
            </AdminProvider>
          </JourneyProvider>
        </ProgressProvider>
      </UserSettingsProvider>
    </AuthProvider>
  );
}
