import React, { useState, useEffect } from 'react';
import { JourneyLevelData } from '../../types';
import { CustomLevelData } from '../../types/admin';
import { getStageForLevel, ALL_LEVEL_BLUEPRINTS } from '../../data/journeyCurriculum';
import { X, Save, RotateCcw, Sparkles, Check, Eye } from 'lucide-react';

interface AdminLevelEditModalProps {
  levelNumber: number;
  isOpen: boolean;
  onClose: () => void;
  onSave: (levelNumber: number, data: CustomLevelData) => void;
  onReset: (levelNumber: number) => void;
  isCustomized: boolean;
}

const COMMON_FRAMEWORKS = [
  'PREP',
  '5W1H',
  'STAR',
  'What/Why/How',
  'Situation-Problem-Response',
  'Pyramid Principle',
  'Definition-Explanation-Example',
  'Steel-Manning & Nuance'
];

export const AdminLevelEditModal: React.FC<AdminLevelEditModalProps> = ({
  levelNumber,
  isOpen,
  onClose,
  onSave,
  onReset,
  isCustomized
}) => {
  const originalBlueprint = ALL_LEVEL_BLUEPRINTS.find(b => b.levelNumber === levelNumber);
  const stage = getStageForLevel(levelNumber);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [frameworkName, setFrameworkName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [showSavedToast, setShowSavedToast] = useState(false);

  useEffect(() => {
    if (originalBlueprint) {
      setTitle(originalBlueprint.title || '');
      setSubtitle(originalBlueprint.subtitle || '');
      setFrameworkName(originalBlueprint.frameworkName || 'PREP');
      setPrompt(originalBlueprint.prompt || '');
    }
  }, [originalBlueprint, levelNumber]);

  if (!isOpen || !originalBlueprint) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(levelNumber, {
      title: title.trim() || originalBlueprint.title,
      subtitle: subtitle.trim() || originalBlueprint.subtitle,
      frameworkName: frameworkName.trim() || originalBlueprint.frameworkName,
      prompt: prompt.trim() || originalBlueprint.prompt
    });
    setShowSavedToast(true);
    setTimeout(() => {
      setShowSavedToast(false);
      onClose();
    }, 800);
  };

  const handleResetToDefault = () => {
    onReset(levelNumber);
    setTitle(originalBlueprint.title);
    setSubtitle(originalBlueprint.subtitle);
    setFrameworkName(originalBlueprint.frameworkName);
    setPrompt(originalBlueprint.prompt);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-subtle-fade">
      <div className="relative w-full max-w-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/60">
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                Level {levelNumber}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                World {stage.stageNumber}: {stage.title}
              </span>
              {isCustomized && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                  Customized
                </span>
              )}
            </div>
            <h3 className="mt-1 text-base sm:text-lg font-display font-bold text-slate-900 dark:text-zinc-50">
              Edit Curriculum Node
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5 text-xs text-slate-900 dark:text-zinc-100">
          {/* Level Title */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700 dark:text-zinc-300">
              Level Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-zinc-50 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              placeholder="e.g. Identify Question Intent"
            />
          </div>

          {/* Subtitle */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700 dark:text-zinc-300">
              Level Subtitle & Objective
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-zinc-50 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              placeholder="e.g. Master the foundational grammar of an answer..."
            />
          </div>

          {/* Framework Name / Tag */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-slate-700 dark:text-zinc-300">
                Framework Tag
              </label>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                Cognitive architecture applied
              </span>
            </div>
            <input
              type="text"
              value={frameworkName}
              onChange={(e) => setFrameworkName(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm font-mono font-medium text-slate-900 dark:text-zinc-50 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              placeholder="e.g. PREP, 5W1H, STAR..."
            />
            {/* Quick tag suggestions */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {COMMON_FRAMEWORKS.map((tag) => (
                <button
                  type="button"
                  key={tag}
                  onClick={() => setFrameworkName(tag)}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-semibold transition-colors cursor-pointer ${
                    frameworkName === tag
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Practice Question Prompt */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-slate-700 dark:text-zinc-300">
                Practice Drill Prompt
              </label>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                The scenario or question presented to the learner
              </span>
            </div>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 text-sm text-slate-900 dark:text-zinc-50 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600 leading-relaxed"
              placeholder="Type the question or scenario prompt for this lesson..."
            />
          </div>

          {/* Live Preview Box */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60 p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Eye className="w-3.5 h-3.5" />
              <span>Learner Preview</span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-sm text-slate-900 dark:text-zinc-100">
                  {title || 'Untitled Level'}
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold">
                  {frameworkName || 'Framework'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-1">
                {subtitle || 'No subtitle provided'}
              </p>
              <div className="mt-2 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-2.5 text-xs text-slate-800 dark:text-zinc-200 italic">
                "{prompt || 'No prompt'}"
              </div>
            </div>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/60 gap-3">
          <button
            type="button"
            onClick={handleResetToDefault}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-slate-600 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer py-1.5"
            title="Restore original content from blueprint"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Blueprint Defaults</span>
          </button>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial rounded-xl border border-slate-300 dark:border-zinc-700 px-4 py-2.5 sm:py-2 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 sm:py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer text-center"
            >
              {showSavedToast ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{showSavedToast ? 'Saved!' : 'Save & Sync'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
