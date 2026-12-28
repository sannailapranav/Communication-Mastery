import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Globe2,
  Award,
  User,
  LogOut,
  Volume2,
  Play,
  Square,
  Check,
  CheckCircle2,
  Lock,
  Flame,
  Sparkles,
  Zap,
  Sliders,
  Shield,
  BookOpen
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useJourney } from '../../context/JourneyContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { JOURNEY_STAGES } from '../../data/journeyCurriculum';
import { TRANSLATOR_LANGUAGES, SpeechRate } from '../../types/settings';
import { voiceService } from '../../services/voiceService';
import { sound } from '../../services/soundEngine';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLevel?: (levelNumber: number) => void;
}

type ModalTab = 'settings' | 'territories' | 'milestones' | 'account';

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
  onSelectLevel
}) => {
  const { user, logout, updateProfile } = useAuth();
  const { journeyState } = useJourney();
  const { settings, updateSetting } = useUserSettings();

  const [activeTab, setActiveTab] = useState<ModalTab>('settings');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>('');
  const [isPlayingVoiceSample, setIsPlayingVoiceSample] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Sync available speech synthesis voices
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const loadVoices = () => {
        const voices = voiceService.getVoices();
        setAvailableVoices(voices);
        const currentVoice = voiceService.getSelectedVoice();
        if (currentVoice) {
          setSelectedVoiceName(currentVoice.name);
        }
      };

      loadVoices();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }, []);

  // Handle ESC to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentLevel = journeyState?.currentLevel || 1;
  const completedLevelsCount = journeyState?.completedCount ?? journeyState?.totalCompletedLevels ?? 0;

  const handleVoiceTest = () => {
    sound.playClick();
    if (isPlayingVoiceSample) {
      voiceService.stop();
      setIsPlayingVoiceSample(false);
      return;
    }

    setIsPlayingVoiceSample(true);
    const sampleText = 'Welcome to Infirien. Pause, see clearly, and respond with calm conviction.';
    voiceService.speakNatural(sampleText, {
      onEnd: () => setIsPlayingVoiceSample(false),
      onError: () => setIsPlayingVoiceSample(false)
    });
  };

  const handleVoiceSelect = (name: string) => {
    setSelectedVoiceName(name);
    voiceService.setSelectedVoice(name);
    sound.playClick();
  };

  const handleSpeedSelect = (rate: SpeechRate) => {
    sound.playClick();
    updateSetting('speechRate', rate);
  };

  const handleLanguageSelect = (langId: string) => {
    sound.playClick();
    updateSetting('defaultTranslatorLanguage', langId);
  };

  const handleScriptSelect = (script: 'romanized' | 'native') => {
    sound.playClick();
    if (user && !user.isGuest) {
      updateProfile({ scriptPreference: script }).catch(console.warn);
    }
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      sound.playClick();
      await logout();
      onClose();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Milestones Data
  const milestones = [
    {
      id: 'first-step',
      title: 'First Step',
      desc: 'Complete Level 1: Question Intent & Directness',
      tier: 'Bronze',
      unlocked: completedLevelsCount >= 1,
      current: Math.min(1, completedLevelsCount),
      total: 1
    },
    {
      id: 'foundation-architect',
      title: 'Foundation Architect',
      desc: 'Master all 5 levels of World 1 Foundations',
      tier: 'Bronze',
      unlocked: completedLevelsCount >= 5,
      current: Math.min(5, completedLevelsCount),
      total: 5
    },
    {
      id: 'framework-adept',
      title: 'Framework Adept',
      desc: 'Complete World 2: Core Answer Frameworks (PREP, 5W1H, SPR)',
      tier: 'Silver',
      unlocked: completedLevelsCount >= 10,
      current: Math.min(10, completedLevelsCount),
      total: 10
    },
    {
      id: 'conviction-speaker',
      title: 'Conviction Speaker',
      desc: 'Complete World 4: Opinions and Arguments',
      tier: 'Silver',
      unlocked: completedLevelsCount >= 21,
      current: Math.min(21, completedLevelsCount),
      total: 21
    },
    {
      id: 'storyteller',
      title: 'Narrative Craftsman',
      desc: 'Complete World 5: Storytelling & Emotional Resonance',
      tier: 'Gold',
      unlocked: completedLevelsCount >= 28,
      current: Math.min(28, completedLevelsCount),
      total: 28
    },
    {
      id: 'streak-discipline',
      title: 'Daily Discipline',
      desc: 'Maintain a 3-day disciplined habit streak',
      tier: 'Bronze',
      unlocked: true,
      current: 3,
      total: 3
    },
    {
      id: 'master-orator',
      title: 'Master Orator',
      desc: 'Score 90% or higher on any curriculum level',
      tier: 'Gold',
      unlocked: Object.values(journeyState?.levels || {}).some(l => (l.score || 0) >= 90),
      current: Object.values(journeyState?.levels || {}).filter(l => (l.score || 0) >= 90).length,
      total: 1
    },
    {
      id: 'communication-mastery',
      title: 'Grand Master Communicator',
      desc: 'Conquer all 75 levels across all 12 Worlds',
      tier: 'Platinum',
      unlocked: completedLevelsCount >= 75,
      current: completedLevelsCount,
      total: 75
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-subtle-fade">
      <div
        className="relative w-full max-w-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[700px] max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Title and Close Button */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between bg-slate-50/70 dark:bg-zinc-900/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                Settings & Preferences
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Audio mentor voice, languages, world territories, and account
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Tabs Bar */}
        <div className="px-6 border-b border-slate-200 dark:border-zinc-800 flex space-x-1 sm:space-x-2 bg-white dark:bg-zinc-900 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab('settings');
            }}
            className={`py-3 px-3.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'settings'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Settings & Preferences</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab('territories');
            }}
            className={`py-3 px-3.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'territories'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
          >
            <Globe2 className="w-4 h-4" />
            <span>World Territories</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab('milestones');
            }}
            className={`py-3 px-3.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'milestones'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Milestones & Badges</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab('account');
            }}
            className={`py-3 px-3.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'account'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Account</span>
          </button>
        </div>

        {/* Tab Contents Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: Settings & Preferences */}
          {activeTab === 'settings' && (
            <div className="space-y-6 animate-subtle-fade">
              {/* AI Language Selection */}
              <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-850 border border-slate-200/90 dark:border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                      <Globe2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      AI Mentor Language
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Primary translation language for hints, explanations, and coaching.
                    </p>
                  </div>
                  <span className="text-xs font-mono px-2 py-1 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200 dark:border-indigo-800">
                    Active: {settings.defaultTranslatorLanguage}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {TRANSLATOR_LANGUAGES.map((lang) => {
                    const isSelected = settings.defaultTranslatorLanguage === lang.id;
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => handleLanguageSelect(lang.id)}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{lang.label.split('(')[0].trim()}</div>
                        <div className={`text-[11px] truncate ${isSelected ? 'text-indigo-100' : 'text-slate-400 dark:text-zinc-500'}`}>
                          {lang.nativeLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Script Preference */}
              <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-850 border border-slate-200/90 dark:border-zinc-800 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Script Preference
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Choose how regional translations are rendered for your comfort.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleScriptSelect('romanized')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      (user?.scriptPreference || 'romanized') === 'romanized'
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 text-indigo-900 dark:text-indigo-200'
                        : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Romanized English Script</span>
                      {(user?.scriptPreference || 'romanized') === 'romanized' && (
                        <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 block">
                      e.g., "Nenu structured ga matladatanu" (Tenglish / Hinglish)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleScriptSelect('native')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      user?.scriptPreference === 'native'
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 text-indigo-900 dark:text-indigo-200'
                        : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Native Regional Alphabet</span>
                      {user?.scriptPreference === 'native' && (
                        <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 block">
                      e.g., "నేను నిర్మాణపరంగా మాట్లాడతాను" (Original characters)
                    </span>
                  </button>
                </div>
              </div>

              {/* Audio Speed & Mentor Voice */}
              <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-850 border border-slate-200/90 dark:border-zinc-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                      <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      Audio Mentor Voice & Speed
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Configure natural speech synthesis tempo and mentor persona.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleVoiceTest}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isPlayingVoiceSample
                        ? 'bg-rose-600 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {isPlayingVoiceSample ? (
                      <>
                        <Square className="w-3.5 h-3.5" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Test Voice</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Speed selector */}
                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block mb-2 font-semibold">
                    Speech Tempo
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {([0.75, 1.0, 1.25, 1.5] as SpeechRate[]).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => handleSpeedSelect(rate)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${
                          settings.speechRate === rate
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-slate-300'
                        }`}
                      >
                        {rate}x {rate === 1.0 ? '(Normal)' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mentor Voice Select */}
                {availableVoices.length > 0 && (
                  <div>
                    <label className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block mb-2 font-semibold">
                      Mentor Voice Synthesizer
                    </label>
                    <select
                      value={selectedVoiceName}
                      onChange={(e) => handleVoiceSelect(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {availableVoices.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Practice Input Mode & Daily Goal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-850 border border-slate-200/90 dark:border-zinc-800 space-y-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block font-semibold">
                    Practice Default Mode
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateSetting('practiceInputMode', 'VOICE')}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${
                        settings.practiceInputMode === 'VOICE'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300'
                      }`}
                    >
                      Microphone (Voice)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSetting('practiceInputMode', 'TEXT')}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${
                        settings.practiceInputMode === 'TEXT'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300'
                      }`}
                    >
                      Keyboard (Text)
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-850 border border-slate-200/90 dark:border-zinc-800 space-y-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block font-semibold">
                    Daily Habit Target
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: '5_MIN', label: '5 min (Spark)' },
                      { id: '10_MIN', label: '10 min (Steady)' },
                      { id: '15_MIN', label: '15 min (Fast)' },
                      { id: '1_LEVEL', label: '1 Level / day' }
                    ].map((target) => (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => updateSetting('dailyTargetGoal', target.id as any)}
                        className={`py-2 px-2.5 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${
                          settings.dailyTargetGoal === target.id
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300'
                        }`}
                      >
                        {target.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: World Territories */}
          {activeTab === 'territories' && (
            <div className="space-y-4 animate-subtle-fade">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Curriculum World Territories (1–12)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Progressive domains across 75 structured master levels.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {completedLevelsCount} / 75 Levels Completed
                </span>
              </div>

              <div className="grid gap-3">
                {JOURNEY_STAGES.map((stage) => {
                  const [startLvl, endLvl] = stage.levelRange;
                  const totalInStage = endLvl - startLvl + 1;
                  const completedInStage = Array.from(
                    { length: totalInStage },
                    (_, i) => startLvl + i
                  ).filter(lvl => journeyState?.levels?.[lvl]?.status === 'COMPLETED').length;

                  const percent = Math.round((completedInStage / totalInStage) * 100);
                  const isCurrent = currentLevel >= startLvl && currentLevel <= endLvl;
                  const isUnlocked = startLvl <= currentLevel || completedInStage > 0;
                  const isMastered = completedInStage === totalInStage;

                  return (
                    <div
                      key={stage.stageNumber}
                      className={`p-4 rounded-2xl border transition-all ${
                        isCurrent
                          ? 'bg-white dark:bg-zinc-900 border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
                          : isUnlocked
                          ? 'bg-white dark:bg-zinc-900/90 border-slate-200 dark:border-zinc-800 shadow-2xs'
                          : 'bg-slate-50/60 dark:bg-zinc-900/40 border-slate-200/60 dark:border-zinc-800/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                              isMastered
                                ? 'bg-emerald-600 text-white'
                                : isCurrent
                                ? 'bg-indigo-600 text-white'
                                : isUnlocked
                                ? 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                                : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600'
                            }`}
                          >
                            {stage.stageNumber < 10 ? `0${stage.stageNumber}` : stage.stageNumber}
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                                {stage.title}
                              </h4>
                              {isMastered && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800">
                                  Mastered
                                </span>
                              )}
                              {isCurrent && !isMastered && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200 dark:border-indigo-800">
                                  Active Front
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                              {stage.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-mono font-bold text-slate-900 dark:text-zinc-100">
                            {percent}%
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-zinc-500 block">
                            {completedInStage}/{totalInStage} lvls
                          </span>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isMastered
                                ? 'bg-emerald-500'
                                : 'bg-indigo-600 dark:bg-indigo-400'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>

                        {isUnlocked && onSelectLevel && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              onSelectLevel(startLvl);
                              onClose();
                            }}
                            className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            Explore L{startLvl}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Milestones & Badges */}
          {activeTab === 'milestones' && (
            <div className="space-y-4 animate-subtle-fade">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Mastery Milestones & Badges
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Honors unlocked through consistent rhetorical discipline.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" />
                  {milestones.filter(m => m.unlocked).length} Unlocked
                </span>
              </div>

              <div className="grid gap-3">
                {milestones.map((milestone) => {
                  const percent = Math.min(100, Math.round((milestone.current / milestone.total) * 100));
                  return (
                    <div
                      key={milestone.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        milestone.unlocked
                          ? 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 shadow-2xs'
                          : 'bg-slate-50/60 dark:bg-zinc-900/40 border-slate-200/60 dark:border-zinc-800/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              milestone.unlocked
                                ? milestone.tier === 'Platinum'
                                  ? 'bg-purple-600 text-white shadow-xs'
                                  : milestone.tier === 'Gold'
                                  ? 'bg-amber-500 text-white shadow-xs'
                                  : milestone.tier === 'Silver'
                                  ? 'bg-slate-700 text-white'
                                  : 'bg-indigo-600 text-white'
                                : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600'
                            }`}
                          >
                            {milestone.unlocked ? (
                              <Award className="w-5 h-5" />
                            ) : (
                              <Lock className="w-4 h-4" />
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                                {milestone.title}
                              </h4>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
                                {milestone.tier}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                              {milestone.desc}
                            </p>
                          </div>
                        </div>

                        {milestone.unlocked ? (
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Earned</span>
                          </div>
                        ) : (
                          <span className="text-xs font-mono font-bold text-slate-400 dark:text-zinc-500">
                            {milestone.current}/{milestone.total}
                          </span>
                        )}
                      </div>

                      {/* Progress bar if not yet unlocked */}
                      {!milestone.unlocked && (
                        <div className="mt-3">
                          <div className="h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-slate-400 dark:bg-zinc-600 rounded-full"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: Account */}
          {activeTab === 'account' && (
            <div className="space-y-6 animate-subtle-fade">
              <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-850 border border-slate-200/90 dark:border-zinc-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  Account Overview
                </h3>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-400">Full Name</span>
                    <span className="font-semibold text-slate-900 dark:text-zinc-100">
                      {user?.displayName || 'Learner'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-400">Email Address</span>
                    <span className="font-semibold text-slate-900 dark:text-zinc-100">
                      {user?.email || 'Guest User'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-400">Role</span>
                    <span className="font-mono px-2 py-0.5 rounded bg-slate-200/60 dark:bg-zinc-700 text-slate-800 dark:text-zinc-200 font-semibold uppercase text-[10px]">
                      {user?.role || 'Learner'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-slate-500 dark:text-zinc-400">Account Type</span>
                    <span className="font-semibold text-slate-900 dark:text-zinc-100">
                      {user?.isGuest ? 'Guest Session' : 'Verified Google / Supabase Account'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Sign out section */}
              <div className="p-5 rounded-2xl bg-rose-50/40 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                    Session & Sign Out
                  </h4>
                  <p className="text-xs text-rose-700/80 dark:text-rose-300/80">
                    Securely end your current session and return to the login screen.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isLoggingOut ? 'Signing out...' : 'Sign Out of Infirien'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
