import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import {
  Sliders,
  Cpu,
  RotateCcw,
  Save,
  CheckCircle2,
  AlertCircle,
  Play,
  Sparkles,
  Zap,
  Code
} from 'lucide-react';

export const AdminAIEvalConfig: React.FC = () => {
  const { aiConfig, updateAiConfig, resetAiConfigToDefault } = useAdmin();

  const [structureWeight, setStructureWeight] = useState(aiConfig.structureWeight);
  const [directnessWeight, setDirectnessWeight] = useState(aiConfig.directnessWeight);
  const [clarityWeight, setClarityWeight] = useState(aiConfig.clarityWeight);
  const [model, setModel] = useState(aiConfig.model);
  const [temperature, setTemperature] = useState(aiConfig.temperature);
  const [systemInstructions, setSystemInstructions] = useState(aiConfig.systemInstructions);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<any | null>(null);

  const totalWeight = structureWeight + directnessWeight + clarityWeight;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateAiConfig({
      structureWeight,
      directnessWeight,
      clarityWeight,
      model,
      temperature,
      systemInstructions
    });
    showToast('AI Evaluation weights and instructions saved!');
  };

  const handleReset = () => {
    resetAiConfigToDefault();
    setStructureWeight(40);
    setDirectnessWeight(30);
    setClarityWeight(30);
    setModel('gemini-4-hydrogen');
    setTemperature(0.2);
    setSystemInstructions(`You are an elite communication architect and rhetoric evaluator.
Your evaluation must strictly enforce structured cognitive models:
- Structure Weight: Evaluate whether the response adhered to the specific framework (e.g. PREP, 5W1H, STAR).
- Directness Weight: Check if the speaker answered the core inquiry in the first sentence without stalling.
- Clarity Weight: Scrutinize jargon, filler hesitations, and logical coherence.
Provide actionable, high-contrast feedback with dimension scores.`);
    showToast('AI Configuration reset to defaults.');
  };

  const handleRunSampleTest = () => {
    setIsTesting(true);
    setTestResult(null);

    // Simulate real evaluation breakdown using the current weights
    setTimeout(() => {
      const sScore = 92;
      const dScore = 95;
      const cScore = 88;
      const overall = Math.round(
        (sScore * structureWeight + dScore * directnessWeight + cScore * clarityWeight) / (totalWeight || 100)
      );

      setTestResult({
        overallScore: overall,
        structure: { score: sScore, weight: structureWeight },
        directness: { score: dScore, weight: directnessWeight },
        clarity: { score: cScore, weight: clarityWeight },
        feedback: 'Point stated immediately in sentence 1. PREP reasoning was clean. Directness was exemplary.'
      });
      setIsTesting(false);
    }, 600);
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

      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>AI Evaluation Config & Scoring Weight Engine</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Customize how Gemini computes multi-dimensional drill evaluations across Structure, Directness, and Clarity.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Defaults</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Scoring Weights Bento Card */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-zinc-800">
            <div>
              <h4 className="text-sm font-display font-bold text-slate-900 dark:text-zinc-50">
                Evaluation Scoring Dimension Weights
              </h4>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Adjust the relative importance of each dimension in the final composite grade.
              </p>
            </div>

            <div className={`px-3 py-1 rounded-xl text-xs font-mono font-bold border flex items-center gap-1.5 ${
              totalWeight === 100
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
            }`}>
              {totalWeight === 100 ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5" />
              )}
              <span>Total: {totalWeight}%</span>
            </div>
          </div>

          {/* Visual Distribution Bar */}
          <div className="space-y-1.5">
            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-zinc-800 flex overflow-hidden">
              <div
                className="bg-indigo-600 transition-all duration-200"
                style={{ width: `${(structureWeight / totalWeight) * 100}%` }}
                title={`Structure: ${structureWeight}%`}
              />
              <div
                className="bg-emerald-500 transition-all duration-200"
                style={{ width: `${(directnessWeight / totalWeight) * 100}%` }}
                title={`Directness: ${directnessWeight}%`}
              />
              <div
                className="bg-amber-500 transition-all duration-200"
                style={{ width: `${(clarityWeight / totalWeight) * 100}%` }}
                title={`Clarity: ${clarityWeight}%`}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-zinc-400 px-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                Structure: {structureWeight}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Directness: {directnessWeight}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Clarity: {clarityWeight}%
              </span>
            </div>
          </div>

          {/* 3 Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {/* 1. Structure Weight */}
            <div className="rounded-xl border border-slate-200/90 dark:border-zinc-800/90 bg-slate-50/60 dark:bg-zinc-950/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                  Structure Weight
                </label>
                <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {structureWeight}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={structureWeight}
                onChange={(e) => setStructureWeight(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Cognitive model adherence (e.g. PREP, STAR, 5W1H sequencing).
              </p>
            </div>

            {/* 2. Directness Weight */}
            <div className="rounded-xl border border-slate-200/90 dark:border-zinc-800/90 bg-slate-50/60 dark:bg-zinc-950/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                  Directness Weight
                </label>
                <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {directnessWeight}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={directnessWeight}
                onChange={(e) => setDirectnessWeight(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Answers core question in sentence 1; eliminates warmup throat-clearing.
              </p>
            </div>

            {/* 3. Clarity Weight */}
            <div className="rounded-xl border border-slate-200/90 dark:border-zinc-800/90 bg-slate-50/60 dark:bg-zinc-950/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                  Clarity Weight
                </label>
                <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                  {clarityWeight}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={clarityWeight}
                onChange={(e) => setClarityWeight(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Grammatical precision, absence of filler words, and audience resonance.
              </p>
            </div>
          </div>
        </div>

        {/* Model & System Instructions Bento Card */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div>
              <h4 className="text-sm font-display font-bold text-slate-900 dark:text-zinc-50">
                Evaluator System Prompt & Model Selection
              </h4>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Define the persona and rubrics given to Gemini during drill evaluation.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 text-xs font-mono font-semibold text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              >
                <option value="gemini-4-hydrogen">gemini-4-hydrogen (Recommended)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                <option value="gemini-flash-latest">gemini-flash-latest</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-zinc-300">
              <label>System Instructions Prompt Template</label>
              <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                {systemInstructions.length} chars
              </span>
            </div>
            <textarea
              rows={6}
              value={systemInstructions}
              onChange={(e) => setSystemInstructions(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5 text-xs font-mono text-slate-900 dark:text-zinc-50 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600 leading-relaxed"
            />
          </div>

          {/* Temperature slider */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="text-xs">
              <span className="font-bold text-slate-900 dark:text-zinc-100">
                Inference Temperature: {temperature}
              </span>
              <span className="text-slate-500 dark:text-zinc-400 ml-2">
                (Lower = stricter consistency; Higher = more creative nuance)
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.0"
              step="0.05"
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-48 accent-indigo-600 cursor-pointer"
            />
          </div>
        </div>

        {/* Interactive Testing Sandbox Card */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h4 className="text-sm font-display font-bold text-slate-900 dark:text-zinc-50">
                Test Prompt & Weight Simulator
              </h4>
            </div>
            <button
              type="button"
              onClick={handleRunSampleTest}
              disabled={isTesting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {isTesting ? <Zap className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isTesting ? 'Calculating...' : 'Simulate Evaluation'}</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5 text-xs space-y-2">
            <div className="text-slate-500 dark:text-zinc-400 font-semibold">
              Sample Learner Input (PREP Drill):
            </div>
            <div className="font-mono text-slate-800 dark:text-zinc-200">
              "We must migrate to PostgreSQL immediately because query latency is bottlenecking 28% of active sessions. In load testing yesterday, indexed queries ran in 4ms versus 310ms on the current replica. Let's initiate the migration tonight."
            </div>
          </div>

          {testResult && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3 animate-subtle-fade">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Simulated Weighted Result
                </span>
                <span className="text-base font-display font-extrabold text-emerald-700 dark:text-emerald-400">
                  {testResult.overallScore}% Overall Grade
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-white dark:bg-zinc-900 p-2 border border-emerald-100 dark:border-zinc-800">
                  <div className="text-[10px] text-slate-400">Structure ({testResult.structure.weight}%)</div>
                  <div className="font-bold text-slate-900 dark:text-zinc-100">{testResult.structure.score}%</div>
                </div>
                <div className="rounded-lg bg-white dark:bg-zinc-900 p-2 border border-emerald-100 dark:border-zinc-800">
                  <div className="text-[10px] text-slate-400">Directness ({testResult.directness.weight}%)</div>
                  <div className="font-bold text-slate-900 dark:text-zinc-100">{testResult.directness.score}%</div>
                </div>
                <div className="rounded-lg bg-white dark:bg-zinc-900 p-2 border border-emerald-100 dark:border-zinc-800">
                  <div className="text-[10px] text-slate-400">Clarity ({testResult.clarity.weight}%)</div>
                  <div className="font-bold text-slate-900 dark:text-zinc-100">{testResult.clarity.score}%</div>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-300 italic">
                "{testResult.feedback}"
              </p>
            </div>
          )}
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-6 py-2.5 text-xs font-bold text-white shadow-md transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save AI Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};
