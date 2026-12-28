import React, { useState, useEffect } from 'react';
import { PracticeExercise, AIEvaluationResult, PracticeAttempt } from '../../types';
import { useProgress } from '../../context/ProgressContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { AudioRecorder } from '../common/AudioRecorder';
import { EvaluationFeedbackView } from './EvaluationFeedbackView';
import { QuestionTranslator } from '../common/QuestionTranslator';
import {
  ArrowLeft,
  Mic,
  PenTool,
  Send,
  AlertCircle,
  Lightbulb,
  CheckCircle2,
  Layers,
  HelpCircle,
  Target
} from 'lucide-react';

interface ActivePracticeSessionProps {
  exercise: PracticeExercise;
  onBack: () => void;
}

export const ActivePracticeSession: React.FC<ActivePracticeSessionProps> = ({
  exercise,
  onBack
}) => {
  const { submitPracticeAttempt } = useProgress();
  const { settings } = useUserSettings();

  const [inputMode, setInputMode] = useState<'TEXT' | 'AUDIO_TRANSCRIPT'>(() =>
    settings.practiceInputMode === 'VOICE' ? 'AUDIO_TRANSCRIPT' : 'TEXT'
  );
  const [responseText, setResponseText] = useState('');
  const [audioDuration, setAudioDuration] = useState<number | undefined>(undefined);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);

  // Sync if settings change
  useEffect(() => {
    if (!responseText && !selectedChoiceId) {
      setInputMode(settings.practiceInputMode === 'VOICE' ? 'AUDIO_TRANSCRIPT' : 'TEXT');
    }
  }, [settings.practiceInputMode]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [completedEvaluation, setCompletedEvaluation] = useState<AIEvaluationResult | null>(null);
  const [createdAttempt, setCreatedAttempt] = useState<PracticeAttempt | undefined>(undefined);

  const isChoiceExercise = exercise.type === 'conversation_choice' && exercise.choices;

  const handleVoiceTranscription = (transcript: string, durationSecs: number) => {
    setResponseText(transcript);
    setAudioDuration(durationSecs);
    setInputMode('AUDIO_TRANSCRIPT');
  };

  const handleChoiceSelect = (choiceId: string) => {
    setSelectedChoiceId(choiceId);
    const choice = exercise.choices?.find(c => c.id === choiceId);
    if (choice) {
      setResponseText(choice.explanation);
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setErrorMessage(null);

    if (isChoiceExercise && !selectedChoiceId) {
      setErrorMessage('Please select one of the strategic conversational options.');
      return;
    }

    if (!responseText.trim()) {
      setErrorMessage('Please provide a spoken or written response before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitPracticeAttempt({
        exerciseId: exercise.id,
        exerciseTitle: exercise.title,
        exerciseType: exercise.type,
        responseText: responseText.trim(),
        inputMode,
        audioDurationSeconds: audioDuration,
        selectedChoiceId: selectedChoiceId || undefined,
        category: exercise.category,
        frameworkName: exercise.recommendedFramework,
        prompt: exercise.prompt
      });

      setCompletedEvaluation(res.evaluation);
      setCreatedAttempt(res.attempt);
    } catch (err: any) {
      console.error('Failed to submit practice response:', err);
      setErrorMessage(err.message || 'Evaluation failed. Please check network connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetSession = () => {
    setCompletedEvaluation(null);
    setCreatedAttempt(undefined);
    setResponseText('');
    setSelectedChoiceId(null);
    setErrorMessage(null);
  };

  if (completedEvaluation) {
    return (
      <EvaluationFeedbackView
        evaluation={completedEvaluation}
        attempt={createdAttempt}
        onTryAgain={resetSession}
        onDone={onBack}
      />
    );
  }

  const wordCount = responseText.trim() ? responseText.trim().split(/\s+/).length : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 pb-24 text-slate-900 dark:text-zinc-100">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-zinc-800 pb-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Practice Arena</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700">
            {exercise.difficulty}
          </span>
          <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white uppercase tracking-wider">
            {exercise.category}
          </span>
        </div>
      </div>

      {/* Scenario Brief & Challenge Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 sm:p-8 pb-10 shadow-xs space-y-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Live Drill
          </span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            {exercise.title}
          </h1>
        </div>

        {/* Context Brief */}
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/60 p-4 text-xs sm:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
          <span className="font-bold text-slate-900 dark:text-zinc-100 block mb-1">Scenario Background:</span>
          {exercise.contextBrief}
        </div>

        {/* The Prompt */}
        <div className="rounded-2xl border border-indigo-200 dark:border-zinc-800 bg-indigo-900/90 dark:bg-zinc-950 p-5 text-white space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-200 dark:text-indigo-400 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" />
            <span>Practice Directive</span>
          </span>
          <p className="text-sm sm:text-base font-medium leading-relaxed text-indigo-50 dark:text-zinc-200">
            {exercise.prompt}
          </p>
          <QuestionTranslator questionText={exercise.prompt} variant="dark" />
        </div>

        {/* Constraints & Framework Recommendations */}
        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          {exercise.recommendedFramework && (
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 p-3.5">
              <span className="font-bold text-slate-900 dark:text-zinc-100 block flex items-center gap-1.5 mb-1">
                <Layers className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Recommended Framework:</span>
              </span>
              <span className="font-semibold text-slate-800 dark:text-zinc-200">{exercise.recommendedFramework}</span>
            </div>
          )}

          {exercise.constraints && exercise.constraints.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 p-3.5">
              <span className="font-bold text-slate-900 dark:text-zinc-100 block mb-1">Constraints:</span>
              <ul className="list-disc list-inside space-y-0.5 text-slate-700 dark:text-zinc-300">
                {exercise.constraints.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* ERROR ALERT */}
      {errorMessage && (
        <div className="flex items-start gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-medium text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Choice exercise layout */}
      {isChoiceExercise ? (
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
            Select Your Response Strategy:
          </h3>

          <div className="space-y-3">
            {exercise.choices!.map((choice) => {
              const isSelected = selectedChoiceId === choice.id;
              return (
                <div
                  key={choice.id}
                  onClick={() => handleChoiceSelect(choice.id)}
                  className={`rounded-2xl border p-5 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30 ring-1 ring-indigo-600'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 hover:border-slate-300 dark:hover:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">{choice.label}</h4>
                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-zinc-700'
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </div>
                  </div>

                  <p className="mt-2 text-xs sm:text-sm text-slate-700 dark:text-zinc-300 italic">
                    "{choice.explanation}"
                  </p>

                  {/* If selected, show psychological insight */}
                  {isSelected && (
                    <div className="mt-3 rounded-xl bg-slate-100 dark:bg-zinc-800/80 p-3 text-xs text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700">
                      <span className="font-bold text-slate-900 dark:text-zinc-100 block mb-0.5">
                        Psychological Insight:
                      </span>
                      {choice.psychologicalInsight}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Spoken vs Written Response Section */
        <div className="space-y-4">
          {/* Mode Selector */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-zinc-800 p-1 border border-slate-200 dark:border-zinc-700">
              <button
                type="button"
                id="mode-toggle-text"
                onClick={() => setInputMode('TEXT')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  inputMode === 'TEXT'
                    ? 'bg-white dark:bg-zinc-700 text-slate-900 dark:text-zinc-100 shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>Written Delivery</span>
              </button>
              <button
                type="button"
                id="mode-toggle-audio"
                onClick={() => setInputMode('AUDIO_TRANSCRIPT')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  inputMode === 'AUDIO_TRANSCRIPT'
                    ? 'bg-white dark:bg-zinc-700 text-slate-900 dark:text-zinc-100 shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Vocal Recording</span>
              </button>
            </div>

            <div className="text-xs font-medium text-slate-500 dark:text-zinc-400 font-mono">
              {wordCount} words
            </div>
          </div>

          {/* Voice input mode */}
          {inputMode === 'AUDIO_TRANSCRIPT' && (
            <AudioRecorder
              disabled={isSubmitting}
              onTranscriptionComplete={handleVoiceTranscription}
            />
          )}

          {/* Text editor */}
          <div className="space-y-2">
            <textarea
              id="practice-response-textarea"
              rows={6}
              disabled={isSubmitting}
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Speak or compose your answer here. Remember: Anchor your point first, support with reasons and concrete evidence, and conclude decisively..."
              className="w-full rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 text-sm text-slate-900 dark:text-zinc-100 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600 disabled:opacity-60 placeholder:text-slate-400 dark:placeholder:text-zinc-500 leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* Bottom Submission Action */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200/90 dark:border-zinc-800 pt-6">
        <span className="text-xs text-slate-500 dark:text-zinc-400">
          Evaluated against clarity, cognitive structure, and rhetorical persuasion.
        </span>

        <button
          type="button"
          id="practice-submit-btn"
          disabled={isSubmitting}
          onClick={handleSubmit}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-7 py-3 text-xs font-bold text-white transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Analyzing Communication Structure...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>Submit for AI Evaluation</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
