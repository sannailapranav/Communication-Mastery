import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Lock,
  ArrowRight,
  Shield,
  ChevronRight,
  MapPin,
  CheckCircle2,
  LayoutGrid,
  Route
} from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { LevelNode } from './LevelNode';
import { LevelCardNode } from './LevelCardNode';
import { JOURNEY_LEVELS, JOURNEY_STAGES, getStageForLevel, CURRICULUM_LOCKING_ENABLED } from '../../data/journeyCurriculum';
import { sound } from '../../services/soundEngine';

interface JourneyMapProps {
  onSelectLevel: (levelNumber: number) => void;
}

export const JourneyMap: React.FC<JourneyMapProps> = ({ onSelectLevel }) => {
  const { journeyState, isLoading } = useJourney();
  const { settings, updateSetting } = useUserSettings();
  const [selectedStageTab, setSelectedStageTab] = useState<number | null>(null);
  const [lockedModalData, setLockedModalData] = useState<{
    levelNumber: number;
    title: string;
    prevLevelNumber: number;
    targetToPlay: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const isDetailedView = settings.displayDensity === 'DETAILED';

  const currentLevelNumber = journeyState?.currentLevel || 1;
  const currentStage = getStageForLevel(currentLevelNumber);
  const currentLevelData = JOURNEY_LEVELS[currentLevelNumber];
  const completedCount = journeyState?.completedCount ?? journeyState?.totalCompletedLevels ?? 0;
  const totalLevels = 75;
  const progressPercent = Math.min(100, Math.round((completedCount / totalLevels) * 100));

  // Set ambient audio
  useEffect(() => {
    sound.setMood('map');
  }, []);

  // Smooth scroll to current active level node
  useEffect(() => {
    if (journeyState && currentLevelNumber) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`journey-node-${currentLevelNumber}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [currentLevelNumber, selectedStageTab]);

  const handleLevelSelect = (levelNumber: number) => {
    const record = journeyState?.levels[levelNumber];
    const isLocked = CURRICULUM_LOCKING_ENABLED && (!record || record.status === 'LOCKED');

    if (isLocked) {
      sound.playClick();
      const prev = levelNumber > 1 ? levelNumber - 1 : 1;
      const prevRecord = journeyState?.levels[prev];
      const targetToPlay = (prevRecord && prevRecord.status !== 'LOCKED') ? prev : currentLevelNumber;

      setLockedModalData({
        levelNumber,
        title: JOURNEY_LEVELS[levelNumber]?.title || `Level ${levelNumber}`,
        prevLevelNumber: prev,
        targetToPlay
      });
      return;
    }

    onSelectLevel(levelNumber);
  };

  const scrollToStage = (stageNum: number) => {
    sound.playClick();
    setSelectedStageTab(stageNum);
    const el = document.getElementById(`world-territory-${stageNum}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Coordinates sequence: rhythmic winding path safely constrained for mobile viewports
  const getXPercentForLevel = (lvl: number): number => {
    const pattern = [28, 42, 60, 72, 60, 44, 30, 24, 36, 52, 68, 72, 60, 44, 28, 24];
    return pattern[(lvl - 1) % pattern.length];
  };

  const displayStages = journeyState?.stages && journeyState.stages.length > 0
    ? journeyState.stages
    : JOURNEY_STAGES;

  if (isLoading && !journeyState) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-2">
          <div className="w-6 h-6 border-2 border-zinc-800 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-mono text-xs tracking-wider text-zinc-500 uppercase">
            Loading Curriculum Map...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative pb-24 space-y-6">
      {/* Locked Prerequisite Notification Modal */}
      {lockedModalData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl animate-subtle-fade">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-700 dark:text-zinc-300">
              <Lock className="w-5 h-5" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 font-bold">
                Sequential Prerequisite
              </span>
              <h3 className="text-lg font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
                Level {lockedModalData.levelNumber} is Locked
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Complete Level {lockedModalData.prevLevelNumber}:{' '}
                <strong className="font-bold text-slate-900 dark:text-zinc-200">
                  {JOURNEY_LEVELS[lockedModalData.prevLevelNumber]?.title}
                </strong>{' '}
                first to unlock this level.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setLockedModalData(null);
                  onSelectLevel(lockedModalData.targetToPlay);
                }}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-display font-bold text-xs uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Play Level {lockedModalData.targetToPlay}</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setLockedModalData(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MAP HEADER / EXPEDITION BANNER */}
      {/* ========================================================================= */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/90 p-6 sm:p-7 shadow-xs">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-[10px] font-mono font-bold tracking-wider text-slate-700 dark:text-zinc-300 uppercase">
                World Map · 75 Levels
              </span>
              <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono font-medium">
                World {currentStage?.stageNumber} of 12
              </span>
              {!CURRICULUM_LOCKING_ENABLED && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-300 uppercase">
                  All Levels Unlocked
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                Infirien Journey
              </h1>
              <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-zinc-400">
                Pause. See Clearly. Respond.
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed max-w-xl">
              Currently on{' '}
              <strong className="text-slate-900 dark:text-zinc-100 font-bold">
                Level {currentLevelNumber}: {currentLevelData?.title || 'Point First (PREP)'}
              </strong>{' '}
              in <span className="text-slate-800 dark:text-zinc-300 font-medium">World {currentStage?.stageNumber} ({currentStage?.title})</span>.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-mono text-slate-500 dark:text-zinc-400">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <span>
                  <strong className="text-slate-900 dark:text-zinc-100 font-bold">{completedCount}</strong> of {totalLevels} Mastered
                </span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-slate-400 dark:text-zinc-500" />
                <span>{!CURRICULUM_LOCKING_ENABLED ? 'Free Exploration' : 'Sequential Curriculum'}</span>
              </div>
            </div>
          </div>

          {/* Enter Current Level Action */}
          <div className="flex flex-col sm:flex-row md:flex-col items-stretch md:items-end gap-3 shrink-0">
            <button
              type="button"
              id="cta-continue-journey-map"
              onClick={() => {
                sound.playWhoosh();
                onSelectLevel(currentLevelNumber);
              }}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-display font-extrabold text-xs sm:text-sm tracking-wide uppercase transition-all shadow-md shadow-indigo-500/20 ring-1 ring-indigo-400/30 flex items-center justify-center gap-2 group hover:-translate-y-0.5 active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white text-white" />
              <span>Resume Level {currentLevelNumber}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="w-full md:w-48 bg-slate-50 dark:bg-zinc-800/80 rounded-xl p-2.5 border border-slate-200 dark:border-zinc-700">
              <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-zinc-400 mb-1">
                <span>Progress</span>
                <span className="text-slate-900 dark:text-zinc-100 font-bold">{progressPercent}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500 shadow-xs shadow-emerald-500/50"
                  style={{ width: `${Math.max(completedCount > 0 ? 2 : 0, progressPercent)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* World Fast Switcher Tabs & Density Toggle */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pb-1">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-1 min-w-0 py-0.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setSelectedStageTab(null);
              const el = document.getElementById(`journey-node-${currentLevelNumber}`);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedStageTab === null
                ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-xs'
                : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-800'
            }`}
          >
            All Worlds (1–12)
          </button>

          {displayStages.map((stg) => {
            const isCurrent = currentStage?.stageNumber === stg.stageNumber;
            const isSelected = selectedStageTab === stg.stageNumber;

            return (
              <button
                key={stg.id || stg.stageNumber}
                type="button"
                onClick={() => scrollToStage(stg.stageNumber)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-bold shadow-xs'
                    : isCurrent
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 font-bold'
                    : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-800 font-medium'
                }`}
              >
                <span>W{stg.stageNumber}:</span>
                <span>{stg.title}</span>
                {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
              </button>
            );
          })}
        </div>

        {/* Curriculum Map Display Density Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl border border-slate-200 dark:border-zinc-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              updateSetting('displayDensity', 'COMPACT');
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              !isDetailedView
                ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-2xs font-bold'
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
            title="Compact Trail View"
          >
            <Route className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Compact</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              updateSetting('displayDensity', 'DETAILED');
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              isDetailedView
                ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-2xs font-bold'
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
            title="Detailed Cards View"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cards</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* THE CONTINUOUS WORLD JOURNEY MAP CANVAS */}
      {/* ========================================================================= */}
      <div className="relative rounded-3xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 overflow-hidden shadow-xs p-4 sm:p-8 transition-colors duration-200">
        {displayStages.map((stg) => {
          const isSelected = selectedStageTab === null || selectedStageTab === stg.stageNumber;
          if (!isSelected) return null;

          const [startLvl, endLvl] = stg.levelRange;
          const stageLevels = Array.from(
            { length: endLvl - startLvl + 1 },
            (_, i) => startLvl + i
          );

          return (
            <div
              key={stg.id || stg.stageNumber}
              id={`world-territory-${stg.stageNumber}`}
              className="relative my-8 pt-4 pb-12 border-b border-slate-100 dark:border-zinc-800/80 last:border-b-0"
            >
              {/* Territory Landmark Header */}
              <div className="relative mb-8 text-center space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-[10px] font-mono tracking-wider text-slate-700 dark:text-zinc-300 uppercase font-bold shadow-2xs">
                  <MapPin className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                  <span>
                    WORLD 0{stg.stageNumber} · LEVELS {startLvl} TO {endLvl}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-display font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                  {stg.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                  {stg.subtitle}
                </p>
              </div>

              {isDetailedView ? (
                /* Detailed Cards Grid Layout */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 max-w-5xl mx-auto">
                  {stageLevels.map((lvl) => {
                    const record = journeyState?.levels[lvl];
                    const status = record?.status || (lvl === 1 ? 'AVAILABLE' : 'LOCKED');
                    const isCurrent = lvl === currentLevelNumber;
                    const levelData = JOURNEY_LEVELS[lvl];

                    return (
                      <LevelCardNode
                        key={`level-card-${lvl}`}
                        levelNumber={lvl}
                        title={levelData?.title || `Level ${lvl}`}
                        subtitle={levelData?.subtitle}
                        status={status}
                        estimatedMinutes={levelData?.estimatedMinutes || 8}
                        score={record?.score}
                        isCurrentTarget={isCurrent}
                        onSelect={handleLevelSelect}
                      />
                    );
                  })}
                </div>
              ) : (
                /* Sequential Winding Path of Compact Level Nodes */
                <div className="relative w-full max-w-2xl mx-auto min-h-[380px]">
                  {/* SVG Connecting Guide Path */}
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none stroke-slate-300 dark:stroke-zinc-700"
                    style={{ minHeight: `${stageLevels.length * 96}px` }}
                  >
                    {/* Subtle connecting lines */}
                    {stageLevels.map((lvl, idx) => {
                      if (idx === stageLevels.length - 1) return null;
                      const nextLvl = lvl + 1;
                      const x1 = `${getXPercentForLevel(lvl)}%`;
                      const y1 = idx * 102 + 36;
                      const x2 = `${getXPercentForLevel(nextLvl)}%`;
                      const y2 = (idx + 1) * 102 + 36;

                      return (
                        <line
                          key={`path-line-${lvl}`}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeDasharray="4 4"
                          className="opacity-70 dark:opacity-60"
                        />
                      );
                    })}
                  </svg>

                  {/* Render Level Nodes */}
                  <div className="relative flex flex-col space-y-4">
                    {stageLevels.map((lvl) => {
                      const record = journeyState?.levels[lvl];
                      const status = record?.status || (lvl === 1 ? 'AVAILABLE' : 'LOCKED');
                      const isCurrent = lvl === currentLevelNumber;
                      const levelData = JOURNEY_LEVELS[lvl];
                      const xPercent = getXPercentForLevel(lvl);

                      return (
                        <LevelNode
                          key={`level-node-${lvl}`}
                          levelNumber={lvl}
                          title={levelData?.title || `Level ${lvl}`}
                          subtitle={levelData?.subtitle}
                          status={status}
                          score={record?.score}
                          isCurrentTarget={isCurrent}
                          xPercent={xPercent}
                          onSelect={handleLevelSelect}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
