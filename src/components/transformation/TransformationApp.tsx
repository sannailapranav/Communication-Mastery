import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Languages,
  Loader2,
  CheckCircle2,
  XCircle,
  Eye,
  ShieldCheck,
  LayoutGrid,
  BookOpen,
  FileText,
  User
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { sound } from '../../services/soundEngine';
import { WitnessEyeCanvas } from './WitnessEyeCanvas';
import { Sector1Board } from './Sector1Board';
import { TransformationProfile } from './TransformationProfile';
import { Sector1BoardData, loadSector1Board } from './sector1Storage';
import {
  TransformationTranslationProvider,
  useTransformationTranslation
} from './transformationI18n';

interface TransformationAppProps {
  onBackToInfirien: () => void;
  onSetupWithSakshi?: (prompt: string) => void;
}

type TransformationTabId = 'sector1' | 'sector2' | 'warlog' | 'profile';

const VISITOR_ID_STORAGE_KEY = 'infirien_transformation_visitor_id_v1';
const LEGACY_FAKE_COUNT_KEY = 'infirien_transformation_seeker_count_v1';

const SAKSHI_SETUP_PROMPT =
  'Help me set up my Sector 1 Action Board and WARLOG from scratch. Ask me 2 quick questions about my daily life, then help me design my first 3 numbered Sector 1 sticky-note tasks with clear destinations, start/end dates, and simple rules so I can begin today.';

const GATE_MANIFESTO_CARDS = [
  {
    number: '01',
    title: 'Why This Realm Exists',
    body: 'Not for casual browsing—exclusively for those genuinely determined to confront their own excuses and transform from within.'
  },
  {
    number: '02',
    title: 'What You Will Discover & Learn',
    body: 'How to catch irrational excuses in real time, separate facts from emotional interpretations, and turn knowledge into daily action.'
  },
  {
    number: '03',
    title: 'How a Follower Lives & Acts',
    body: 'Practice absolute self-honesty, examine every failure without shame or excuses, never fake victories, and keep evolving for life.'
  }
];

const GATE_PREFETCH_STRINGS = [
  'Back to Infirien',
  'Translate',
  'English',
  'Checking real seeker count…',
  'seeker committed',
  'seekers committed',
  'Your personal journey and logs are 100% private—nobody watches your progress; only the true count of unique committed seekers is shown.',
  'Sākṣi · The Calm Witness · For Serious Seekers Only',
  'TRANSFORMATION',
  'A private sanctuary of Sector 1, Sector 2, and WARLOG—built for those ready to stop making excuses and change from within.',
  ...GATE_MANIFESTO_CARDS.flatMap((c) => [c.title, c.body]),
  'I WILL TRANSFORM MYSELF BY FOLLOWING THE PRESCRIBED RULES AND REGULATIONS',
  'You have already taken this commitment (counted once). Tap above to enter your Transformation Workspace.'
];

const CALM_SECTOR2 = {
  eyebrow: 'Sector 2 · Wisdom Book',
  title: 'Your Pocket Wisdom Notebook',
  whatItIsBody:
    'Capture practical lessons from books and everyday life, and anchor every insight to one real situation where you will apply it.',
  formatParts: [
    {
      number: '01',
      title: 'The Principle Learned',
      body: 'Write the lesson in 1–2 plain sentences in your own words.'
    },
    {
      number: '02',
      title: 'Exact Situation to Apply It',
      body: 'Name the exact place, person, or trigger where you will practice it.'
    }
  ],
  examplesHeading: 'Everyday Examples',
  examples: [
    {
      source: 'Life Observation',
      principle: 'Replying fast in anger grows the fire; a 5-second pause protects my peace.',
      application: 'At dinner tonight, take one slow breath before answering any criticism.'
    },
    {
      source: 'Book Lesson',
      principle: 'Environment beats willpower—what sits in front of me shapes my first habit.',
      application: 'Leave my notebook on the desk and charge my phone outside the bedroom.'
    }
  ],
  coreRuleLabel: 'Core Rule',
  coreRuleQuote: 'Knowledge collected without real-life action is useless.'
};

