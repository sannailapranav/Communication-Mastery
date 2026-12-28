import React, { useRef, useState } from 'react';
import {
  Settings,
  Edit3,
  Flame,
  Zap,
  Trophy,
  CheckCircle2,
  Lock,
  X,
  Sun,
  Moon,
  Monitor,
  Languages,
  Volume2,
  VolumeX,
  LogOut,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useJourney } from '../../context/JourneyContext';
import { useProgress } from '../../context/ProgressContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { AVATAR_BADGES, ThemeMode } from '../../types/settings';
import { ProfileSettingsModal } from './ProfileSettingsModal';
import { CommunicationGoal } from '../../types';
import { sound } from '../../services/soundEngine';

const GOAL_OPTIONS: CommunicationGoal[] = [
  'Speak English confidently',
  'Structure thoughts clearly',
  'Improve conversations',
  'Excel in job interviews',
  'Speak under pressure',
  'Lead and persuade',
  'Public speaking',
  'Workplace communication'
];

const LANGUAGE_OPTIONS = [
  'Telugu',
  'Hindi',
  'English',
  'Tamil',
  'Kannada',
  'Marathi',
  'Bengali',
  'Gujarati',
  'Malayalam',
  'Spanish'
];

const PREFERRED_TRANSLATION_OPTIONS: { value: string; label: string }[] = [
  { value: 'Telugu (తెలుగు)', label: 'Telugu' },
  { value: 'Telugu (Tenglish)', label: 'Tenglish' },
  { value: 'Hindi (हिन्दी)', label: 'Hindi' },
  { value: 'Hindi (Hinglish)', label: 'Hinglish' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Kannada', label: 'Kannada' },
  { value: 'Malayalam', label: 'Malayalam' },
  { value: 'English', label: 'English' }
];

const THEME_OPTIONS: {
  mode: ThemeMode;
  label: string;
  description: string;
  icon: typeof Sun;
}[] = [
  { mode: 'LIGHT', label: 'Light', description: 'Clean cream and white minimalist theme', icon: Sun },
  { mode: 'DARK', label: 'Dark', description: 'Eye-comfortable dark slate across Infirien', icon: Moon },
  { mode: 'SYSTEM', label: 'System Default', description: 'Follows your device theme automatically', icon: Monitor }
];

function normalizeTranslationValue(raw?: string): string {
  if (!raw) return 'Telugu (Tenglish)';
  if (raw === 'Telugu') return 'Telugu (తెలుగు)';
  if (raw === 'Tenglish') return 'Telugu (Tenglish)';
  if (raw === 'Hindi') return 'Hindi (हिन्दी)';
  if (raw === 'Hinglish') return 'Hindi (Hinglish)';
  return raw;
}

interface CoreFrameworkBadge {
  id: number;
  name: string;
  description: string;
  unlockAtCompleted: number;
}

const CORE_FRAMEWORK_BADGES: CoreFrameworkBadge[] = [
  {
    id: 1,
    name: 'Pause & Observe',
    description: 'Breathe before you react',
    unlockAtCompleted: 1
  },
  {
    id: 2,
    name: 'Feelings Before Fixes',
    description: 'Hear feelings before advising',
    unlockAtCompleted: 2
  },
  {
    id: 3,
    name: 'I-Statement Instead of Blame',
    description: 'Share feelings, skip blame',
    unlockAtCompleted: 3
  },
  {
    id: 4,
    name: 'Calm Boundary',
    description: 'Say no with kindness',
    unlockAtCompleted: 4
  },
  {
    id: 5,
    name: 'Curiosity Over Defensiveness',
    description: 'Ask calmly, skip fights',
    unlockAtCompleted: 5
  },
  {
    id: 6,
    name: 'Acknowledge & Bridge',
    description: 'Validate first, then share',
    unlockAtCompleted: 6
  },
  {
    id: 7,
    name: 'Clear Ask',
    description: 'Ask plainly without hints',
    unlockAtCompleted: 7
  },
  {
    id: 8,
    name: 'De-escalate Heat',
    description: 'Lower tension with calm',
    unlockAtCompleted: 8
  },
  {
    id: 9,
    name: 'Honest "I Don’t Know"',
    description: 'Admit gaps with poise',
    unlockAtCompleted: 9
  },
  {
    id: 10,
    name: 'Empathy Mirror',
    description: 'Reflect what they mean',
    unlockAtCompleted: 10
  }
];

interface ProfileViewProps {
  onSelectLevel?: (levelNumber: number) => void;
  onNavigate?: (tab: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onSelectLevel }) => {
  const { user, updateProfile, logout } = useAuth();
  const { journeyState } = useJourney();
  const { stats } = useProgress();
  const { settings, updateSetting } = useUserSettings();

  const identityCardRef = useRef<HTMLElement | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [editName, setEditName] = useState(user?.displayName || '');
  const [editGoals, setEditGoals] = useState<CommunicationGoal[]>(
    user?.goals && user.goals.length > 0 ? user.goals : ['Speak English confidently']
  );
  const [editMotherTongue, setEditMotherTongue] = useState(user?.motherTongue || 'Telugu');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Completed levels & core habit numbers
  const levelsRecord = journeyState?.levels || {};
  const completedLevels = Object.values(levelsRecord).filter((l) => l.status === 'COMPLETED');

  const totalLevels = 75;
  const completedCount = completedLevels.length;
  const currentLevelNum = Math.min(
    totalLevels,
    journeyState?.currentLevel || (completedCount > 0 ? completedCount + 1 : 1)
  );

  // Preserve consistent XP tracking across the app
  const scores = completedLevels.map((l) => l.score || 85);
  const avgScore =
    scores.length > 0
      ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
      : stats?.overallScoreAverage && stats.overallScoreAverage > 0
        ? stats.overallScoreAverage
        : 0;
  const totalXP = completedCount * 120 + Math.round(avgScore * 5);

  const streakDays = stats?.streakDays || 1;
  const levelsProgressWidth = Math.min(100, (completedCount / totalLevels) * 100);

  const getLevelTitle = (count: number) => {
    if (count >= 45) return 'Master Communicator';
    if (count >= 25) return 'Wise Witness';
    if (count >= 8) return 'Calm Communicator';
    if (count >= 3) return 'Steady Speaker';
    return 'Curious Listener';
  };

  const levelTitle = getLevelTitle(completedCount);
  const unlockedFrameworksCount = CORE_FRAMEWORK_BADGES.filter(
    (fw) => completedCount >= fw.unlockAtCompleted
  ).length;

  const activeAvatar =
    AVATAR_BADGES.find((b) => b.id === settings.avatarBadge) || AVATAR_BADGES[0];

  const userInitial = (
    user?.displayName?.trim()?.slice(0, 1) ||
    user?.email?.trim()?.slice(0, 1) ||
    'L'
  ).toUpperCase();

  // Edit Profile Save Handler
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;

    try {
      setIsSaving(true);
      sound.playClick();
      await updateProfile({
        displayName: editName.trim(),
        goals: editGoals,
        motherTongue: editMotherTongue
      });
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        setIsEditingProfile(false);
      }, 900);
    } catch (err) {
      console.error('Failed to update profile:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleGoal = (goal: CommunicationGoal) => {
    sound.playClick();
    if (editGoals.includes(goal)) {
      if (editGoals.length > 1) {
        setEditGoals(editGoals.filter((g) => g !== goal));
      }
    } else {
      setEditGoals([...editGoals, goal]);
    }
  };

  const openInlineProfileEditor = (scrollToTop: boolean = false) => {
    sound.playClick();
    setEditName(user?.displayName || '');
    setEditGoals(
      user?.goals && user.goals.length > 0
        ? user.goals
        : ['Speak English confidently']
    );
    setEditMotherTongue(user?.motherTongue || 'Telugu');
    setIsEditingProfile(true);
    if (scrollToTop) {
      identityCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleThemeSelect = (mode: ThemeMode) => {
    if (settings.themeMode === mode) return;
    sound.playClick();
    if (settings.soundEffectsEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(8);
      } catch {
        // Ignore haptic errors
      }
    }
    updateSetting('themeMode', mode);
  };

  const handleTranslationLanguageChange = (value: string) => {
    sound.playClick();
    updateSetting('defaultTranslatorLanguage', value);
  };

  const handleToggleSoundAndHaptics = () => {
    const nextEnabled = !settings.soundEffectsEnabled;
    updateSetting('soundEffectsEnabled', nextEnabled);
    sound.setSfxEnabled(nextEnabled);
    if (nextEnabled) {
      sound.playClick();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(10);
        } catch {
          // Ignore haptic errors
        }
      }
    }
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    try {
      setIsSigningOut(true);
      sound.playClick();
      await logout('/login');
    } finally {
      setIsSigningOut(false);
    }
  };

  const normalizedTranslationLang = normalizeTranslationValue(settings.defaultTranslatorLanguage);
  const hasCustomTranslationLang = !PREFERRED_TRANSLATION_OPTIONS.some(
    (opt) => opt.value === normalizedTranslationLang
  );
  const activeThemeOption =
    THEME_OPTIONS.find((opt) => opt.mode === settings.themeMode) || THEME_OPTIONS[0];

  return (
    <div className="mx-auto max-w-3xl bg-[#FAF9F6] dark:bg-slate-950 rounded-3xl px-4 py-6 sm:px-8 sm:py-9 space-y-8 animate-subtle-fade pb-24 text-stone-900 dark:text-slate-100 transition-colors duration-200">
      {/* ================= SECTION 1: TOP IDENTITY CARD ================= */}
      <section
        ref={identityCardRef}
        className="relative rounded-3xl border border-stone-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-[0_2px_16px_rgba(24,24,27,0.04)] dark:shadow-none transition-colors duration-200"
      >
        {/* Top-Right Settings Gear */}
        <button
          type="button"
          id="profile-settings-gear-btn"
          onClick={() => {
            sound.playClick();
            setIsSettingsOpen(true);
          }}
          className="absolute top-5 right-5 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="Settings"
          aria-label="Open Settings"
        >
          <Settings className="w-5 h-5" />
        </button>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 pr-10 sm:pr-12">
          {/* Avatar */}
          <div
            className={`w-18 h-18 sm:w-20 sm:h-20 rounded-2xl ${activeAvatar.bg} ${activeAvatar.text} flex items-center justify-center font-display font-bold text-2xl sm:text-3xl shadow-xs shrink-0`}
          >
            {userInitial}
          </div>

          {/* Name, Level Title & Edit Profile Button */}
          <div className="space-y-3 flex-1 min-w-0">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-[28px] font-display font-bold tracking-tight text-stone-900 dark:text-slate-50 leading-tight truncate">
                {user?.displayName || 'Learner'}
              </h1>
              <p className="text-sm sm:text-base font-medium text-stone-600 dark:text-slate-400">
                {levelTitle} • Level {currentLevelNum}
              </p>
            </div>

            <button
              type="button"
              id="edit-profile-btn"
              onClick={() => {
                sound.playClick();
                setEditName(user?.displayName || '');
                setEditGoals(
                  user?.goals && user.goals.length > 0
                    ? user.goals
                    : ['Speak English confidently']
                );
                setEditMotherTongue(user?.motherTongue || 'Telugu');
                setIsEditingProfile((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/80 hover:border-stone-300 dark:hover:border-slate-600 text-sm font-semibold text-stone-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <Edit3 className="w-4 h-4 text-stone-500 dark:text-slate-400" />
              <span>{isEditingProfile ? 'Close Editor' : 'Edit Profile'}</span>
            </button>
          </div>
        </div>

        {/* Inline Edit Profile Drawer */}
        {isEditingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 pt-6 border-t border-stone-200/80 dark:border-slate-800 space-y-5 animate-subtle-fade"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-bold text-stone-900 dark:text-slate-100">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                aria-label="Close profile editor"
                className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-500 dark:text-slate-400 mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-sm text-stone-900 dark:text-slate-100 focus:outline-none focus:border-stone-500 dark:focus:border-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-500 dark:text-slate-400 mb-1.5">
                  Preferred Language
                </label>
                <select
                  value={editMotherTongue}
                  onChange={(e) => setEditMotherTongue(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-sm text-stone-900 dark:text-slate-100 focus:outline-none focus:border-stone-500 dark:focus:border-slate-500"
                >
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-500 dark:text-slate-400 mb-2">
                Your Focus
              </label>
              <div className="flex flex-wrap gap-2">
                {GOAL_OPTIONS.map((goal) => {
                  const isSelected = editGoals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-stone-900 dark:bg-slate-100 text-white dark:text-slate-900 border-stone-900 dark:border-slate-100'
                          : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:border-stone-400 dark:hover:border-slate-500'
                      }`}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl bg-stone-900 dark:bg-slate-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-slate-900 text-sm font-semibold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {saveSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
                    <span>Saved</span>
                  </>
                ) : (
                  <span>{isSaving ? 'Saving…' : 'Save Changes'}</span>
                )}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* ================= SECTION 2: 3 SIMPLE HABIT STATS ================= */}
      <section aria-label="Habit Stats" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* 1. Day Streak */}
        <div className="rounded-3xl border border-stone-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-[0_2px_12px_rgba(24,24,27,0.03)] dark:shadow-none flex flex-col justify-between gap-4 transition-colors duration-200">
          <div className="flex items-center gap-2.5 text-stone-500 dark:text-slate-400">
            <div className="w-9 h-9 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center text-amber-500">
              <Flame className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold text-stone-600 dark:text-slate-300">
              Day Streak
            </span>
          </div>
          <p className="text-3xl font-display font-bold tracking-tight tabular-nums text-stone-900 dark:text-slate-50">
            {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
          </p>
        </div>

        {/* 2. Total XP */}
        <div className="rounded-3xl border border-stone-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-[0_2px_12px_rgba(24,24,27,0.03)] dark:shadow-none flex flex-col justify-between gap-4 transition-colors duration-200">
          <div className="flex items-center gap-2.5 text-stone-500 dark:text-slate-400">
            <div className="w-9 h-9 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold text-stone-600 dark:text-slate-300">
              Total XP
            </span>
          </div>
          <p className="text-3xl font-display font-bold tracking-tight tabular-nums text-stone-900 dark:text-slate-50">
            {totalXP.toLocaleString()} XP
          </p>
        </div>

        {/* 3. Levels Done + Visual Progress Bar */}
        <div className="rounded-3xl border border-stone-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-[0_2px_12px_rgba(24,24,27,0.03)] dark:shadow-none flex flex-col justify-between gap-4 transition-colors duration-200">
          <div className="flex items-center gap-2.5 text-stone-500 dark:text-slate-400">
            <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Trophy className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold text-stone-600 dark:text-slate-300">
              Levels Done
            </span>
          </div>
          <div className="space-y-2.5">
            <p className="text-3xl font-display font-bold tracking-tight tabular-nums text-stone-900 dark:text-slate-50">
              {completedCount}{' '}
              <span className="text-lg font-medium text-stone-400 dark:text-slate-500">
                / {totalLevels}
              </span>
            </p>
            <div
              className="w-full h-2.5 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden"
              role="progressbar"
              aria-valuenow={completedCount}
              aria-valuemin={0}
              aria-valuemax={totalLevels}
              aria-label={`${completedCount} of ${totalLevels} levels done`}
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500 ease-out"
                style={{ width: `${Math.max(completedCount > 0 ? 4 : 0, levelsProgressWidth)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 3: 10 CORE FRAMEWORKS UNLOCKED ================= */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="text-xl font-display font-bold tracking-tight text-stone-900 dark:text-stone-50">
            10 Core Frameworks
          </h2>
          <span className="text-sm font-medium tabular-nums text-stone-500 dark:text-stone-400">
            {unlockedFrameworksCount} / 10 unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {CORE_FRAMEWORK_BADGES.map((fw) => {
            const isUnlocked = completedCount >= fw.unlockAtCompleted;

            return (
              <div
                key={fw.id}
                className={`rounded-2xl border p-4 sm:p-5 flex items-start gap-3.5 transition-colors ${
                  isUnlocked
                    ? 'border-emerald-200/90 dark:border-emerald-900/60 bg-white dark:bg-slate-900 shadow-[0_2px_10px_rgba(24,24,27,0.03)] dark:shadow-none'
                    : 'border-stone-200/75 dark:border-slate-800/80 bg-white/55 dark:bg-slate-900/50'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    isUnlocked
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400'
                      : 'bg-stone-100 dark:bg-slate-800/80 border border-stone-200/80 dark:border-slate-700/70 text-stone-400 dark:text-slate-500'
                  }`}
                >
                  {isUnlocked ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>

                <div className="min-w-0 space-y-0.5">
                  <h3
                    className={`text-base font-display font-bold leading-snug ${
                      isUnlocked
                        ? 'text-stone-900 dark:text-slate-50'
                        : 'text-stone-400 dark:text-slate-500'
                    }`}
                  >
                    {fw.name}
                  </h3>
                  <p
                    className={`text-sm leading-relaxed ${
                      isUnlocked
                        ? 'text-stone-600 dark:text-slate-300'
                        : 'text-stone-400 dark:text-slate-500'
                    }`}
                  >
                    {fw.description}
                  </p>
                  {!isUnlocked && (
                    <p className="text-xs text-stone-400 dark:text-slate-500 pt-0.5">
                      Complete Level {fw.unlockAtCompleted} to unlock
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= SECTION 4: MINIMALIST SETTINGS ================= */}
      <section id="profile-settings-section" aria-labelledby="profile-settings-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2
            id="profile-settings-heading"
            className="text-xl font-display font-bold tracking-tight text-stone-900 dark:text-slate-50"
          >
            Settings
          </h2>
          <span className="text-xs font-medium text-stone-500 dark:text-slate-400">
            Saved on this device
          </span>
        </div>

        <div className="rounded-3xl border border-stone-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_2px_16px_rgba(24,24,27,0.04)] dark:shadow-none divide-y divide-stone-200/80 dark:divide-slate-800 transition-colors duration-200">
          {/* 1. Theme Selector (Light / Dark / System Default) */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-display font-bold text-stone-900 dark:text-slate-50">
                Appearance
              </h3>
              <p className="text-sm text-stone-500 dark:text-slate-400">
                {activeThemeOption.description}
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Theme"
              className="grid grid-cols-3 gap-1.5 rounded-2xl bg-stone-100/90 dark:bg-slate-950/90 p-1.5 border border-stone-200/70 dark:border-slate-800"
            >
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isActive = settings.themeMode === option.mode;
                return (
                  <button
                    key={option.mode}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => handleThemeSelect(option.mode)}
                    className={`min-h-[44px] px-2.5 sm:px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-50 shadow-xs border border-stone-200/90 dark:border-slate-700'
                        : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Preferred Translation Language */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200/80 dark:border-slate-700 flex items-center justify-center text-stone-700 dark:text-slate-200 shrink-0 mt-0.5">
                <Languages className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <label
                  htmlFor="profile-translation-language"
                  className="block text-base font-display font-bold text-stone-900 dark:text-slate-50"
                >
                  Preferred Translation Language
                </label>
                <p className="text-sm text-stone-500 dark:text-slate-400">
                  Used by the 1-tap Translate button across lessons
                </p>
              </div>
            </div>

            <div className="relative sm:w-52 shrink-0">
              <select
                id="profile-translation-language"
                value={normalizedTranslationLang}
                onChange={(e) => handleTranslationLanguageChange(e.target.value)}
                className="w-full min-h-[44px] appearance-none pl-4 pr-10 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-sm font-semibold text-stone-900 dark:text-slate-100 focus:outline-none focus:border-stone-500 dark:focus:border-slate-500 cursor-pointer transition-colors"
              >
                {PREFERRED_TRANSLATION_OPTIONS.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
                {hasCustomTranslationLang && (
                  <option value={normalizedTranslationLang}>{normalizedTranslationLang}</option>
                )}
              </select>
              <ChevronDown className="w-4 h-4 text-stone-500 dark:text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* 3. Sound Effects & Haptics */}
          <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200/80 dark:border-slate-700 flex items-center justify-center text-stone-700 dark:text-slate-200 shrink-0 mt-0.5">
                {settings.soundEffectsEnabled ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5 text-stone-400 dark:text-slate-500" />
                )}
              </div>
              <div className="space-y-0.5 min-w-0">
                <span
                  id="sound-haptics-label"
                  className="block text-base font-display font-bold text-stone-900 dark:text-slate-50"
                >
                  Sound Effects &amp; Haptics
                </span>
                <p className="text-sm text-stone-500 dark:text-slate-400">
                  Lesson tap sounds and completion chimes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400 w-7 text-right">
                {settings.soundEffectsEnabled ? 'ON' : 'OFF'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.soundEffectsEnabled}
                aria-labelledby="sound-haptics-label"
                onClick={handleToggleSoundAndHaptics}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                  settings.soundEffectsEnabled
                    ? 'bg-emerald-600 border-emerald-600 dark:bg-emerald-500 dark:border-emerald-500'
                    : 'bg-stone-200 border-stone-300 dark:bg-slate-800 dark:border-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                    settings.soundEffectsEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 4. Account Controls */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => openInlineProfileEditor(true)}
              className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/80 hover:border-stone-300 dark:hover:border-slate-600 hover:bg-stone-100/80 dark:hover:bg-slate-800 text-sm font-semibold text-stone-800 dark:text-slate-100 transition-colors cursor-pointer"
            >
              <Edit3 className="w-4 h-4 text-stone-500 dark:text-slate-400" />
              <span>Edit Profile</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-rose-200/90 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100/80 dark:hover:bg-rose-950/60 text-sm font-semibold text-rose-700 dark:text-rose-400 transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              <span>{isSigningOut ? 'Signing Out…' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Nested Settings Modal */}
      <ProfileSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSelectLevel={onSelectLevel}
      />
    </div>
  );
};
