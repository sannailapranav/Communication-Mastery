import React from 'react';
import { CheckCircle2, Lock, Play, ArrowRight, Star } from 'lucide-react';
import { JourneyLevelStatus } from '../../types';

interface LevelCardNodeProps {
  key?: React.Key;
  levelNumber: number;
  title: string;
  subtitle?: string;
  status: JourneyLevelStatus;
  estimatedMinutes?: number;
  score?: number;
  isCurrentTarget?: boolean;
  onSelect: (levelNumber: number) => void;
}

export const LevelCardNode: React.FC<LevelCardNodeProps> = ({
  levelNumber,
  title,
  subtitle,
  status,
  estimatedMinutes = 8,
  score,
  isCurrentTarget = false,
  onSelect
}) => {
  const isCompleted = status === 'COMPLETED';
  const isAvailable = status === 'AVAILABLE' || status === 'IN_PROGRESS';
  const isLocked = status === 'LOCKED';

  return (
    <div
      id={`journey-node-${levelNumber}`}
      onClick={isLocked ? undefined : () => onSelect(levelNumber)}
      className={`relative group rounded-2xl p-5 border transition-all duration-200 select-none hover:-translate-y-0.5 active:scale-[0.98] ${
        isCurrentTarget
          ? 'bg-amber-50/80 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50 shadow-md shadow-amber-500/15 ring-2 ring-amber-400/40 cursor-pointer'
          : isCompleted
          ? 'bg-white dark:bg-zinc-900/90 border-slate-200/90 dark:border-zinc-800 shadow-xs hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-500/60 cursor-pointer'
          : isAvailable
          ? 'bg-white dark:bg-zinc-900/90 border-slate-200/90 dark:border-zinc-800 shadow-xs hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-500/60 cursor-pointer'
          : 'bg-slate-50/80 dark:bg-zinc-900/40 border-slate-200/60 dark:border-zinc-800/50 opacity-65 cursor-not-allowed'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {/* Status Badge / Icon */}
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center font-mono text-sm font-bold transition-all shrink-0 shadow-xs ${
              isCompleted
                ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-emerald-500/25 ring-1 ring-emerald-400/30'
                : isCurrentTarget
                ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/30 ring-2 ring-amber-300/60 animate-pulse'
                : isAvailable
                ? 'bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700'
                : 'bg-slate-100 dark:bg-zinc-900 text-slate-400 dark:text-zinc-600 border border-slate-200 dark:border-zinc-800'
            }`}
          >
            {isCompleted ? (
              <CheckCircle2 className="w-5 h-5 text-white stroke-[2.5]" />
            ) : isLocked ? (
              <Lock className="w-4 h-4 text-slate-400 dark:text-zinc-500" />
            ) : (
              <span>{levelNumber}</span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono tracking-wider uppercase text-slate-500 dark:text-zinc-400 font-bold">
                Level {levelNumber}
              </span>
              {isCurrentTarget && (
                <span className="px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40 rounded-full shadow-xs">
                  Current Target
                </span>
              )}
              {status === 'IN_PROGRESS' && !isCurrentTarget && (
                <span className="px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 rounded-full">
                  In Progress
                </span>
              )}
            </div>
            <h4
              className={`text-sm sm:text-base font-extrabold tracking-tight mt-0.5 transition-colors line-clamp-1 ${
                isLocked
                  ? 'text-slate-400 dark:text-zinc-500'
                  : 'text-slate-900 dark:text-zinc-50 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
              }`}
            >
              {title}
            </h4>
          </div>
        </div>

        {/* Right side status / score */}
        <div className="text-right flex flex-col items-end shrink-0">
          {isCompleted && score ? (
            <div className="flex items-center gap-1 text-xs font-mono font-bold px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg shadow-2xs">
              <Star className="w-3 h-3 text-emerald-500 fill-emerald-500" />
              <span>{score}%</span>
            </div>
          ) : (
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono font-medium">
              ~{estimatedMinutes}m
            </span>
          )}
        </div>
      </div>

      {subtitle && (
        <p className="text-xs text-slate-600 dark:text-zinc-400 mt-2.5 line-clamp-2 pl-[56px] leading-relaxed">
          {subtitle}
        </p>
      )}

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-zinc-400 font-medium">
          {isCompleted
            ? 'Mastered · Click to review'
            : isCurrentTarget
            ? 'Active lesson ready'
            : isAvailable
            ? 'Unlocked · Ready to start'
            : `Complete Level ${levelNumber - 1} to unlock`}
        </span>

        <div className="flex items-center gap-1 font-bold">
          {isCompleted ? (
            <span className="text-slate-700 dark:text-zinc-300 group-hover:text-slate-950 dark:group-hover:text-white flex items-center gap-1 transition-colors">
              Review <ArrowRight className="w-3.5 h-3.5" />
            </span>
          ) : isAvailable ? (
            <span className="text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 flex items-center gap-1 transition-colors">
              <Play className="w-3 h-3 fill-indigo-600 dark:fill-indigo-400 text-indigo-600 dark:text-indigo-400" />
              Start Lesson
            </span>
          ) : (
            <span className="text-slate-400 dark:text-zinc-600 flex items-center gap-1">
              Locked <Lock className="w-3 h-3" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