const CALM_WARLOG = {
  eyebrow: 'WARLOG · Truth Mirror',
  title: 'Unfiltered Evidence of Your Mind',
  isNotHeading: 'What WARLOG Is NOT',
  isNotBody:
    'Not a routine diary ("woke at 7, ate, worked"). Routine lists hide how your mind actually behaves.',
  isHeading: 'What WARLOG Is',
  isBody:
    'An honest log of real decisions, emotional triggers, caught excuses, and repeating patterns—without ego or self-hate.',
  entriesHeading: '3 Sample Entries',
  entries: [
    {
      number: '01',
      title: 'Catching an Excuse',
      sample:
        '"Claimed I was too tired to read, then scrolled 45 minutes. Truth: I was avoiding mild boredom."',
      takeaway: 'Name the excuse plainly the moment you see it.'
    },
    {
      number: '02',
      title: 'Noticing a Trigger',
      sample:
        '"Friend interrupted me twice; chest felt hot. Noticed the urge to snap, paused 4 seconds, spoke calmly."',
      takeaway: 'Log the feeling as data, never as a command.'
    },
    {
      number: '03',
      title: 'Tracing a Failure',
      sample:
        '"Marked Sector 1 #1 FAILED. Phone was by my pillow at 11 PM. Fix: charge it in the living room."',
      takeaway: 'Fix the real trigger and update Sector 1.'
    }
  ],
  rulesHeading: 'The 10 Rules of WARLOG',
  rulesIntro: 'Ten quiet principles to keep steady every time you open your log.',
  rules: [
    { number: '01', title: 'Absolute Honesty', body: 'Never lie or disguise a failure.' },
    { number: '02', title: "Observe, Don't Judge", body: 'A failure is a result, not your identity.' },
    { number: '03', title: 'No Excuses', body: 'See the reason without justifying inaction.' },
    { number: '04', title: 'Record Reality', body: 'Write what happened, never assumptions.' },
    { number: '05', title: 'Examine Every Failure', body: 'Trace repeating patterns and refine Sector 1.' },
    { number: '06', title: 'No Forced Victories', body: 'Never fake wins just to feel productive.' },
    { number: '07', title: 'Emotions Are Data', body: 'Notice urges without obeying them.' },
    { number: '08', title: 'Never Write to Impress', body: 'Leave ego outside your pages.' },
    { number: '09', title: 'Action Over Thinking', body: 'Seeing a flaw is not the same as fixing it.' },
    { number: '10', title: 'End With Clarity', body: 'Close with one concrete correction, not slogans.' }
  ]
};

const WORKSPACE_CHROME_STRINGS = [
  'Back to Infirien',
  'TRANSFORMATION',
  'Translate',
  'English',
  'Sector 1',
  'Sector 2',
  'WARLOG',
  'Profile'
];

const SECTOR2_PREFETCH_STRINGS = [
  ...WORKSPACE_CHROME_STRINGS,
  CALM_SECTOR2.eyebrow,
  CALM_SECTOR2.title,
  CALM_SECTOR2.whatItIsBody,
  ...CALM_SECTOR2.formatParts.flatMap((p) => [p.title, p.body]),
  CALM_SECTOR2.examplesHeading,
  'Tap to view examples',
  'Tap to hide examples',
  ...CALM_SECTOR2.examples.flatMap((ex) => [ex.source, ex.principle, ex.application]),
  CALM_SECTOR2.coreRuleLabel,
  CALM_SECTOR2.coreRuleQuote
];

