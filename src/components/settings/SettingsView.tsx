import React, { useState, useId } from 'react';
import {
  User,
  Mail,
  Mic,
  Keyboard,
  Languages,
  Gauge,
  Clock,
  Volume2,
  VolumeX,
  Sparkles,
  Sun,
  Moon,
  Monitor,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Check,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Globe,
  Sliders,
  LogOut,
  RefreshCw,
  Play,
  Layers,
  LayoutGrid,
  ArrowLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useJourney } from '../../context/JourneyContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import {
  PracticeInputMode,
  DailyTargetGoal,
  SpeechRate,
  EvaluationStrictness,
  ThemeMode,
  DisplayDensity,
  AvatarBadge,
  TRANSLATOR_LANGUAGES,
  AVATAR_BADGES
} from '../../types/settings';
import { sound } from '../../services/soundEngine';
import { voiceService } from '../../services/voiceService';
import { api } from '../../services/api';

interface SettingsViewProps {
  onClose?: () => void;
  onNavigateToJourney?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onClose, onNavigateToJourney }) => {
  const { user, updateProfile, logout, loginWithGoogle } = useAuth();
  const { journeyState } = useJourney();
  const { settings, updateSetting, triggerConfetti } = useUserSettings();

  const nameInputId = useId();
  const currentPasswordId = useId();
  const newPasswordId = useId();
  const confirmPasswordId = useId();
  const deletePasswordInputId = useId();
  const deleteGuestConfirmInputId = useId();

  // Profile Form States
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameSaveSuccess, setNameSaveSuccess] = useState(false);

  // Password Change States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Audio Testing State
  const [isTestingAudio, setIsTestingAudio] = useState(false);

  // Protected Account Deletion States
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [guestDeleteConfirm, setGuestDeleteConfirm] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Active Section for navigation
  const [activeSection, setActiveSection] = useState<'learning' | 'account' | 'ui' | null>(null);

  // Handle Display Name Save
  const handleSaveDisplayName = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!displayName.trim() || displayName.trim() === user?.displayName) return;

    setIsSavingName(true);
    setNameSaveSuccess(false);
    try {
      await updateProfile({ displayName: displayName.trim() });
      setNameSaveSuccess(true);
      setTimeout(() => setNameSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error('Failed to update name:', err);
    } finally {
      setIsSavingName(false);
    }
  };

  // Handle Password Change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < 6) {
      setPasswordStatus({ type: 'error', text: 'New password must be at least 6 characters long.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setPasswordStatus({ type: 'success', text: res.message || 'Password updated successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordStatus(null), 5000);
    } catch (err: any) {
      setPasswordStatus({
        type: 'error',
        text: err?.message || 'Failed to update password. Please check your current password.'
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Handle Speech Test
  const handleTestSpeech = () => {
    if (isTestingAudio) return;
    setIsTestingAudio(true);
    sound.playClick();
    voiceService.speakNatural(
      `This is a test of voice synthesis feedback at ${settings.speechRate}x speed. Clear communication drives impact.`,
      {
        onEnd: () => setIsTestingAudio(false),
        onError: () => setIsTestingAudio(false)
      }
    );
  };

  // Handle Export Progress as JSON
  const handleExportProgress = () => {
    sound.playClick();
    const exportData = {
      exportVersion: '1.0',
      exportedAt: new Date().toISOString(),
      user: {
        id: user?.id,
        displayName: user?.displayName,
        email: user?.email,
        learningLevel: user?.learningLevel,
        goals: user?.goals,
        motherTongue: user?.motherTongue,
        preferredAILanguage: user?.preferredAILanguage
      },
      settings,
      journeyProgress: {
        currentLevel: journeyState?.currentLevel || 1,
        completedCount: journeyState?.completedCount ?? journeyState?.totalCompletedLevels ?? 0,
        totalLevels: 75,
        levels: journeyState?.levels || {}
      }
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `communication-mastery-progress-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Handle Delete Account with Password Protection
  const handleConfirmDelete = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user?.isGuest && !deletePassword) {
      setDeleteError('Please enter your account password to authorize deletion.');
      return;
    }
    if (user?.isGuest && guestDeleteConfirm.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Please type DELETE in capital letters to confirm.');
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    try {
      if (!user?.isGuest) {
        await api.deleteAccount(deletePassword);
      }
      setIsDeleteModalOpen(false);
      setDeletePassword('');
      setGuestDeleteConfirm('');
      if (onClose) onClose();
      await logout();
    } catch (err: any) {
      setDeleteError(err?.message || 'Failed to delete account. Please verify your password.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col p-6 md:p-8 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 overflow-y-auto min-h-0">
      {/* ================= ROOT VIEW: SETTINGS MENU HUB ================= */}
      {activeSection === null && (
        <div className="space-y-6 animate-subtle-fade">
          <div className="space-y-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 font-bold block">
              System Preferences
            </span>
            <h2 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              App Settings
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300">
              Select a category to customize your practice drills, profile security, audio and visual display, and data controls.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:gap-3.5">
            {/* 1. Learning & Practice */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveSection('learning');
              }}
              className="w-full p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 flex items-center justify-between hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 hover:border-slate-300 dark:hover:border-zinc-700 transition-all text-left group shadow-2xs cursor-pointer"
            >
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 flex items-center justify-center shrink-0 shadow-2xs group-hover:bg-indigo-600 group-hover:text-white dark:group-hover:bg-indigo-600 dark:group-hover:border-indigo-500 transition-colors">
                  <Gauge className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 group-hover:text-slate-950 dark:group-hover:text-white">
                    Learning & Practice
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Input mode, daily targets, question translator language, speech speed, strictness
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-200 group-hover:translate-x-0.5 transition-all shrink-0 ml-3" />
            </button>

            {/* 2. Account & Security */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveSection('account');
              }}
              className="w-full p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 flex items-center justify-between hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 hover:border-slate-300 dark:hover:border-zinc-700 transition-all text-left group shadow-2xs cursor-pointer"
            >
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 flex items-center justify-center shrink-0 shadow-2xs group-hover:bg-indigo-600 group-hover:text-white dark:group-hover:bg-indigo-600 dark:group-hover:border-indigo-500 transition-colors">
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 group-hover:text-slate-950 dark:group-hover:text-white">
                    Account & Security
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Profile badge, display name, verified email, change password, connected accounts
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-200 group-hover:translate-x-0.5 transition-all shrink-0 ml-3" />
            </button>

            {/* 3. App Experience & UI */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveSection('ui');
              }}
              className="w-full p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 flex items-center justify-between hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 hover:border-slate-300 dark:hover:border-zinc-700 transition-all text-left group shadow-2xs cursor-pointer"
            >
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 flex items-center justify-center shrink-0 shadow-2xs group-hover:bg-indigo-600 group-hover:text-white dark:group-hover:bg-indigo-600 dark:group-hover:border-indigo-500 transition-colors">
                  <Sliders className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 group-hover:text-slate-950 dark:group-hover:text-white">
                    App Experience & UI
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Light/Dark theme, audio chimes, confetti toggle, display density
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-200 group-hover:translate-x-0.5 transition-all shrink-0 ml-3" />
            </button>
          </div>

          {/* Clean Standard Sign Out Action at Bottom of Hub */}
          <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between">
            <div className="text-xs text-slate-500 dark:text-zinc-400">
              Signed in as <span className="font-semibold text-slate-800 dark:text-zinc-200">{user?.displayName || (user?.isGuest ? 'Guest Learner' : 'Learner')}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (onClose) onClose();
                logout();
              }}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-700 text-xs font-semibold transition-colors shadow-2xs flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* ================= DEDICATED SUB-PAGE HEADER ================= */}
      {activeSection !== null && (
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs pb-4 mb-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveSection(null);
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors shadow-2xs w-fit cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>← Back to Settings</span>
          </button>
          <div>
            <h3 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-zinc-50">
              {activeSection === 'learning' && 'Learning & Practice'}
              {activeSection === 'account' && 'Account & Security'}
              {activeSection === 'ui' && 'App Experience & UI'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mt-0.5">
              {activeSection === 'learning' && 'Configure your input style, daily commitment targets, feedback pacing, and question translation.'}
              {activeSection === 'account' && 'Manage your public learner profile, credentials, data backup, and account security.'}
              {activeSection === 'ui' && 'Personalize visual themes, sound effects, celebrations, and layout density.'}
            </p>
          </div>
        </div>
      )}

      {/* ================= SECTION 1: LEARNING & PRACTICE PREFERENCES ================= */}
      {activeSection === 'learning' && (
        <div className="space-y-6 animate-subtle-fade">

            {/* 1. Practice Input Mode */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                    Practice Input Mode
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">
                    Choose how you prefer to answer communication drills and scenario challenges.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    updateSetting('practiceInputMode', 'VOICE');
                  }}
                  className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                    settings.practiceInputMode === 'VOICE'
                      ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-500 text-white shadow-xs'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${settings.practiceInputMode === 'VOICE' ? 'bg-white/15 text-white' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'}`}>
                    <Mic className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className={`text-xs font-bold block ${settings.practiceInputMode === 'VOICE' ? 'text-white' : 'text-slate-900 dark:text-zinc-100'}`}>
                      Voice / Microphone
                    </span>
                    <span className={`text-[11px] ${settings.practiceInputMode === 'VOICE' ? 'text-slate-300 dark:text-indigo-200' : 'text-slate-500 dark:text-zinc-400'}`}>
                      Real-time speech transcription
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    updateSetting('practiceInputMode', 'TEXT');
                  }}
                  className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                    settings.practiceInputMode === 'TEXT'
                      ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-500 text-white shadow-xs'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${settings.practiceInputMode === 'TEXT' ? 'bg-white/15 text-white' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'}`}>
                    <Keyboard className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className={`text-xs font-bold block ${settings.practiceInputMode === 'TEXT' ? 'text-white' : 'text-slate-900 dark:text-zinc-100'}`}>
                      Text Typing
                    </span>
                    <span className={`text-[11px] ${settings.practiceInputMode === 'TEXT' ? 'text-slate-300 dark:text-indigo-200' : 'text-slate-500 dark:text-zinc-400'}`}>
                      Carefully composed written answers
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Daily Target Goal */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
                <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                  Daily Target Practice Goal
                </h4>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: '5_MIN' as DailyTargetGoal, label: '5 Min / Day', desc: 'Quick momentum' },
                  { id: '10_MIN' as DailyTargetGoal, label: '10 Min / Day', desc: 'Recommended' },
                  { id: '15_MIN' as DailyTargetGoal, label: '15 Min / Day', desc: 'Accelerated' },
                  { id: '1_LEVEL' as DailyTargetGoal, label: '1 Level / Day', desc: 'Mastery sprint' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateSetting('dailyTargetGoal', item.id);
                    }}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      settings.dailyTargetGoal === item.id
                        ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-500 text-white shadow-xs font-bold'
                        : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className={`text-xs block font-bold ${settings.dailyTargetGoal === item.id ? 'text-white' : 'text-slate-900 dark:text-zinc-100'}`}>{item.label}</span>
                    <span className={`text-[10px] block mt-0.5 ${settings.dailyTargetGoal === item.id ? 'text-slate-300 dark:text-indigo-200' : 'text-slate-500 dark:text-zinc-400'}`}>{item.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Question Translator Default Language */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                    Question Translator Default Language
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-zinc-400">
                    When clicking "Translate Question", exercises are converted into this language.
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <select
                  value={settings.defaultTranslatorLanguage}
                  onChange={(e) => {
                    sound.playClick();
                    updateSetting('defaultTranslatorLanguage', e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                >
                  {TRANSLATOR_LANGUAGES.map((lang) => (
                    <option key={lang.id} value={lang.id} className="dark:bg-zinc-900 dark:text-zinc-100">
                      {lang.label} ({lang.nativeLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4. Speech / Audio Feedback Speed */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                    Speech / Audio Feedback Speed
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">
                    Controls the playback rate when spoken explanations are played aloud.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleTestSpeech}
                  disabled={isTestingAudio}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-bold hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>{isTestingAudio ? 'Playing...' : 'Test Voice'}</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                {([0.75, 1.0, 1.25, 1.5] as SpeechRate[]).map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateSetting('speechRate', rate);
                    }}
                    className={`py-2 px-3 rounded-xl border text-center transition-all cursor-pointer ${
                      settings.speechRate === rate
                        ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-500 text-white font-bold shadow-xs'
                        : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className={`text-xs block font-bold ${settings.speechRate === rate ? 'text-white' : 'text-slate-900 dark:text-zinc-100'}`}>{rate}x</span>
                    <span className={`text-[10px] block font-normal ${settings.speechRate === rate ? 'text-slate-300 dark:text-indigo-200' : 'text-slate-500 dark:text-zinc-400'}`}>
                      {rate === 0.75 ? 'Careful' : rate === 1.0 ? 'Natural' : rate === 1.25 ? 'Brisk' : 'Speed'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Evaluation Strictness */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                Evaluation Strictness
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    id: 'BEGINNER' as EvaluationStrictness,
                    title: 'Beginner (Gentle)',
                    desc: 'Encouraging tone; focuses on core thought clarity.'
                  },
                  {
                    id: 'INTERMEDIATE' as EvaluationStrictness,
                    title: 'Intermediate (Balanced)',
                    desc: 'Standard rigorous scoring on PREP structure and reasoning.'
                  },
                  {
                    id: 'ADVANCED' as EvaluationStrictness,
                    title: 'Advanced (Rigorous)',
                    desc: 'Executive standard; penalizes filler words & weak pacing.'
                  }
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateSetting('evaluationStrictness', tier.id);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      settings.evaluationStrictness === tier.id
                        ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-500 text-white shadow-xs'
                        : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className={`text-xs font-bold block ${settings.evaluationStrictness === tier.id ? 'text-white' : 'text-slate-900 dark:text-zinc-100'}`}>
                      {tier.title}
                    </span>
                    <p className={`text-[11px] mt-1 leading-relaxed ${settings.evaluationStrictness === tier.id ? 'text-slate-300 dark:text-indigo-200' : 'text-slate-600 dark:text-zinc-400'}`}>
                      {tier.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= SECTION 2: ACCOUNT & SECURITY ================= */}
        {activeSection === 'account' && (
          <div className="space-y-6 animate-subtle-fade">
            {/* Profile Details & Display Name */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-4">
              <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                Learner Profile Details
              </h4>

              {/* Avatar Badge Selector */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block">
                  Select Profile Avatar Badge
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {AVATAR_BADGES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        updateSetting('avatarBadge', b.id);
                      }}
                      className={`flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                        settings.avatarBadge === b.id
                          ? 'bg-white dark:bg-zinc-900 border-2 border-indigo-600 dark:border-indigo-500 shadow-xs ring-1 ring-indigo-500/20'
                          : 'bg-white/80 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-lg ${b.bg} ${b.text} font-mono font-bold text-[10px] flex items-center justify-center border border-slate-200/60 dark:border-zinc-700`}>
                        {user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'IN'}
                      </div>
                      <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-200 pr-1">
                        {b.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable Display Name Form */}
              <form onSubmit={handleSaveDisplayName} className="space-y-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
                <label htmlFor={nameInputId} className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block">
                  Display Name
                </label>
                <div className="flex gap-2">
                  <input
                    id={nameInputId}
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your name"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                  />
                  <button
                    type="submit"
                    disabled={isSavingName || !displayName.trim() || displayName.trim() === user?.displayName}
                    className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-bold hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors cursor-pointer disabled:opacity-40 shadow-xs flex items-center gap-1.5"
                  >
                    {isSavingName ? <RefreshCw className="w-3 h-3 animate-spin" /> : nameSaveSuccess ? <Check className="w-3 h-3 text-emerald-400" /> : null}
                    <span>{nameSaveSuccess ? 'Saved' : 'Update Name'}</span>
                  </button>
                </div>
              </form>

              {/* Email Display */}
              <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-xs">
                  <Mail className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
                  <span className="font-mono text-slate-800 dark:text-zinc-200">
                    {user?.email || 'guest@communicationmastery.app'}
                  </span>
                </div>
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-mono text-[10px] font-bold border border-emerald-200 dark:border-emerald-800/60">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{user?.isGuest ? 'Guest Session' : 'Verified Email'}</span>
                </div>
              </div>
            </div>

            {/* Connected Accounts */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                Connected Accounts
              </h4>

              <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-zinc-200 border border-slate-200/60 dark:border-zinc-700">
                    G
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 block">
                      Google Account
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                      {user?.email ? `Linked to ${user.email}` : 'Not connected'}
                    </span>
                  </div>
                </div>

                {user?.isGuest ? (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      loginWithGoogle();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Connect Google
                  </button>
                ) : (
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Connected</span>
                  </span>
                )}
              </div>
            </div>

            {/* Change Password Form */}
            {!user?.isGuest && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
                  <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                    Change Password
                  </h4>
                </div>

                {passwordStatus && (
                  <div
                    className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                      passwordStatus.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60'
                    }`}
                  >
                    {passwordStatus.type === 'success' ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />}
                    <span>{passwordStatus.text}</span>
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-3">
                  <div>
                    <label htmlFor={currentPasswordId} className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        id={currentPasswordId}
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 pr-10 shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300 cursor-pointer"
                      >
                        {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor={newPasswordId} className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1">
                        New Password (min 6 chars)
                      </label>
                      <div className="relative">
                        <input
                          id={newPasswordId}
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New password"
                          className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 pr-10 shadow-2xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300 cursor-pointer"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor={confirmPasswordId} className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1">
                        Confirm New Password
                      </label>
                      <input
                        id={confirmPasswordId}
                        type={showNewPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-type new password"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isChangingPassword || !newPassword || newPassword !== confirmPassword}
                    className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-bold hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors cursor-pointer disabled:opacity-40 shadow-xs"
                  >
                    {isChangingPassword ? 'Updating Password...' : 'Save New Password'}
                  </button>
                </form>
              </div>
            )}

            {/* Data & Backup */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-slate-900 dark:text-zinc-100">
                    <Download className="w-4 h-4 text-slate-700 dark:text-zinc-300" />
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono">
                      Data & Backup
                    </h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
                    Download a full snapshot of your mastered levels, framework exercise scores, and streak history.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportProgress}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold hover:bg-slate-800 dark:hover:bg-white transition-colors shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Progress (JSON)</span>
                </button>
              </div>
            </div>

            {/* Account Security & Deletion */}
            <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-rose-900 dark:text-rose-300">
                    <Trash2 className="w-4 h-4 text-rose-700 dark:text-rose-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono">
                      Account Security & Deletion
                    </h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
                    Permanently delete your user profile and all associated learning records. Password authentication is strictly required.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setDeletePassword('');
                    setGuestDeleteConfirm('');
                    setDeleteError(null);
                    setIsDeleteModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-semibold transition-colors shadow-2xs shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= SECTION 3: APP EXPERIENCE & UI ================= */}
        {activeSection === 'ui' && (
          <div className="space-y-6 animate-subtle-fade">
            {/* Theme Mode Toggle */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                Visual Theme Mode
              </h4>

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'LIGHT' as ThemeMode, label: 'Light Mode', icon: Sun },
                  { id: 'DARK' as ThemeMode, label: 'Dark Mode', icon: Moon },
                  { id: 'SYSTEM' as ThemeMode, label: 'System Default', icon: Monitor }
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        updateSetting('themeMode', item.id);
                      }}
                      className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                        settings.themeMode === item.id
                          ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-500 shadow-xs font-bold text-white'
                          : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-xs font-semibold">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sound & Haptics */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                  Sound & Audio Feedback
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    triggerConfetti();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-mono text-[11px] font-bold border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Test Confetti</span>
                </button>
              </div>

              <div className="space-y-3">
                {/* Sound Effects Switch */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <Volume2 className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 block">
                        Tactile Sound Effects (SFX)
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                        Play audio cues on level completion, milestones, and button clicks
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.soundEffectsEnabled}
                    onChange={(e) => {
                      updateSetting('soundEffectsEnabled', e.target.checked);
                      if (e.target.checked) sound.playClick();
                    }}
                    className="w-4 h-4 rounded border-slate-300 dark:border-zinc-600 text-slate-900 dark:text-indigo-600 focus:ring-slate-900 dark:focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                  />
                </div>

                {/* Ambient Chords Switch */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <Volume2 className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 block">
                        Atmospheric Background Chords
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                        Gentle ambient tones to aid focus during practice
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.musicEnabled}
                    onChange={(e) => updateSetting('musicEnabled', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-zinc-600 text-slate-900 dark:text-indigo-600 focus:ring-slate-900 dark:focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                  />
                </div>

                {/* Confetti Celebrations Switch */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 block">
                        Confetti Celebrations
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                        Burst celebratory particles on passing lessons and ranking up
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.confettiEnabled}
                    onChange={(e) => updateSetting('confettiEnabled', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-zinc-600 text-slate-900 dark:text-indigo-600 focus:ring-slate-900 dark:focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                  />
                </div>
              </div>
            </div>

            {/* Display Density */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 uppercase tracking-wider font-mono">
                Curriculum Map Display Density
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    updateSetting('displayDensity', 'COMPACT');
                  }}
                  className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                    settings.displayDensity === 'COMPACT'
                      ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-500 shadow-xs font-bold text-white'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  <div className="text-left">
                    <span className={`text-xs font-bold block ${settings.displayDensity === 'COMPACT' ? 'text-white' : 'text-slate-900 dark:text-zinc-100'}`}>Compact Map</span>
                    <span className={`text-[11px] font-normal ${settings.displayDensity === 'COMPACT' ? 'text-slate-300 dark:text-indigo-200' : 'text-slate-500 dark:text-zinc-400'}`}>Fluid journey nodes & winding trail</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    updateSetting('displayDensity', 'DETAILED');
                  }}
                  className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                    settings.displayDensity === 'DETAILED'
                      ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-500 shadow-xs font-bold text-white'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4 shrink-0" />
                  <div className="text-left">
                    <span className={`text-xs font-bold block ${settings.displayDensity === 'DETAILED' ? 'text-white' : 'text-slate-900 dark:text-zinc-100'}`}>Detailed Cards</span>
                    <span className={`text-[11px] font-normal ${settings.displayDensity === 'DETAILED' ? 'text-slate-300 dark:text-indigo-200' : 'text-slate-500 dark:text-zinc-400'}`}>Expanded lesson objectives & stats</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

      {/* PASSWORD-PROTECTED DELETE ACCOUNT MODAL */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                Delete Account Permanently?
              </h4>
              <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
                All your progress, completed exercises, scores, and profile records will be permanently erased. This cannot be undone.
              </p>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{deleteError}</span>
              </div>
            )}

            {!user?.isGuest ? (
              <form onSubmit={handleConfirmDelete} className="space-y-3">
                <div>
                  <label htmlFor={deletePasswordInputId} className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1">
                    Enter your account password to authorize deletion:
                  </label>
                  <div className="relative">
                    <input
                      id={deletePasswordInputId}
                      type={showDeletePassword ? 'text' : 'password'}
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder="Current account password"
                      autoFocus
                      className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 pr-10 shadow-2xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDeletePassword(!showDeletePassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300 cursor-pointer"
                    >
                      {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDeleteModalOpen(false);
                      setDeletePassword('');
                      setDeleteError(null);
                    }}
                    className="flex-1 py-2 px-4 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isDeleting || !deletePassword}
                    className="flex-1 py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 shadow-xs"
                  >
                    {isDeleting ? 'Deleting...' : 'Authorize & Delete'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmDelete} className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor={deleteGuestConfirmInputId} className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block">
                    Type <span className="font-mono font-bold text-rose-600 dark:text-rose-400">DELETE</span> to confirm:
                  </label>
                  <input
                    id={deleteGuestConfirmInputId}
                    type="text"
                    value={guestDeleteConfirm}
                    onChange={(e) => setGuestDeleteConfirm(e.target.value)}
                    placeholder="DELETE"
                    autoFocus
                    className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-mono font-bold text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 shadow-2xs"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDeleteModalOpen(false);
                      setGuestDeleteConfirm('');
                      setDeleteError(null);
                    }}
                    className="flex-1 py-2 px-4 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isDeleting || guestDeleteConfirm.trim().toUpperCase() !== 'DELETE'}
                    className="flex-1 py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 shadow-xs"
                  >
                    {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
