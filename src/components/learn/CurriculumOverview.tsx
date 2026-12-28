import React, { useState } from 'react';
import { CURRICULUM_MODULES } from '../../data/curriculum';
import { Lesson, LearningModule } from '../../types';
import { useProgress } from '../../context/ProgressContext';
import { LessonView } from './LessonView';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  ArrowRight,
  Clock,
  Sparkles,
  ChevronRight
} from 'lucide-react';

interface CurriculumOverviewProps {
  initialLessonId?: string;
  onGoToPractice: (exercisePrompt?: string, levelNumber?: number) => void;
}

export const CurriculumOverview: React.FC<CurriculumOverviewProps> = ({
  initialLessonId,
  onGoToPractice
}) => {
  const { isLessonCompleted } = useProgress();

  // Find initial lesson if specified
  const getInitialLesson = () => {
    if (!initialLessonId) return null;
    for (const mod of CURRICULUM_MODULES) {
      const found = mod.lessons.find(l => l.id === initialLessonId);
      if (found) return { lesson: found, module: mod };
    }
    return null;
  };

  const [activeSelection, setActiveSelection] = useState<{
    lesson: Lesson;
    module: LearningModule;
  } | null>(getInitialLesson);

  const [selectedLevelFilter, setSelectedLevelFilter] = useState<string>('ALL');

  if (activeSelection) {
    // Find next lesson in the curriculum
    let nextItem: { lesson: Lesson; module: LearningModule } | null = null;
    let foundCurrent = false;

    for (const mod of CURRICULUM_MODULES) {
      for (const les of mod.lessons) {
        if (foundCurrent) {
          nextItem = { lesson: les, module: mod };
          break;
        }
        if (les.id === activeSelection.lesson.id) {
          foundCurrent = true;
        }
      }
      if (nextItem) break;
    }

    return (
      <LessonView
        lesson={activeSelection.lesson}
        module={activeSelection.module}
        onBack={() => setActiveSelection(null)}
        onGoToPractice={onGoToPractice}
        onNextLesson={nextItem ? () => {
          setActiveSelection(nextItem);
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        } : undefined}
      />
    );
  }

  const filteredModules =
    selectedLevelFilter === 'ALL'
      ? CURRICULUM_MODULES
      : CURRICULUM_MODULES.filter(m => m.level === selectedLevelFilter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Top Header */}
      <div className="border-b border-slate-200 dark:border-zinc-800 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Full Curriculum Progression</span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              Structured Communication Curriculum
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
              Master each level sequentially. Deep psychological theory paired with realistic breakdowns and immediate practical drills.
            </p>
          </div>

          {/* Level Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {['ALL', 'Level 1 — Foundations', 'Level 2 — Conversation Mastery', 'Level 3 — Frameworks', 'Level 4 — Advanced'].map(lvl => (
              <button
                key={lvl}
                onClick={() => setSelectedLevelFilter(lvl)}
                className={`rounded-xl px-3 py-1.5 text-xs font-mono font-bold transition-all cursor-pointer ${
                  selectedLevelFilter === lvl
                    ? 'bg-indigo-600 text-white shadow-xs shadow-indigo-500/20'
                    : 'border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                }`}
              >
                {lvl === 'ALL' ? 'All Modules' : lvl.split(' — ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Modules List */}
      <div className="space-y-8">
        {filteredModules.map((module) => {
          const completedCount = module.lessons.filter(l => isLessonCompleted(l.id)).length;
          const totalCount = module.lessons.length;
          const isModuleComplete = completedCount === totalCount && totalCount > 0;

          return (
            <div
              key={module.id}
              className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-sm overflow-hidden"
            >
              {/* Module Header Bar */}
              <div className="border-b border-slate-100 dark:border-zinc-800/80 bg-slate-50/80 dark:bg-zinc-950/40 px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-900 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-mono font-bold text-white dark:text-zinc-200">
                      {module.level}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500 dark:text-zinc-400">
                      {completedCount} of {totalCount} completed
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-display font-extrabold text-slate-900 dark:text-zinc-50 tracking-tight">
                    {module.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">{module.description}</p>
                </div>

                {isModuleComplete && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0 shadow-xs">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Module Mastered</span>
                  </div>
                )}
              </div>

              {/* Lesson Items */}
              <div className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                {module.lessons.map((lesson, idx) => {
                  const completed = isLessonCompleted(lesson.id);

                  return (
                    <div
                      key={lesson.id}
                      id={`lesson-card-${lesson.id}`}
                      onClick={() => setActiveSelection({ lesson, module })}
                      className="group flex flex-col sm:flex-row sm:items-center justify-between p-5 hover:bg-slate-50/80 dark:hover:bg-zinc-850/60 cursor-pointer transition-colors gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-mono font-bold transition-transform group-hover:scale-105 ${
                            completed
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700'
                          }`}
                        >
                          {completed ? <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" /> : `${idx + 1}`}
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            {lesson.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400 line-clamp-2 max-w-3xl leading-relaxed">
                            {lesson.summary}
                          </p>
                          <div className="mt-2 flex items-center gap-3 text-xs font-mono text-slate-500 dark:text-zinc-400">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3 text-slate-400 dark:text-zinc-500" />
                              {lesson.estimatedMinutes || 7} mins
                            </span>
                            <span>•</span>
                            <span>{lesson.sections.length} core sections</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                        {completed ? (
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            Review <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs group-hover:translate-x-0.5 transition-transform">
                            <span>Start</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