const WARLOG_PREFETCH_STRINGS = [
  ...WORKSPACE_CHROME_STRINGS,
  CALM_WARLOG.eyebrow,
  CALM_WARLOG.title,
  CALM_WARLOG.isNotHeading,
  CALM_WARLOG.isNotBody,
  CALM_WARLOG.isHeading,
  CALM_WARLOG.isBody,
  CALM_WARLOG.entriesHeading,
  'Tap to view examples',
  'Tap to hide examples',
  ...CALM_WARLOG.entries.flatMap((e) => [e.title, e.sample, e.takeaway]),
  CALM_WARLOG.rulesHeading,
  CALM_WARLOG.rulesIntro,
  ...CALM_WARLOG.rules.flatMap((r) => [r.title, r.body])
];

function getCommitmentKey(userId?: string): string {
  return userId
    ? `infirien_transformation_committed_v1_${userId}`
    : 'infirien_transformation_committed_v1_guest';
}

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    window.localStorage.removeItem(LEGACY_FAKE_COUNT_KEY);
    const existing = window.localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,80}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    const nextId = `vis_${randomPart}`;
    window.localStorage.setItem(VISITOR_ID_STORAGE_KEY, nextId);
    return nextId;
  } catch {
    return `vis_${Date.now().toString(36)}`;
  }
}

function readCommitted(userId?: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(getCommitmentKey(userId)) === 'true';
  } catch {
    return false;
  }
}

