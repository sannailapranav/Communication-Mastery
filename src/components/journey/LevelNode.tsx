import React from 'react';
import { Check, Lock, Play, Compass } from 'lucide-react';
import { JourneyLevelStatus } from '../../types';
import { sound } from '../../services/soundEngine';

interface LevelNodeProps {
  levelNumber: number;
  title: string;
  subtitle?: string;
  status: JourneyLevelStatus;
  score?: number;
  isCurrentTarget?: boolean;
  align?: 'left' | 'center' | 'right';
  xPercent: number; // 20 to 80%
  onSelect: (levelNumber: number) => void;
}

export const LevelNode: React.FC<LevelNodeProps> = ({
  levelNumber,
  title,
  subtitle,
  status,
  score,
  isCurrentTarget = false,
  xPercent,
  onSelect
}) => {
  const isCompleted = status === 'COMPLETED';
  const isAvailable = status === 'AVAILABLE' || status === 'IN_PROGRESS';
  const isLocked = status === 'LOCKED';

  const handleClick = (e: React.MouseEvent) => {
    if (isLocked) {
      sound.playClick();
      onSelect(levelNumber); // Opens informative locked prerequisite modal
      return;
    }
    if (isCompleted) {
      sound.playClick();
    } else if (isCurrentTarget || isAvailable) {
      sound.playNodeSelect();
    }
    onSelect(levelNumber);
  };

  return (
    <div
      id={`journey-node-${levelNumber}`}
      className={`relative flex flex-col items-center my-5 group select-none transition-transform ${
        isLocked ? 'opacity-70' : ''
      }`}
      style={{
        left: `${xPercent}%`,
        transform: 'translateX(-50%)',
        position: 'relative'
      }}
    >
      {/* Current Active Indicator Tag */}
      {isCurrentTarget && (
        <div className="absolute -top-7 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-mono font-extrabold uppercase tracking-wider shadow-md shadow-amber-500/30 ring-1 ring-amber-400 z-20 flex items-center gap-1 animate-pulse">
          <Compass className="w-3 h-3 text-slate-950 stroke-[2.5]" />
          <span>Active Target</span>
        </div>
      )}

      {/* Main Node Disc — Tactical Editorial Seal with guaranteed 48px min touch target */}
      <button
        type="button"
        disabled={isLocked}
        onClick={handleClick}
        className={`relative min-w-[48px] min-h-[48px] w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all duration-200 z-10 hover:-translate-y-0.5 active:scale-95 ${
          isLocked
            ? 'bg-slate-100 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed shadow-none'
            : isCurrentTarget
            ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 border-2 border-amber-300 ring-4 ring-amber-400/30 dark:ring-amber-500/30 shadow-lg shadow-amber-500/25 scale-105 cursor-pointer font-extrabold'
            : isCompleted
            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-2 border-emerald-500 dark:border-emerald-400 text-emerald-800 dark:text-emerald-200 hover:border-emerald-600 dark:hover:border-emerald-300 hover:shadow-md hover:shadow-emerald-500/15 cursor-pointer'
            : isAvailable
            ? 'bg-white dark:bg-zinc-900 border-2 border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-zinc-100 hover:border-indigo-500 dark:hover:border-indigo-400 hover:shadow-md cursor-pointer'
            : 'bg-slate-100 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed'
        }`}
        aria-disabled={isLocked}
        title={isLocked ? `Level ${levelNumber} is Locked. Complete Level ${levelNumber - 1} with a passing score first.` : `Level ${levelNumber}: ${title}`}
      >
        {isCompleted ? (
          <div className="flex flex-col items-center">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 stroke-[3]" />
            <span className="text-[10px] font-mono font-bold text-emerald-800 dark:text-emerald-300">{levelNumber}</span>
          </div>
        ) : isCurrentTarget ? (
          <div className="flex flex-col items-center">
            <Play className="w-3.5 h-3.5 fill-slate-950 text-slate-950 ml-0.5" />
            <span className="text-[10px] font-mono font-extrabold text-slate-950">{levelNumber}</span>
          </div>
        ) : isAvailable ? (
          <span className="font-mono font-bold text-sm text-slate-900 dark:text-zinc-100">{levelNumber}</span>
        ) : (
          <div className="flex flex-col items-center">
            <Lock className="w-4 h-4 text-slate-400 dark:text-zinc-600 stroke-[2.5]" />
            <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-600">{levelNumber}</span>
          </div>
        )}
      </button>

      {/* Info Plate */}
      <div
        onClick={handleClick}
        className={`mt-2 px-2.5 sm:px-3 py-1.5 rounded-xl border text-center max-w-[140px] sm:max-w-[190px] transition-all backdrop-blur-sm ${
          isLocked
            ? 'bg-slate-50/80 dark:bg-zinc-900/40 border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed'
            : isCurrentTarget
            ? 'bg-white/95 dark:bg-zinc-900/95 border-amber-400 dark:border-amber-500/60 text-slate-950 dark:text-zinc-50 shadow-md shadow-amber-500/10 ring-1 ring-amber-400/20 cursor-pointer'
            : isCompleted
            ? 'bg-white/95 dark:bg-zinc-900/90 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 hover:border-emerald-300 dark:hover:border-emerald-500/50 hover:shadow-xs cursor-pointer'
            : isAvailable
            ? 'bg-white/95 dark:bg-zinc-900/90 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-xs cursor-pointer'
            : 'bg-slate-50 dark:bg-zinc-900/50 border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed'
        }`}
      >
        <div className={`text-[11px] sm:text-xs font-display font-bold tracking-tight truncate flex items-center justify-center gap-1 ${
          isLocked ? 'text-slate-400 dark:text-zinc-500' : isCurrentTarget ? 'text-amber-700 dark:text-amber-300' : 'text-slate-900 dark:text-zinc-100'
        }`}>
          {isLocked && <Lock className="w-2.5 h-2.5 text-slate-400 dark:text-zinc-500 shrink-0" />}
          <span>{title}</span>
        </div>
        <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono truncate mt-0.5">
          {isLocked ? `Locked • L${levelNumber - 1} required` : (subtitle || '')}
        </div>
      </div>
    </div>
  );
};
