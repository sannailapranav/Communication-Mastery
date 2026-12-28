import React, { useState } from 'react';
import { FRAMEWORKS_LIBRARY } from '../../data/frameworks';
import { Framework } from '../../types';
import {
  Sparkles,
  Search,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Target,
  Layers,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface FrameworksLibraryProps {
  onPracticeFramework: (frameworkName: string, promptText: string) => void;
}

export const FrameworksLibrary: React.FC<FrameworksLibraryProps> = ({
  onPracticeFramework
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFrameworkId, setSelectedFrameworkId] = useState<string>(FRAMEWORKS_LIBRARY[0].id);

  const filteredFrameworks = FRAMEWORKS_LIBRARY.filter(fw => {
    const q = searchQuery.toLowerCase();
    return (
      fw.name.toLowerCase().includes(q) ||
      fw.code.toLowerCase().includes(q) ||
      fw.tagline.toLowerCase().includes(q) ||
      fw.purpose.toLowerCase().includes(q)
    );
  });

  const activeFramework =
    FRAMEWORKS_LIBRARY.find(fw => fw.id === selectedFrameworkId) || FRAMEWORKS_LIBRARY[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-zinc-800 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <Layers className="h-3.5 w-3.5" />
              <span>Cognitive Models</span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              Communication Frameworks Library
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
              Internalize mental structures that transform rambling hesitation into decisive verbal presence under any circumstance.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search frameworks (e.g. PREP, STAR)..."
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-4 py-2.5 text-xs text-slate-900 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-2xs"
            />
          </div>
        </div>
      </div>

      {/* Main Framework Layout: Sidebar List + Deep Dive Viewer */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Framework Selection List */}
        <div className="lg:col-span-4 space-y-3">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Select Framework ({filteredFrameworks.length})
          </span>

          <div className="space-y-2">
            {filteredFrameworks.map(fw => {
              const isSelected = fw.id === activeFramework.id;
              return (
                <button
                  key={fw.id}
                  id={`framework-tab-${fw.code.toLowerCase()}`}
                  onClick={() => setSelectedFrameworkId(fw.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98] ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-500/25 ring-1 ring-indigo-400/40'
                      : 'border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 text-slate-900 dark:text-zinc-100 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:bg-slate-50/80 dark:hover:bg-zinc-800/60 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-mono font-extrabold uppercase tracking-wider ${isSelected ? 'text-indigo-200' : 'text-indigo-600 dark:text-indigo-400'}`}>
                      {fw.code}
                    </span>
                    <ArrowRight className={`h-3.5 w-3.5 transition-transform ${isSelected ? 'text-white translate-x-0.5' : 'text-slate-400 dark:text-zinc-500'}`} />
                  </div>
                  <h3 className={`mt-1.5 text-sm font-bold tracking-tight ${isSelected ? 'text-white' : 'text-slate-900 dark:text-zinc-50'}`}>
                    {fw.name}
                  </h3>
                  <p className={`mt-0.5 text-xs line-clamp-1 ${isSelected ? 'text-indigo-100' : 'text-slate-500 dark:text-zinc-400'}`}>
                    {fw.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detailed Framework Dossier */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 sm:p-8 shadow-sm space-y-6">
            {/* Header info */}
            <div className="border-b border-slate-100 dark:border-zinc-800/80 pb-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-md bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 shadow-2xs">
                  {activeFramework.code}
                </span>
                <button
                  id="framework-practice-btn"
                  onClick={() =>
                    onPracticeFramework(activeFramework.name, activeFramework.practicePrompt)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition-all shadow-md shadow-indigo-500/20 ring-1 ring-indigo-400/30 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>Practice This Framework</span>
                </button>
              </div>

              <h2 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
                {activeFramework.name}
              </h2>
              <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {activeFramework.tagline}
              </p>
              <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                {activeFramework.explanation}
              </p>
            </div>

            {/* When to use & Purpose */}
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/40 p-4 space-y-1">
                <span className="font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Core Purpose</span>
                <p className="text-slate-800 dark:text-zinc-200 font-medium leading-relaxed">{activeFramework.purpose}</p>
              </div>
              <div className="rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/40 p-4 space-y-1">
                <span className="font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Ideal Situations</span>
                <p className="text-slate-800 dark:text-zinc-200 font-medium leading-relaxed">{activeFramework.whenToUse}</p>
              </div>
            </div>

            {/* Step-by-Step Anatomy */}
            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>The Step-by-Step Sequence</span>
              </h3>

              <div className="grid gap-3">
                {activeFramework.structureSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-4 gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white font-mono font-bold text-xs shadow-xs">
                        {idx + 1}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">{step.step}</h4>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">{step.meaning}</p>
                      </div>
                    </div>

                    <div className="rounded-lg bg-white dark:bg-zinc-900 px-3 py-1.5 border border-slate-200 dark:border-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-300 self-start sm:self-center shadow-2xs">
                      <span className="text-slate-400 dark:text-zinc-500 font-normal">Ask yourself: </span>
                      "{step.promptToAsk}"
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Realistic Scenario Contrast: Weak vs Strong */}
            <div className="space-y-3 border-t border-slate-100 dark:border-zinc-800/80 pt-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>Realistic Simulation Case</span>
              </h3>

              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100/80 dark:bg-zinc-950/50 p-4 text-xs font-medium text-slate-800 dark:text-zinc-300">
                <strong className="text-slate-900 dark:text-zinc-100 font-bold">Context:</strong> {activeFramework.realisticScenario.context}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {/* Weak */}
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-rose-800 dark:text-rose-400 uppercase tracking-wider">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                    <span>Amateur / Wandering</span>
                  </div>
                  <p className="text-xs text-slate-800 dark:text-zinc-300 italic leading-relaxed">
                    "{activeFramework.realisticScenario.weakExample}"
                  </p>
                  <p className="text-xs text-rose-800 dark:text-rose-300 pt-2 border-t border-rose-200 dark:border-rose-900/40">
                    <strong>Critique:</strong> {activeFramework.realisticScenario.weakCritique}
                  </p>
                </div>

                {/* Strong */}
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Mastered Delivery</span>
                  </div>
                  <p className="text-xs text-slate-900 dark:text-zinc-100 font-medium leading-relaxed">
                    "{activeFramework.realisticScenario.strongExample}"
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 pt-2 border-t border-emerald-200 dark:border-emerald-900/40">
                    <strong>Anatomy:</strong> {activeFramework.realisticScenario.strongBreakdown}
                  </p>
                </div>
              </div>
            </div>

            {/* Common Mistakes */}
            <div className="space-y-2 border-t border-slate-100 dark:border-zinc-800/80 pt-6">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Common Execution Pitfalls
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-zinc-400 list-disc list-inside">
                {activeFramework.commonMistakes.map((mistake, i) => (
                  <li key={i}>{mistake}</li>
                ))}
              </ul>
            </div>

            {/* Practice Prompt Banner */}
            <div className="rounded-xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950 p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md shadow-indigo-950/50">
              <div>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                  Ready to test this framework?
                </span>
                <p className="mt-1 text-xs text-slate-200 max-w-xl leading-relaxed">
                  {activeFramework.practicePrompt}
                </p>
              </div>
              <button
                onClick={() =>
                  onPracticeFramework(activeFramework.name, activeFramework.practicePrompt)
                }
                className="shrink-0 rounded-xl bg-white text-slate-950 hover:bg-indigo-50 px-4 py-2.5 text-xs font-bold transition-all shadow-sm hover:scale-105 active:scale-95 cursor-pointer"
              >
                Apply in Practice Arena
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
