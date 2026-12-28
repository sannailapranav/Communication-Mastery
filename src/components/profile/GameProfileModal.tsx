import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useJourney } from '../../context/JourneyContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import {
  X,
  Shield,
  Compass,
  Award,
  BookOpen,
  Sparkles,
  Sliders,
  CheckCircle2,
  Lock,
  ChevronRight,
  LogOut
} from 'lucide-react';
import { sound } from '../../services/soundEngine';
import { JOURNEY_STAGES, getStageForLevel } from '../../data/journeyCurriculum';
import { SettingsView } from '../settings/SettingsView';
import { AVATAR_BADGES } from '../../types/settings';
import { clearAuthStorage } from '../../services/api';
import { signOutSupabase } from '../../services/supabase';

interface GameProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLevel: (lvl: number) => void;
  initialTab?: 'settings' | 'journey' | 'discoveries';
}

export const GameProfileModal: React.FC<GameProfileModalProps> = ({
  isOpen,
  onClose,
  onSelectLevel,
  initialTab = 'settings'
}) => {
  const { user, logout } = useAuth();
  const { journeyState } = useJourney();
  const { settings } = useUserSettings();

  const handleSignOut = async () => {
    sound.playClick();
    onClose();
    await logout('/login');
  };

  const [activeTab, setActiveTab] = useState<'settings' | 'journey' | 'discoveries'>(initialTab);

  if (!isOpen) return null;

  const currentLevelNum = journeyState?.currentLevel || 1;
  const currentStage = getStageForLevel(currentLevelNum);

  const completedCount = journeyState?.completedCount ?? journeyState?.totalCompletedLevels ?? 0;
  const totalLevels = 75;

  const activeAvatar = AVATAR_BADGES.find(b => b.id === settings.avatarBadge) || AVATAR_BADGES[0];

  const discoveries = [
    {
      id: 'd1',
      title: 'First Step',
      desc: 'Completed your first communication framework lesson.',
      unlocked: completedCount >= 1,
      icon: Compass,
      tier: 'Bronze'
    },
    {
      id: 'd2',
      title: 'Direct Answers',
      desc: 'Mastered World 01 (Point First & PREP Architecture).',
      unlocked: completedCount >= 6,
      icon: Shield,
      tier: 'Silver'
    },
    {
      id: 'd3',
      title: 'Thinking Architecture',
      desc: 'Mastered World 02 (Pyramid Principle & Grouping).',
      unlocked: completedCount >= 12,
      icon: BookOpen,
      tier: 'Silver'
    },
    {
      id: 'd4',
      title: 'Conversational Fluency',
      desc: 'Mastered World 03 (Active Listening & Echoing).',
      unlocked: completedCount >= 18,
      icon: Sparkles,
      tier: 'Gold'
    },
    {
      id: 'd5',
      title: 'Master Communicator',
      desc: 'Mastered World 05 (High-Stakes Persuasion & Debate).',
      unlocked: completedCount >= 30,
      icon: Award,
      tier: 'Platinum'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-subtle-fade">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[740px] max-h-[92vh] transition-colors duration-200">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${activeAvatar.bg} ${activeAvatar.text} font-mono font-bold text-sm flex items-center justify-center shadow-xs border border-slate-200/60 dark:border-slate-700`}>
              {user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'IN'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {user?.displayName || 'Learner'}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-200 dark:border-emerald-800">
                  Level {currentLevelNum}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">Account:</span>
                <span
                  id="profile-modal-active-email"
                  className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-800 truncate max-w-[170px] sm:max-w-xs"
                  title={user?.email || 'No email attached'}
                >
                  {user?.email || (user?.isGuest ? 'Guest Learner' : 'No account email')}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                {completedCount} / {totalLevels} Levels Mastered · World {currentStage.stageNumber}: {currentStage.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="profile-modal-signout-btn"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-800/80 hover:bg-rose-50/50 dark:hover:bg-rose-950/30 text-xs font-bold transition-all cursor-pointer shadow-2xs"
              title="Sign out and switch to another account"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Out / Switch Account</span>
              <span className="sm:hidden">Sign Out</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shadow-2xs"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Top Tab Bar */}
        <div className="flex items-center gap-2 px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab('settings');
            }}
            className={`px-4 py-2 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'settings'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Settings & Preferences</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab('journey');
            }}
            className={`px-4 py-2 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'journey'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>World Territories</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab('discoveries');
            }}
            className={`px-4 py-2 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'discoveries'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Milestones & Badges ({discoveries.filter(d => d.unlocked).length}/{discoveries.length})</span>
          </button>
        </div>

        {/* Content Area */}
        <div className={`flex-1 min-h-0 bg-white dark:bg-slate-900 ${activeTab === 'settings' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto'}`}>
          {activeTab === 'settings' && (
            <SettingsView
              onClose={onClose}
              onNavigateToJourney={() => {
                onClose();
                onSelectLevel(1);
              }}
            />
          )}

          {activeTab === 'journey' && (
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-mono uppercase text-slate-500 dark:text-slate-400 block font-semibold">Total Progress</span>
                    <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                      {completedCount} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">of {totalLevels} Levels</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onSelectLevel(currentLevelNum);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold hover:bg-slate-800 dark:hover:bg-white transition-colors shadow-xs cursor-pointer"
                  >
                    Resume L{currentLevelNum}
                  </button>
                </div>

                {/* Reactive Daily Target Goal Display */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-mono uppercase text-slate-500 dark:text-slate-400 block font-semibold">Daily Practice Target</span>
                    <span className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 mt-0.5">
                      {settings.dailyTargetGoal === '5_MIN' && '5 mins / day (Spark)'}
                      {settings.dailyTargetGoal === '10_MIN' && '10 mins / day (Steady)'}
                      {settings.dailyTargetGoal === '15_MIN' && '15 mins / day (Accelerated)'}
                      {settings.dailyTargetGoal === '1_LEVEL' && '1 Level / day (Daily Mastery)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setActiveTab('settings');
                    }}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Adjust
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Curriculum Worlds Overview
                </h3>

                <div className="grid gap-2">
                  {JOURNEY_STAGES.map((stage) => {
                    const isCurrentStage = currentStage.stageNumber === stage.stageNumber;
                    const stageStart = stage.levelRange[0];
                    const stageEnd = stage.levelRange[1];
                    const stageLevels = Array.from(
                      { length: stageEnd - stageStart + 1 },
                      (_, i) => stageStart + i
                    );
                    const completedInStage = stageLevels.filter(lvl =>
                      journeyState?.levels?.[lvl]?.status === 'COMPLETED'
                    ).length;
                    const isUnlocked = stageStart <= (journeyState?.currentLevel || 1);

                    return (
                      <div
                        key={stage.stageNumber}
                        className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                          isCurrentStage
                            ? 'bg-white dark:bg-slate-800 border-2 border-slate-900 dark:border-slate-100 shadow-sm'
                            : isUnlocked
                            ? 'bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                            : 'bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                              isCurrentStage
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                                : isUnlocked
                                ? 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200/60 dark:border-slate-600'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600'
                            }`}
                          >
                            {stage.stageNumber < 10 ? `0${stage.stageNumber}` : stage.stageNumber}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                {stage.title}
                              </h4>
                              {isCurrentStage && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800">
                                  Current
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              Levels {stageStart} - {stageEnd} · {completedInStage} of {stageLevels.length} Done
                            </span>
                          </div>
                        </div>

                        {isUnlocked && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              onSelectLevel(stageStart);
                            }}
                            className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'discoveries' && (
            <div className="p-6 space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Unlock prestigious achievements by advancing through curriculum stages and completing practice drills.
              </p>

              {discoveries.map((disc) => {
                const Icon = disc.icon;
                return (
                  <div
                    key={disc.id}
                    className={`p-3.5 rounded-2xl border flex items-center gap-3.5 transition-all ${
                      disc.unlocked
                        ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-2xs'
                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 opacity-60'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        disc.unlocked
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {disc.title}
                        </h4>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-600">
                          {disc.tier}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {disc.desc}
                      </p>
                    </div>
                    {disc.unlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
