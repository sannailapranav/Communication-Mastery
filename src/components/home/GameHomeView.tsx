import React, { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useJourney } from '../../context/JourneyContext';
import { JOURNEY_LEVELS, JOURNEY_STAGES, getStageForLevel } from '../../data/journeyCurriculum';
import {
  Compass,
  ArrowRight,
  Shield,
  Volume2,
  Brain,
  MessagesSquare,
  Sparkles,
  Eye,
  ShieldAlert,
  Crown,
  Play,
  CheckCircle2
} from 'lucide-react';
import { sound } from '../../services/soundEngine';

interface GameHomeViewProps {
  onEnterJourney: () => void;
  onEnterLevel: (levelNum: number) => void;
  onOpenFrameworks: () => void;
}

export const GameHomeView: React.FC<GameHomeViewProps> = ({
  onEnterJourney,
  onEnterLevel,
  onOpenFrameworks
}) => {
  const { user } = useAuth();
  const { journeyState } = useJourney();

  const currentLevelNum = journeyState?.currentLevel || 1;
  const currentLevelData = JOURNEY_LEVELS[currentLevelNum];
  const completedCount = journeyState?.completedCount ?? journeyState?.totalCompletedLevels ?? 0;
  const totalLevels = 75;
  const progressPercent = Math.min(100, Math.round((completedCount / totalLevels) * 100));

  const currentStage = getStageForLevel(currentLevelNum);

  useEffect(() => {
    sound.setMood('map');
  }, []);

  const stageIcons: Record<number, any> = {
    1: Shield,
    2: Volume2,
    3: Brain,
    4: MessagesSquare,
    5: Sparkles,
    6: Eye,
    7: ShieldAlert,
    8: Crown,
    9: Sparkles,
    10: Shield,
    11: Brain,
    12: Crown
  };

  const StageIcon = stageIcons[currentStage?.stageNumber || 1] || Compass;

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-between py-6 sm:py-10 px-4 sm:px-6 max-w-5xl mx-auto">
      {/* Subtle ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-600/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Expedition Gate */}
      <div className="relative z-10 text-center space-y-6 pt-4 sm:pt-8">
        {/* Territory Eyebrow */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs font-mono font-bold text-slate-700 dark:text-zinc-300 shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>TERRITORY 0{currentStage?.stageNumber || 1} · {currentStage?.title.toUpperCase()}</span>
        </div>

        {/* Level Announcement */}
        <div className="space-y-3">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-500 dark:text-zinc-400 font-bold block">
            Welcome, {user?.displayName || 'Learner'}
          </span>
          <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50 max-w-3xl mx-auto">
            Level {currentLevelNum < 10 ? '0' + currentLevelNum : currentLevelNum}
            <span className="block text-2xl sm:text-3xl font-display font-bold text-indigo-600 dark:text-indigo-400 mt-2">
              "{currentLevelData?.title || 'Point First (PREP)'}"
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-300 max-w-lg mx-auto leading-relaxed">
            {currentLevelData?.subtitle || currentLevelData?.frameworkFormula || 'Lead with the core message before unpacking reasons and evidence.'}
          </p>
        </div>

        {/* Primary Action: ENTER LEVEL */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => {
              sound.playWhoosh();
              onEnterLevel(currentLevelNum);
            }}
            className="w-full sm:w-auto flex-1 px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-mono font-bold text-xs sm:text-sm tracking-wider uppercase transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2.5 hover:scale-105 active:scale-95 cursor-pointer ring-1 ring-indigo-400/30"
          >
            <Play className="w-4 h-4 fill-white text-white" />
            <span>Enter Level {currentLevelNum}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onEnterJourney();
            }}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 font-mono font-bold text-xs sm:text-sm tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-2xs hover:-translate-y-0.5 active:scale-95 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>World Map</span>
          </button>
        </div>
      </div>

      {/* Territory Progression Strip */}
      <div className="relative z-10 mt-8 p-6 rounded-2xl bg-white/90 dark:bg-zinc-900/90 border border-slate-200/90 dark:border-zinc-800 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-zinc-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-2xs">
              <StageIcon className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-zinc-400 block font-bold">Active Territory</span>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">{currentStage?.title}</h3>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5 w-full sm:w-auto">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-zinc-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-slate-900 dark:text-zinc-100 font-bold">{completedCount}</span>
              <span className="text-slate-400 dark:text-zinc-500">/</span>
              <span>{totalLevels} Mastered</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold ml-1">({progressPercent}%)</span>
            </div>
            <div className="w-full sm:w-48 h-2 bg-slate-100 dark:bg-zinc-950 rounded-full overflow-hidden border border-slate-200 dark:border-zinc-800">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(completedCount > 0 ? 3 : 0, progressPercent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Territory Grid */}
        <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {JOURNEY_STAGES.slice(0, 4).map(st => {
            const stageMeta = journeyState?.stages?.find(s => s.id === st.id);
            const isCompleted = stageMeta?.isCompleted ?? (currentLevelNum > st.levelRange[1]);
            const isUnlocked = stageMeta?.isUnlocked ?? (st.stageNumber === 1 || currentLevelNum >= st.levelRange[0]);
            const isCurrent = currentLevelNum >= st.levelRange[0] && currentLevelNum <= st.levelRange[1];

            return (
              <div
                key={st.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between transition-all ${
                  isCurrent
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/30 border-indigo-400 dark:border-indigo-600/70 shadow-xs'
                    : isCompleted
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300'
                    : !isUnlocked
                    ? 'bg-slate-50/60 dark:bg-zinc-950/40 border-slate-200 dark:border-zinc-850 text-slate-400 dark:text-zinc-600 opacity-60'
                    : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="font-bold">W0{st.stageNumber}</span>
                  {isCompleted ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓ DONE</span>
                  ) : isCurrent ? (
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">ACTIVE</span>
                  ) : isUnlocked ? (
                    <span className="text-slate-500 dark:text-zinc-400 font-medium">READY</span>
                  ) : (
                    <span>🔒 LOCKED</span>
                  )}
                </div>
                <span className="font-display font-bold text-slate-900 dark:text-zinc-100 mt-1.5 truncate">
                  {st.title}
                </span>
                <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                  {stageMeta ? `${stageMeta.completedLevels}/${stageMeta.totalLevels}` : `Levels ${st.levelRange[0]}-${st.levelRange[1]}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