const TransformationAppContent: React.FC<TransformationAppProps> = ({
  onBackToInfirien,
  onSetupWithSakshi
}) => {
  const { user } = useAuth();
  const { isTranslated, isTranslating, translateError, toggleTranslate, ensureTranslated, t } =
    useTransformationTranslation();

  const visitorId = useMemo(() => getOrCreateVisitorId(), []);
  const [hasCommitted, setHasCommitted] = useState<boolean>(() => readCommitted(user?.id));
  const [seekerCount, setSeekerCount] = useState<number>(0);
  const [isCountLoading, setIsCountLoading] = useState<boolean>(true);
  const [stage, setStage] = useState<'gate' | 'workspace'>(() =>
    readCommitted(user?.id) ? 'workspace' : 'gate'
  );
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  // 4-Tab Workspace Navigation
  const [activeTab, setActiveTab] = useState<TransformationTabId>('sector1');

  // Local device-private Sector 1 snapshot for Profile summary
  const [sector1Summary, setSector1Summary] = useState<Sector1BoardData>(() =>
    loadSector1Board(user?.id)
  );

  // Calm collapsible states for Sector 2 & WARLOG tabs
  const [showSector2Examples, setShowSector2Examples] = useState<boolean>(false);
  const [showWarlogEntries, setShowWarlogEntries] = useState<boolean>(false);

  // Refresh local summary when user changes
  useEffect(() => {
    setSector1Summary(loadSector1Board(user?.id));
  }, [user?.id]);

  // Load 100% real deduplicated committed seeker count from backend (starts at 0)
  useEffect(() => {
    let active = true;
    setIsCountLoading(true);
    api
      .getTransformationCount(visitorId)
      .then((res) => {
        if (!active) return;
        const trueCount = typeof res?.count === 'number' && res.count >= 0 ? res.count : 0;
        setSeekerCount(trueCount);
        if (res?.hasCommitted) {
          setHasCommitted(true);
          try {
            window.localStorage.setItem(getCommitmentKey(user?.id), 'true');
          } catch {
            // Ignore storage errors
          }
        }
      })
      .catch(() => {
        // Keep real 0 baseline if request is temporarily unavailable
      })
      .finally(() => {
        if (active) setIsCountLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, visitorId]);

  // Pre-warm active screen strings whenever translation mode is ON and screen/tab changes
  useEffect(() => {
    if (!isTranslated) return;
    if (stage === 'gate') {
      ensureTranslated(GATE_PREFETCH_STRINGS).catch(() => {});
      return;
    }
    if (activeTab === 'sector2') {
      ensureTranslated(SECTOR2_PREFETCH_STRINGS).catch(() => {});
    } else if (activeTab === 'warlog') {
      ensureTranslated(WARLOG_PREFETCH_STRINGS).catch(() => {});
    } else {
      ensureTranslated(WORKSPACE_CHROME_STRINGS).catch(() => {});
    }
  }, [isTranslated, stage, activeTab, ensureTranslated]);

  const getActivePrefetchStrings = (): string[] => {
    if (stage === 'gate') return GATE_PREFETCH_STRINGS;
    if (activeTab === 'sector2') return SECTOR2_PREFETCH_STRINGS;
    if (activeTab === 'warlog') return WARLOG_PREFETCH_STRINGS;
    return WORKSPACE_CHROME_STRINGS;
  };

  const handleToggleTranslateClick = () => {
    toggleTranslate(getActivePrefetchStrings()).catch(() => {});
  };

  const handleCommitAndEnter = async () => {
    if (isTransitioning) return;
    sound.playUnlockChime();
    setIsTransitioning(true);

    try {
      const res = await api.commitTransformation(visitorId);
      if (typeof res?.count === 'number' && res.count >= 0) {
        setSeekerCount(res.count);
      }
      setHasCommitted(true);
      try {
        window.localStorage.setItem(getCommitmentKey(user?.id), 'true');
      } catch {
        // Ignore private-mode storage errors
      }
    } catch {
      setHasCommitted(true);
      try {
        window.localStorage.setItem(getCommitmentKey(user?.id), 'true');
      } catch {
        // Ignore storage errors
      }
    }

    setTimeout(() => {
      setStage('workspace');
      setIsTransitioning(false);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 220);
  };

  const handleSelectTab = (next: TransformationTabId) => {
    if (next === activeTab) return;
    sound.playClick();
    if (next === 'profile') {
      setSector1Summary(loadSector1Board(user?.id));
    }
    setActiveTab(next);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackClick = () => {
    sound.playClick();
    onBackToInfirien();
  };

  const handleSetupClick = () => {
    if (!onSetupWithSakshi) return;
    sound.playClick();
    onSetupWithSakshi(SAKSHI_SETUP_PROMPT);
  };

  // =========================================================================
  // STEP 1 — SACRED ENTRY GATE (STILL WHITE CIRCLE BINDU + MANIFESTO)
  // =========================================================================
  if (stage === 'gate') {
    return (
      <div
        className={`relative min-h-screen w-full overflow-x-hidden bg-[#000000] text-[#FFFFFF] flex flex-col transition-opacity duration-300 selection:bg-white/25 selection:text-white ${
          isTransitioning ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Serene 60fps Pure Monochrome Chaos-to-Stillness (Bindu) Canvas */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <WitnessEyeCanvas />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/95" />
        </div>

        {/* Distinct Separate-App Top Bar */}
        <header className="relative z-20 w-full border-b border-white/15 bg-black/75 backdrop-blur-md">
          <div className="mx-auto max-w-6xl h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
            <button
              type="button"
              id="transformation-back-to-infirien-gate"
              onClick={handleBackClick}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-xs sm:text-sm font-semibold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{t('Back to Infirien')}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTranslateClick}
              disabled={isTranslating}
              aria-pressed={isTranslated}
              aria-label={isTranslated ? 'Switch back to English' : 'Translate Transformation'}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap active:scale-[0.98] ${
                isTranslated
                  ? 'border-[#FFFFFF] bg-[#FFFFFF] text-[#000000]'
                  : 'border-white/15 bg-[#0D0D0D] text-[#FFFFFF] hover:border-white/35 hover:bg-[#141414]'
              } disabled:opacity-65 disabled:cursor-wait`}
            >
              {isTranslating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Languages className="w-4 h-4" />
              )}
              <span>
                {isTranslating ? 'Translating…' : isTranslated ? 'English' : 'Translate'}
              </span>
            </button>
          </div>
        </header>

        {/* Sacred Entry Content */}
        <main className="relative z-10 flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-8 pb-14 sm:pt-12 sm:pb-16 flex flex-col justify-between gap-10">
          {translateError && (
            <p className="text-xs font-medium text-[#A3A3A3] border border-white/15 bg-[#0D0D0D]/90 rounded-xl px-4 py-2.5 text-center">
              {translateError}
            </p>
          )}

          {/* Top Section: Real Deduplicated Seeker Counter + Realm Heading */}
          <div className="text-center space-y-5">
            {/* Real Unique Seeker Counter */}
            <div className="mx-auto max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-[#0D0D0D]/85 backdrop-blur-md border border-white/15">
                <Eye className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-[#FFFFFF] tabular-nums">
                  {isCountLoading ? (
                    <span className="text-[#A3A3A3]">{t('Checking real seeker count…')}</span>
                  ) : (
                    <>
                      <strong className="font-mono font-bold text-[#FFFFFF]">
                        {seekerCount.toLocaleString()}
                      </strong>{' '}
                      <span className="text-[#A3A3A3]">
                        {seekerCount === 1 ? t('seeker committed') : t('seekers committed')}
                      </span>
                    </>
                  )}
                </span>
              </div>

              <p className="text-xs text-[#A3A3A3] leading-relaxed max-w-md mx-auto">
                {t(
                  'Your personal journey and logs are 100% private—nobody watches your progress; only the true count of unique committed seekers is shown.'
                )}
              </p>
            </div>

            {/* Serene Breathing Space Over the Still White Circle (Bindu) */}
            <div className="pt-20 sm:pt-32 md:pt-40 space-y-3">
              <p className="text-xs font-semibold tracking-[0.22em] text-[#A3A3A3] uppercase">
                {t('Sākṣi · The Calm Witness · For Serious Seekers Only')}
              </p>
              <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-[#FFFFFF] text-balance">
                {t('TRANSFORMATION')}
              </h1>
              <p className="text-sm sm:text-base text-[#A3A3A3] max-w-xl mx-auto leading-relaxed">
                {t(
                  'A private sanctuary of Sector 1, Sector 2, and WARLOG—built for those ready to stop making excuses and change from within.'
                )}
              </p>
            </div>
          </div>

          {/* 3 Clear Manifesto Cards */}
          <section
            aria-label="Transformation Manifesto"
            className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5"
          >
            {GATE_MANIFESTO_CARDS.map((card) => (
              <article
                key={card.number}
                className="rounded-2xl bg-[#0D0D0D]/90 backdrop-blur-md border border-white/15 p-6 space-y-2.5"
              >
                <p className="text-xs font-mono font-bold tabular-nums text-[#A3A3A3]">
                  {card.number}
                </p>
                <h2 className="text-base sm:text-lg font-display font-bold text-[#FFFFFF] leading-snug">
                  {t(card.title)}
                </h2>
                <p className="text-sm text-[#A3A3A3] leading-relaxed">{t(card.body)}</p>
              </article>
            ))}
          </section>

          {/* Commitment Oath Button */}
          <div className="mx-auto w-full max-w-3xl text-center space-y-3 pt-2">
            <button
              type="button"
              id="transformation-oath-btn"
              onClick={handleCommitAndEnter}
              disabled={isTransitioning}
              className="w-full min-h-[56px] px-6 py-4 rounded-2xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] font-display font-extrabold text-xs sm:text-sm md:text-[15px] tracking-wide leading-snug active:scale-[0.99] transition-all cursor-pointer inline-flex items-center justify-center gap-3 disabled:opacity-75"
            >
              <ShieldCheck className="w-5 h-5 text-[#000000] shrink-0" />
              <span>
                {t('I WILL TRANSFORM MYSELF BY FOLLOWING THE PRESCRIBED RULES AND REGULATIONS')}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0 hidden sm:block" />
            </button>

            {hasCommitted && (
              <p className="text-xs text-[#A3A3A3] font-medium">
                {t(
                  'You have already taken this commitment (counted once). Tap above to enter your Transformation Workspace.'
                )}
              </p>
            )}
          </div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // STEP 2 — TRANSFORMATION APP SHELL (4-TAB BOTTOM BAR + INTERACTIVE SECTOR 1)
  // =========================================================================
  const bottomTabs: Array<{
    id: TransformationTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'sector1', label: 'Sector 1', icon: LayoutGrid },
    { id: 'sector2', label: 'Sector 2', icon: BookOpen },
    { id: 'warlog', label: 'WARLOG', icon: FileText },
    { id: 'profile', label: 'Profile', icon: User }
  ];

  return (
    <div className="min-h-screen w-full bg-[#000000] text-[#FFFFFF] flex flex-col selection:bg-white/25 selection:text-white">
      {/* Standalone Monochrome Top Header Bar */}
      <header className="sticky top-0 z-40 w-full border-b border-white/15 bg-black/92 backdrop-blur-md">
        <div className="mx-auto max-w-4xl h-15 px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Back to Infirien App Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              id="transformation-back-to-infirien-workspace"
              onClick={handleBackClick}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs sm:text-sm font-semibold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{t('Back to Infirien')}</span>
            </button>

            <span className="hidden md:inline text-xs font-display font-bold tracking-[0.18em] text-[#A3A3A3] uppercase whitespace-nowrap">
              {t('TRANSFORMATION')}
            </span>
          </div>

          {/* Right: Inline Translate Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleTranslateClick}
              disabled={isTranslating}
              aria-pressed={isTranslated}
              aria-label={isTranslated ? 'Switch back to English' : 'Translate this module'}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap active:scale-[0.98] ${
                isTranslated
                  ? 'border-[#FFFFFF] bg-[#FFFFFF] text-[#000000]'
                  : 'border-white/15 bg-[#0D0D0D] text-[#FFFFFF] hover:border-white/35 hover:bg-[#141414]'
              } disabled:opacity-65 disabled:cursor-wait`}
            >
              {isTranslating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Languages className="w-4 h-4" />
              )}
              <span>
                {isTranslating ? 'Translating…' : isTranslated ? 'English' : 'Translate'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (padded above fixed 4-tab bottom taskbar) */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 pt-7 pb-28 sm:pt-10 sm:pb-28 space-y-7">
        {translateError && (
          <p className="text-xs font-medium text-[#A3A3A3] border border-white/15 bg-[#0D0D0D] rounded-xl px-4 py-2.5">
            {translateError}
          </p>
        )}

        {/* ============================================================
            TAB 1 — INTERACTIVE SECTOR 1 STICKY-NOTE NOTICE BOARD
           ============================================================ */}
        {activeTab === 'sector1' && (
          <Sector1Board
            userId={user?.id}
            userEmail={user?.email}
            visitorId={visitorId}
            onDataChange={setSector1Summary}
          />
        )}

        {/* ============================================================
            TAB 2 — SECTOR 2 (WISDOM BOOK OVERVIEW)
           ============================================================ */}
        {activeTab === 'sector2' && (
          <div className="space-y-7 animate-subtle-fade">
            <section className="bg-[#0D0D0D] rounded-2xl border border-white/15 p-6 sm:p-7 space-y-2.5">
              <p className="text-xs font-mono tracking-wide text-[#A3A3A3]">
                {t(CALM_SECTOR2.eyebrow)}
              </p>
              <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[#FFFFFF] text-balance">
                {t(CALM_SECTOR2.title)}
              </h2>
              <p className="text-[15px] text-[#A3A3A3] leading-relaxed max-w-2xl">
                {t(CALM_SECTOR2.whatItIsBody)}
              </p>
            </section>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CALM_SECTOR2.formatParts.map((part) => (
                <article
                  key={part.number}
                  className="bg-[#0D0D0D] rounded-2xl border border-white/15 p-5 space-y-1.5"
                >
                  <p className="text-xs font-mono font-bold tabular-nums text-[#A3A3A3]">
                    {part.number}
                  </p>
                  <h3 className="text-base font-display font-bold text-[#FFFFFF]">
                    {t(part.title)}
                  </h3>
                  <p className="text-sm text-[#A3A3A3] leading-relaxed">{t(part.body)}</p>
                </article>
              ))}
            </div>

            <section className="rounded-2xl border border-white/15 bg-[#0D0D0D] overflow-hidden">
              <button
                type="button"
                aria-expanded={showSector2Examples}
                onClick={() => {
                  sound.playClick();
                  setShowSector2Examples((prev) => !prev);
                }}
                className="w-full min-h-[58px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#141414] transition-colors cursor-pointer"
              >
                <div className="space-y-0.5">
                  <h3 className="text-sm sm:text-base font-display font-bold text-[#FFFFFF]">
                    {t(CALM_SECTOR2.examplesHeading)}
                  </h3>
                  <p className="text-xs text-[#A3A3A3]">
                    {showSector2Examples
                      ? t('Tap to hide examples')
                      : t('Tap to view examples')}
                  </p>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#A3A3A3] shrink-0 transition-transform duration-200 ${
                    showSector2Examples ? 'rotate-180 text-[#FFFFFF]' : ''
                  }`}
                />
              </button>

              {showSector2Examples && (
                <div className="px-5 sm:px-6 pb-6 pt-3 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {CALM_SECTOR2.examples.map((ex, idx) => (
                    <article
                      key={idx}
                      className="bg-[#141414] rounded-xl border border-white/15 p-5 space-y-3"
                    >
                      <p className="text-xs font-mono text-[#A3A3A3]">{t(ex.source)}</p>
                      <p className="text-sm font-medium text-[#FFFFFF] leading-relaxed">
                        {t(ex.principle)}
                      </p>
                      <p className="text-xs sm:text-sm text-[#A3A3A3] pt-2.5 border-t border-white/10 leading-relaxed">
                        {t(ex.application)}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/15 bg-[#0D0D0D] p-6 space-y-1.5">
              <p className="text-xs font-mono text-[#A3A3A3]">{t(CALM_SECTOR2.coreRuleLabel)}</p>
              <p className="text-base font-display font-semibold text-[#FFFFFF]">
                &ldquo;{t(CALM_SECTOR2.coreRuleQuote)}&rdquo;
              </p>
            </section>
          </div>
        )}

        {/* ============================================================
            TAB 3 — WARLOG (TRUTH MIRROR OVERVIEW)
           ============================================================ */}
        {activeTab === 'warlog' && (
          <div className="space-y-7 animate-subtle-fade">
            <section className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-mono tracking-wide text-[#A3A3A3]">
                  {t(CALM_WARLOG.eyebrow)}
                </p>
                <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[#FFFFFF] text-balance">
                  {t(CALM_WARLOG.title)}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <article className="rounded-2xl border border-white/15 bg-[#0D0D0D] p-5 space-y-2">
                  <div className="flex items-center gap-2 text-[#A3A3A3]">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <h3 className="text-sm font-bold text-[#FFFFFF]">
                      {t(CALM_WARLOG.isNotHeading)}
                    </h3>
                  </div>
                  <p className="text-sm text-[#A3A3A3] leading-relaxed">
                    {t(CALM_WARLOG.isNotBody)}
                  </p>
                </article>

                <article className="rounded-2xl border border-white/30 bg-[#141414] p-5 space-y-2">
                  <div className="flex items-center gap-2 text-[#FFFFFF]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <h3 className="text-sm font-bold text-[#FFFFFF]">
                      {t(CALM_WARLOG.isHeading)}
                    </h3>
                  </div>
                  <p className="text-sm text-[#FFFFFF]/90 leading-relaxed">
                    {t(CALM_WARLOG.isBody)}
                  </p>
                </article>
              </div>
            </section>

            <section className="rounded-2xl border border-white/15 bg-[#0D0D0D] overflow-hidden">
              <button
                type="button"
                aria-expanded={showWarlogEntries}
                onClick={() => {
                  sound.playClick();
                  setShowWarlogEntries((prev) => !prev);
                }}
                className="w-full min-h-[58px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#141414] transition-colors cursor-pointer"
              >
                <div className="space-y-0.5">
                  <h3 className="text-sm sm:text-base font-display font-bold text-[#FFFFFF]">
                    {t(CALM_WARLOG.entriesHeading)}
                  </h3>
                  <p className="text-xs text-[#A3A3A3]">
                    {showWarlogEntries
                      ? t('Tap to hide examples')
                      : t('Tap to view examples')}
                  </p>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#A3A3A3] shrink-0 transition-transform duration-200 ${
                    showWarlogEntries ? 'rotate-180 text-[#FFFFFF]' : ''
                  }`}
                />
              </button>

              {showWarlogEntries && (
                <div className="px-5 sm:px-6 pb-6 pt-3 border-t border-white/10 grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {CALM_WARLOG.entries.map((entry) => (
                    <article
                      key={entry.number}
                      className="bg-[#141414] rounded-xl border border-white/15 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <p className="text-xs font-mono text-[#A3A3A3] tabular-nums">
                          {entry.number} · {t(entry.title)}
                        </p>
                        <p className="text-sm text-[#FFFFFF] leading-relaxed italic">
                          {t(entry.sample)}
                        </p>
                      </div>
                      <p className="text-xs text-[#A3A3A3] pt-2 border-t border-white/10">
                        {t(entry.takeaway)}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3.5">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-display font-bold text-[#FFFFFF]">
                  {t(CALM_WARLOG.rulesHeading)}
                </h3>
                <p className="text-sm text-[#A3A3A3]">{t(CALM_WARLOG.rulesIntro)}</p>
              </div>

              <ol className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CALM_WARLOG.rules.map((rule) => (
                  <li
                    key={rule.number}
                    className="bg-[#0D0D0D] rounded-xl border border-white/15 p-4 flex items-start gap-3"
                  >
                    <span className="text-xs font-mono font-bold tabular-nums text-[#A3A3A3] pt-0.5 shrink-0">
                      {rule.number}
                    </span>
                    <div className="space-y-0.5 min-w-0">
                      <h4 className="text-sm font-display font-bold text-[#FFFFFF]">
                        {t(rule.title)}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#A3A3A3] leading-relaxed">
                        {t(rule.body)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}

        {/* ============================================================
            TAB 4 — TRANSFORMATION PROFILE & SETTINGS (100% MONOCHROME)
           ============================================================ */}
        {activeTab === 'profile' && (
          <TransformationProfile
            userId={user?.id}
            userDisplayName={user?.displayName}
            userEmail={user?.email}
            seekerCount={seekerCount}
            sector1Summary={sector1Summary}
            onSector1DataRestored={setSector1Summary}
            onRevisitManifesto={() => {
              setStage('gate');
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            onSetupWithSakshi={onSetupWithSakshi ? handleSetupClick : undefined}
          />
        )}
      </main>

      {/* Monochrome 4-Tab Bottom Taskbar Inside Transformation App */}
      <nav
        aria-label="Transformation navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-white/15 bg-[#000000]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto max-w-4xl h-16 px-2 sm:px-6 grid grid-cols-4 items-center gap-1">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                id={`transformation-tab-${tab.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelectTab(tab.id)}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 px-2 py-1.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#141414] text-[#FFFFFF]'
                    : 'text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[11px] sm:text-xs font-display font-semibold whitespace-nowrap">
                  {t(tab.label)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export const TransformationApp: React.FC<TransformationAppProps> = (props) => {
  return (
    <TransformationTranslationProvider>
      <TransformationAppContent {...props} />
    </TransformationTranslationProvider>
  );
};

export default TransformationApp;
