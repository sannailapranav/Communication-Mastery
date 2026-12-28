import React, { useState, useMemo } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { JOURNEY_STAGES, ALL_LEVEL_BLUEPRINTS, JOURNEY_LEVELS } from '../../data/journeyCurriculum';
import { AdminLevelEditModal } from './AdminLevelEditModal';
import {
  Search,
  Filter,
  Edit3,
  RotateCcw,
  Sparkles,
  Layers,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const AdminCurriculumManager: React.FC = () => {
  const { customLevels, updateLevel, resetLevelToDefault, resetAllLevelsToDefault } = useAdmin();

  const [selectedWorld, setSelectedWorld] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingLevelNumber, setEditingLevelNumber] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const filteredLevels = useMemo(() => {
    return ALL_LEVEL_BLUEPRINTS.filter((lvl) => {
      // 1. World filter
      if (selectedWorld !== 'all' && lvl.stageNumber !== selectedWorld) {
        return false;
      }
      // 2. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const currentData = JOURNEY_LEVELS[lvl.levelNumber] || lvl;
        const matchesTitle = currentData.title.toLowerCase().includes(q);
        const matchesSubtitle = (currentData.subtitle || '').toLowerCase().includes(q);
        const matchesFramework = currentData.frameworkName.toLowerCase().includes(q);
        const matchesPrompt = currentData.prompt.toLowerCase().includes(q);
        const matchesLevelNum = String(lvl.levelNumber) === q.replace('level', '').trim();
        return matchesTitle || matchesSubtitle || matchesFramework || matchesPrompt || matchesLevelNum;
      }
      return true;
    });
  }, [selectedWorld, searchQuery]);

  const totalCustomized = Object.keys(customLevels).length;

  const handleSaveLevel = (levelNumber: number, data: any) => {
    updateLevel(levelNumber, data);
    showToast(`Level ${levelNumber} updated and synced to app!`);
  };

  const handleResetLevel = (levelNumber: number) => {
    resetLevelToDefault(levelNumber);
    showToast(`Level ${levelNumber} restored to blueprint default.`);
  };

  const handleResetAll = () => {
    if (window.confirm('Are you sure you want to reset all customized levels back to default?')) {
      resetAllLevelsToDefault();
      showToast('All levels reset to blueprint defaults.');
    }
  };

  return (
    <div className="space-y-6 animate-subtle-fade">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-semibold text-white shadow-lg border border-indigo-400 flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Controls Header */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Curriculum Manager (75 Levels / 12 Worlds)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Modify level titles, cognitive framework tags, and practice prompts. All updates persist in the session.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {totalCustomized > 0 && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-3 py-1.5 text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All to Default ({totalCustomized})</span>
              </button>
            )}
            <span className="text-xs font-mono font-bold text-slate-500 dark:text-zinc-400 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800">
              Showing {filteredLevels.length} / 75 Levels
            </span>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, framework tag (e.g. STAR), prompt, or level number..."
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 pl-10 pr-4 py-2 text-xs text-slate-900 dark:text-zinc-50 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>
        </div>

        {/* World Filter Carousel */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar text-xs">
          <button
            type="button"
            onClick={() => setSelectedWorld('all')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-colors cursor-pointer ${
              selectedWorld === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700'
            }`}
          >
            All 12 Worlds
          </button>
          {JOURNEY_STAGES.map((s) => (
            <button
              key={s.stageNumber}
              type="button"
              onClick={() => setSelectedWorld(s.stageNumber)}
              className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedWorld === s.stageNumber
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700'
              }`}
            >
              W{s.stageNumber}: {s.title.split(' ')[0]} ({s.levelRange[0]}-{s.levelRange[1]})
            </button>
          ))}
        </div>
      </div>

      {/* Levels Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLevels.map((lvl) => {
          const isCustomized = Boolean(customLevels[lvl.levelNumber]);
          const currentData = JOURNEY_LEVELS[lvl.levelNumber] || lvl;

          return (
            <div
              key={lvl.levelNumber}
              onClick={() => setEditingLevelNumber(lvl.levelNumber)}
              className={`rounded-2xl border bg-white dark:bg-zinc-900/90 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col justify-between ${
                isCustomized
                  ? 'border-amber-400 dark:border-amber-600/70 ring-1 ring-amber-400/30'
                  : 'border-slate-200/90 dark:border-zinc-800 hover:border-indigo-500/50'
              }`}
            >
              <div className="space-y-3">
                {/* Top badges */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                      Lvl {lvl.levelNumber}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400">
                      W{lvl.stageNumber}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isCustomized && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        Modified
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
                      {currentData.frameworkName}
                    </span>
                  </div>
                </div>

                {/* Title & Subtitle */}
                <div>
                  <h4 className="text-sm font-display font-bold text-slate-900 dark:text-zinc-50 line-clamp-1">
                    {currentData.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-2 mt-0.5">
                    {currentData.subtitle}
                  </p>
                </div>

                {/* Prompt Preview snippet */}
                <div className="rounded-xl bg-slate-50 dark:bg-zinc-950/60 border border-slate-100 dark:border-zinc-800/80 p-2.5 text-xs text-slate-700 dark:text-zinc-300 line-clamp-2 italic">
                  "{currentData.prompt}"
                </div>
              </div>

              {/* Card Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                  Click to edit details
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:underline">
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Node</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Modal */}
      {editingLevelNumber !== null && (
        <AdminLevelEditModal
          levelNumber={editingLevelNumber}
          isOpen={editingLevelNumber !== null}
          onClose={() => setEditingLevelNumber(null)}
          onSave={handleSaveLevel}
          onReset={handleResetLevel}
          isCustomized={Boolean(customLevels[editingLevelNumber])}
        />
      )}
    </div>
  );
};
