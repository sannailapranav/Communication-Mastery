import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Languages,
  Lock,
  ChevronRight,
  Loader2,
  RotateCcw,
  Sparkles,
  MessageSquare
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useJourney } from '../../context/JourneyContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { JOURNEY_LEVELS } from '../../data/journeyCurriculum';
import { sound } from '../../services/soundEngine';
import { buildLearnCardData } from './lessonCardBuilder';
import {
  buildLessonExercises,
  ChoiceOption,
  FillBlankExercise,
  BuildReplyExercise
} from './lessonGameBuilder';
import {
  buildCardTranslationCacheKey,
  getCachedCardTranslation,
  translateLearnCard,
  translatePracticeExercise,
  TranslatedCardData,
  TranslatedLearnCard,
  TranslatedChoiceExercise,
  TranslatedFillBlankExercise,
  TranslatedBuildReplyExercise
} from './lessonTranslator';

interface MasteryLessonPlayerProps {
  levelNumber: number;
  onBackToMap: () => void;
  onAdvanceToNextLevel: (nextLevelNumber: number) => void;
  onPracticeWithAI?: (prompt: string) => void;
}

type LessonPhase = 'learn' | 'practice' | 'complete';

const TOTAL_EXERCISES = 6;
const XP_PER_LESSON = 120;

interface SavedLessonProgress {
  levelId: number;
  phase: 'learn' | 'practice';
  stepIndex: number;
  completedExerciseIndices: number[];
  streak: number;
  firstTryCount: number;
  updatedAt: number;
}

function getLessonProgressStorageKey(levelId: number): string {
  return `infirien_lesson_progress_${levelId}`;
}

function loadSavedLessonProgress(levelId: number): SavedLessonProgress | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getLessonProgressStorageKey(levelId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLessonProgress>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.levelId !== levelId ||
      parsed.phase !== 'practice' ||
      typeof parsed.stepIndex !== 'number' ||
      !Number.isInteger(parsed.stepIndex) ||
      parsed.stepIndex < 0 ||
      parsed.stepIndex >= TOTAL_EXERCISES
    ) {
      return null;
    }

    const completedExerciseIndices = Array.isArray(parsed.completedExerciseIndices)
      ? Array.from(
          new Set(
            parsed.completedExerciseIndices.filter(
              (idx): idx is number =>
                typeof idx === 'number' &&
                Number.isInteger(idx) &&
                idx >= 0 &&
                idx < TOTAL_EXERCISES
            )
          )
        ).sort((a, b) => a - b)
      : [];

    const streak =
      typeof parsed.streak === 'number' && Number.isInteger(parsed.streak) && parsed.streak >= 0
        ? Math.min(TOTAL_EXERCISES, parsed.streak)
        : 0;

    const firstTryCount =
      typeof parsed.firstTryCount === 'number' &&
      Number.isInteger(parsed.firstTryCount) &&
      parsed.firstTryCount >= 0
        ? Math.min(TOTAL_EXERCISES, parsed.firstTryCount)
        : 0;

    return {
      levelId,
      phase: 'practice',
      stepIndex: parsed.stepIndex,
      completedExerciseIndices,
      streak,
      firstTryCount,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now()
    };
  } catch {
    return null;
  }
}

function saveLessonProgress(progress: SavedLessonProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getLessonProgressStorageKey(progress.levelId),
      JSON.stringify(progress)
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function clearSavedLessonProgress(levelId: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getLessonProgressStorageKey(levelId));
  } catch {
    // Ignore storage errors
  }
}

function triggerHaptic(type: 'tap' | 'success' | 'error') {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (type === 'tap') navigator.vibrate(10);
    else if (type === 'success') navigator.vibrate([16, 35, 24]);
    else navigator.vibrate([22, 24, 22]);
  } catch {
    // Ignore restricted haptic contexts
  }
}

export const MasteryLessonPlayer: React.FC<MasteryLessonPlayerProps> = ({
  levelNumber,
  onBackToMap,
  onAdvanceToNextLevel,
  onPracticeWithAI
}) => {
  const { user } = useAuth();
  const { settings, triggerConfetti } = useUserSettings();
  const {
    activeLevelData,
    levelLoadError,
    isLoading,
    loadLevel,
    startLevel,
    completeLevel
  } = useJourney();

  const initialSavedProgress = useMemo(
    () => loadSavedLessonProgress(levelNumber),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [phase, setPhase] = useState<LessonPhase>(() => initialSavedProgress?.phase ?? 'learn');
  const [stepIndex, setStepIndex] = useState<number>(() => initialSavedProgress?.stepIndex ?? 0); // 0..5
  const [completedExerciseIndices, setCompletedExerciseIndices] = useState<number[]>(
    () => initialSavedProgress?.completedExerciseIndices ?? []
  );
  const [isCompleting, setIsCompleting] = useState<boolean>(false);

  // Per-round scoring & streak state
  const [streak, setStreak] = useState<number>(() => initialSavedProgress?.streak ?? 0);
  const [firstTryCount, setFirstTryCount] = useState<number>(
    () => initialSavedProgress?.firstTryCount ?? 0
  );
  const [hadMistakeThisStep, setHadMistakeThisStep] = useState<boolean>(false);
  const [stepSolved, setStepSolved] = useState<boolean>(false);

  // Choice exercises state (Ex 1, 3, 6)
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);

  // Fill-in-the-blank exercises state (Ex 2, 5): chip IDs placed in each blank slot
  const [filledBlanks, setFilledBlanks] = useState<(string | null)[]>([]);

  // Build-the-reply exercise state (Ex 4): tile IDs in tapped order
  const [arrangedTileIds, setArrangedTileIds] = useState<string[]>([]);

  // Flicker-free structured full-card translation state
  const [isTranslated, setIsTranslated] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [translatedCard, setTranslatedCard] = useState<TranslatedCardData | null>(null);
  const translateReqIdRef = useRef<number>(0);

  // 100% static Card 0 (10 core everyday psychological frameworks) + 6 static tap exercises
  const learnCard = useMemo(() => buildLearnCardData(levelNumber), [levelNumber]);
  const exercises = useMemo(() => buildLessonExercises(levelNumber), [levelNumber]);
  const currentExercise = exercises[stepIndex];

  const levelTitle =
    activeLevelData?.title ||
    JOURNEY_LEVELS[levelNumber]?.title ||
    `Level ${levelNumber}`;

  const handleOpenAIPractice = () => {
    if (!onPracticeWithAI) return;
    sound.playClick();
    triggerHaptic('tap');
    const prompt = `I just completed ${levelTitle} on ${learnCard.framework.name}. Roleplay real-life everyday psychological situations with me one by one so I can practice this skill naturally. Start with the first situation and wait for my reply.`;
    onPracticeWithAI(prompt);
  };

  // Preferred translation target language
  const targetLanguage = useMemo(() => {
    const settingLang = settings.defaultTranslatorLanguage;
    if (settingLang && settingLang !== 'English') return settingLang;
    if (user?.preferredAILanguage && user.preferredAILanguage !== 'English') {
      return user.preferredAILanguage;
    }
    if (user?.motherTongue && user.motherTongue !== 'English') {
      return user.motherTongue;
    }
    return 'Telugu (Tenglish)';
  }, [settings.defaultTranslatorLanguage, user?.preferredAILanguage, user?.motherTongue]);

  const scriptPreference: 'romanized' | 'native' = useMemo(() => {
    const nativeMarkers = [
      'Native',
      'తెలుగు',
      'हिन्दी',
      'தமிழ்',
      'ಕನ್ನಡ',
      'मराठी',
      'বাংলা',
      'ગુજરાતી',
      'മലയാളം'
    ];
    if (nativeMarkers.some((m) => targetLanguage.includes(m))) {
      return 'native';
    }
    return user?.scriptPreference === 'native' ? 'native' : 'romanized';
  }, [targetLanguage, user?.scriptPreference]);

  const activeCardId = phase === 'learn' ? 'card-0' : `ex-${stepIndex}`;
  const translationCacheKey = buildCardTranslationCacheKey(
    levelNumber,
    activeCardId,
    targetLanguage,
    scriptPreference
  );

  // Typed active translations matching the current card (only active when isTranslated === true)
  const activeLearnTr: TranslatedLearnCard | null =
    isTranslated && translatedCard?.kind === 'learn' ? translatedCard : null;
  const activeChoiceTr: TranslatedChoiceExercise | null =
    isTranslated && translatedCard?.kind === 'choice' ? translatedCard : null;
  const activeFillTr: TranslatedFillBlankExercise | null =
    isTranslated && translatedCard?.kind === 'fill_blank' ? translatedCard : null;
  const activeBuildTr: TranslatedBuildReplyExercise | null =
    isTranslated && translatedCard?.kind === 'build_reply' ? translatedCard : null;

  // Restore saved in-progress lesson step (if any) or start cleanly at Card 0 when level changes
  useEffect(() => {
    let isMounted = true;
    translateReqIdRef.current += 1;
    const saved = loadSavedLessonProgress(levelNumber);

    setPhase(saved ? saved.phase : 'learn');
    setStepIndex(saved ? saved.stepIndex : 0);
    setCompletedExerciseIndices(saved ? saved.completedExerciseIndices : []);
    setIsCompleting(false);
    setStreak(saved ? saved.streak : 0);
    setFirstTryCount(saved ? saved.firstTryCount : 0);
    setHadMistakeThisStep(false);
    setStepSolved(false);
    setSelectedChoiceId(null);
    setFilledBlanks([]);
    setArrangedTileIds([]);
    setIsTranslated(false);
    setIsTranslating(false);
    setTranslateError(null);
    setTranslatedCard(null);

    const init = async () => {
      sound.setMood('lesson');
      const ok = await loadLevel(levelNumber);
      if (ok && isMounted) {
        await startLevel(levelNumber);
      }
    };
    init();

    return () => {
      isMounted = false;
    };
  }, [levelNumber]);

  // Reset per-exercise state & clear any in-flight translation UI whenever changing cards or language
  useEffect(() => {
    translateReqIdRef.current += 1;
    setHadMistakeThisStep(false);
    setStepSolved(false);
    setSelectedChoiceId(null);
    setArrangedTileIds([]);
    setIsTranslated(false);
    setIsTranslating(false);
    setTranslateError(null);
    setTranslatedCard(getCachedCardTranslation(translationCacheKey));

    if (
      phase === 'practice' &&
      (currentExercise.type === 'fill_blank' || currentExercise.type === 'word_bridge')
    ) {
      setFilledBlanks(new Array(currentExercise.answers.length).fill(null));
    } else {
      setFilledBlanks([]);
    }
  }, [phase, stepIndex, currentExercise, translationCacheKey]);

  const handleClose = () => {
    sound.playClick();
    onBackToMap();
  };

  const handleStartPractice = () => {
    sound.playClick();
    triggerHaptic('tap');
    setPhase('practice');
    setStepIndex(0);
    setCompletedExerciseIndices([]);
    saveLessonProgress({
      levelId: levelNumber,
      phase: 'practice',
      stepIndex: 0,
      completedExerciseIndices: [],
      streak: 0,
      firstTryCount: 0,
      updatedAt: Date.now()
    });
  };

  // Mark an exercise as solved with audio, haptic, streak celebration, and immediate progress persistence
  const markExerciseSolved = (isFinalBoss: boolean) => {
    if (stepSolved) return;
    setStepSolved(true);

    const nextStreak = !hadMistakeThisStep ? streak + 1 : streak;
    const nextFirstTryCount = !hadMistakeThisStep ? firstTryCount + 1 : firstTryCount;
    const nextCompletedIndices = completedExerciseIndices.includes(stepIndex)
      ? completedExerciseIndices
      : [...completedExerciseIndices, stepIndex].sort((a, b) => a - b);

    if (!hadMistakeThisStep) {
      setStreak(nextStreak);
      setFirstTryCount(nextFirstTryCount);
    }
    setCompletedExerciseIndices(nextCompletedIndices);

    // Save the next exercise step immediately so leaving right after answering resumes on the next card
    const nextResumeStepIndex =
      stepIndex < TOTAL_EXERCISES - 1 ? stepIndex + 1 : TOTAL_EXERCISES - 1;
    saveLessonProgress({
      levelId: levelNumber,
      phase: 'practice',
      stepIndex: nextResumeStepIndex,
      completedExerciseIndices: nextCompletedIndices,
      streak: nextStreak,
      firstTryCount: nextFirstTryCount,
      updatedAt: Date.now()
    });

    triggerHaptic('success');
    if (isFinalBoss) {
      sound.playLevelUp();
      triggerConfetti();
    } else {
      sound.playUnlockChime();
    }
  };

  const markMistake = () => {
    setHadMistakeThisStep(true);
    setStreak(0);
    sound.playClick();
    triggerHaptic('error');
  };

  // Single-fetch, permanently cached, flicker-free full-card Translate toggle
  const handleToggleTranslate = async () => {
    if (isTranslating) return;
    sound.playClick();
    triggerHaptic('tap');

    // Toggle back to English immediately in 0ms
    if (isTranslated) {
      setIsTranslated(false);
      setTranslateError(null);
      return;
    }

    // 1. If already cached in memory or localStorage, render immediately in 0ms
    const cached = getCachedCardTranslation(translationCacheKey);
    if (cached) {
      setTranslatedCard(cached);
      setIsTranslated(true);
      setTranslateError(null);
      return;
    }

    // 2. Fetch one verified full-card translation cleanly (no rough placeholder swap)
    const reqId = ++translateReqIdRef.current;
    setIsTranslating(true);
    setTranslateError(null);

    try {
      const data =
        phase === 'learn'
          ? await translateLearnCard(
              translationCacheKey,
              learnCard.framework,
              targetLanguage,
              scriptPreference
            )
          : await translatePracticeExercise(
              translationCacheKey,
              currentExercise,
              targetLanguage,
              scriptPreference
            );

      // Only apply to UI if learner is still on this same card
      if (translateReqIdRef.current === reqId) {
        setTranslatedCard(data);
        setIsTranslated(true);
        setTranslateError(null);
      }
    } catch {
      if (translateReqIdRef.current === reqId) {
        setTranslateError('Could not translate right now. Tap Translate to try again.');
      }
    } finally {
      if (translateReqIdRef.current === reqId) {
        setIsTranslating(false);
      }
    }
  };

  // Choice tap handler (Ex 1, 3, 6)
  const handleSelectChoice = (option: ChoiceOption, isFinalBoss: boolean) => {
    if (stepSolved) return;
    setSelectedChoiceId(option.id);

    if (option.isBest) {
      markExerciseSolved(isFinalBoss);
    } else {
      markMistake();
    }
  };

  // Fill-in-the-blank handlers (Ex 2, 5)
  const handleTapWordChip = (chipId: string, exercise: FillBlankExercise) => {
    if (stepSolved) return;
    if (filledBlanks.includes(chipId)) return;

    // Follow visual blank order so translated sentence grammar fills cleanly left-to-right
    const visualBlankOrder = activeFillTr
      ? activeFillTr.sentenceTokens
          .filter((t): t is { type: 'blank'; blankIndex: number } => t.type === 'blank')
          .map((t) => t.blankIndex)
      : exercise.answers.map((_, idx) => idx);

    const nextEmptyIdx = visualBlankOrder.find((idx) => filledBlanks[idx] === null);
    if (nextEmptyIdx === undefined) return;

    sound.playNodeSelect();
    triggerHaptic('tap');

    const updated = [...filledBlanks];
    updated[nextEmptyIdx] = chipId;
    setFilledBlanks(updated);

    if (updated.every((slot) => slot !== null)) {
      const chosenWords = updated.map(
        (id) => exercise.wordBank.find((w) => w.id === id)?.word || ''
      );
      const isCorrect = exercise.answers.every(
        (ans, idx) => ans.toLowerCase() === chosenWords[idx]?.toLowerCase()
      );
      if (isCorrect) {
        markExerciseSolved(false);
      } else {
        markMistake();
      }
    }
  };

  const handleClearBlankSlot = (slotIdx: number) => {
    if (stepSolved) return;
    if (!filledBlanks[slotIdx]) return;
    sound.playClick();
    triggerHaptic('tap');
    const updated = [...filledBlanks];
    updated[slotIdx] = null;
    setFilledBlanks(updated);
  };

  // Word-tile arrange handlers (Ex 4)
  const handleTapBankTile = (tileId: string, exercise: BuildReplyExercise) => {
    if (stepSolved) return;
    if (arrangedTileIds.includes(tileId)) return;

    sound.playNodeSelect();
    triggerHaptic('tap');

    const nextOrder = [...arrangedTileIds, tileId];
    setArrangedTileIds(nextOrder);

    if (nextOrder.length === exercise.correctTiles.length) {
      const builtText = nextOrder
        .map((id) => exercise.shuffledTiles.find((t) => t.id === id)?.text || '')
        .join(' ');
      const expectedText = exercise.correctTiles.join(' ');
      if (builtText === expectedText) {
        markExerciseSolved(false);
      } else {
        markMistake();
      }
    }
  };

  const handleRemoveArrangedTile = (tileId: string) => {
    if (stepSolved) return;
    sound.playClick();
    triggerHaptic('tap');
    setArrangedTileIds((prev) => prev.filter((id) => id !== tileId));
  };

  // Advance to next exercise or claim XP on Exercise 6
  const handleNextOrFinish = async () => {
    if (!stepSolved) return;

    if (stepIndex < TOTAL_EXERCISES - 1) {
      sound.playClick();
      triggerHaptic('tap');
      const nextStep = stepIndex + 1;
      setStepIndex(nextStep);
      saveLessonProgress({
        levelId: levelNumber,
        phase: 'practice',
        stepIndex: nextStep,
        completedExerciseIndices,
        streak,
        firstTryCount,
        updatedAt: Date.now()
      });
      return;
    }

    if (isCompleting) return;
    setIsCompleting(true);
    sound.setMood('complete');

    const accuracyScore = Math.max(
      80,
      Math.min(100, Math.round(70 + (firstTryCount / TOTAL_EXERCISES) * 30))
    );

    try {
      await completeLevel(levelNumber, {
        score: accuracyScore,
        answers: {
          1: `Completed ${learnCard.framework.name}: ${firstTryCount}/${TOTAL_EXERCISES} first try`
        },
        evaluation: {
          overallScore: accuracyScore,
          depthOfReflection: accuracyScore,
          selfAwarenessScore: accuracyScore,
          communicationClarity: accuracyScore,
          individualAnswersFeedback: [
            {
              questionNumber: 1,
              questionText: learnCard.framework.name,
              observation: `Practiced ${learnCard.framework.name} across ${TOTAL_EXERCISES} everyday scenarios.`,
              psychologicalInterpretation: 'Calm & Clear',
              growthNuance: learnCard.framework.ideaLines[1]
            }
          ],
          whatYouUnderstood: [`Practiced ${learnCard.framework.name} in everyday life`],
          whatYouNoticed: [`${firstTryCount} of ${TOTAL_EXERCISES} solved on the first tap`],
          needsDeeperUnderstanding: [],
          communicationInsight: learnCard.framework.ideaLines[0],
          mentorVerdict: `Well done completing Level ${levelNumber}!`,
          oneKeyPrinciple: learnCard.framework.ideaLines[0]
        }
      });
    } catch (err) {
      console.warn('Level completion sync notice:', err);
    } finally {
      clearSavedLessonProgress(levelNumber);
      setIsCompleting(false);
      setPhase('complete');
    }
  };

  // Determine current feedback banner state (translated in-place when Translate is active)
  const feedbackBanner = useMemo(() => {
    if (phase !== 'practice') return null;

    if (
      currentExercise.type === 'quick_spot' ||
      currentExercise.type === 'fix_reactive' ||
      currentExercise.type === 'final_boss'
    ) {
      const chosen = currentExercise.options.find((o) => o.id === selectedChoiceId);
      if (!chosen) return null;
      const trOpt = activeChoiceTr?.options[chosen.id];
      const baseCorrectTitle = activeChoiceTr
        ? activeChoiceTr.correctTitle
        : currentExercise.type === 'final_boss'
          ? 'Final Challenge cleared'
          : 'Nice! Calm & clear';
      const wrongTitle = activeChoiceTr
        ? activeChoiceTr.wrongTitle
        : 'Almost — try the calmer option';

      return {
        isCorrect: chosen.isBest,
        title: chosen.isBest
          ? currentExercise.type === 'final_boss'
            ? `${baseCorrectTitle} · +${XP_PER_LESSON} XP`
            : streak >= 2
              ? `${baseCorrectTitle} · ${streak} in a row`
              : baseCorrectTitle
          : wrongTitle,
        detail: trOpt?.feedback || chosen.feedback
      };
    }

    if (currentExercise.type === 'fill_blank' || currentExercise.type === 'word_bridge') {
      const allFilled =
        filledBlanks.length === currentExercise.answers.length &&
        filledBlanks.every((slot) => slot !== null);
      if (!allFilled) return null;
      const baseCorrectTitle = activeFillTr ? activeFillTr.correctTitle : 'Spot on!';
      const wrongTitle = activeFillTr
        ? activeFillTr.wrongTitle
        : 'Almost — tap a filled word to swap it';

      return {
        isCorrect: stepSolved,
        title: stepSolved
          ? streak >= 2
            ? `${baseCorrectTitle} · ${streak} in a row`
            : baseCorrectTitle
          : wrongTitle,
        detail: stepSolved
          ? activeFillTr?.successFeedback || currentExercise.successFeedback
          : activeFillTr?.retryFeedback || currentExercise.retryFeedback
      };
    }

    if (currentExercise.type === 'build_reply') {
      const allPlaced = arrangedTileIds.length === currentExercise.correctTiles.length;
      if (!allPlaced) return null;
      const baseCorrectTitle = activeBuildTr ? activeBuildTr.correctTitle : 'Smooth reply!';
      const wrongTitle = activeBuildTr
        ? activeBuildTr.wrongTitle
        : 'Almost — tap a tile to reorder';

      return {
        isCorrect: stepSolved,
        title: stepSolved
          ? streak >= 2
            ? `${baseCorrectTitle} · ${streak} in a row`
            : baseCorrectTitle
          : wrongTitle,
        detail: stepSolved
          ? activeBuildTr?.successFeedback || currentExercise.successFeedback
          : activeBuildTr?.retryFeedback || currentExercise.retryFeedback
      };
    }

    return null;
  }, [
    phase,
    currentExercise,
    selectedChoiceId,
    filledBlanks,
    arrangedTileIds,
    stepSolved,
    streak,
    activeChoiceTr,
    activeFillTr,
    activeBuildTr
  ]);

  // Locked level view
  if (levelLoadError?.isLocked) {
    const requiredLevel =
      levelLoadError.requiredLevel || (levelNumber > 1 ? levelNumber - 1 : 1);
    const targetToPlay = levelLoadError.currentUnlockedLevel || requiredLevel;

    return (
      <div className="w-full min-h-[calc(100vh-140px)] bg-[#FAF9F6] dark:bg-stone-950 rounded-3xl flex items-center justify-center p-6 animate-subtle-fade">
        <div className="bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-3xl p-8 max-w-md w-full text-center space-y-5 shadow-[0_2px_16px_rgba(24,24,27,0.04)]">
          <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-700 dark:text-stone-300 mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium tracking-wide text-stone-500 dark:text-stone-400">
              Level {levelNumber} locked
            </p>
            <h2 className="text-2xl font-display font-bold text-stone-900 dark:text-stone-100">
              Complete Level {requiredLevel} first
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              {levelLoadError.message || `Finish Level ${requiredLevel} to unlock this lesson.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onAdvanceToNextLevel(targetToPlay);
            }}
            className="w-full py-3.5 px-5 rounded-2xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-display font-semibold text-base hover:bg-stone-800 dark:hover:bg-white transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Go to Level {targetToPlay}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // Brief loading state only while level lock status is checked
  if (isLoading && phase === 'learn' && !learnCard) {
    return (
      <div className="w-full min-h-[calc(100vh-140px)] bg-[#FAF9F6] dark:bg-stone-950 rounded-3xl flex items-center justify-center p-8 animate-subtle-fade">
        <div className="text-center space-y-3">
          <Loader2 className="w-6 h-6 text-stone-700 dark:text-stone-300 animate-spin mx-auto" />
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Loading Level {levelNumber}...
          </p>
        </div>
      </div>
    );
  }

  const progressPercent =
    phase === 'complete'
      ? 100
      : phase === 'learn'
        ? 8
        : ((stepIndex + (stepSolved ? 1 : 0.25)) / TOTAL_EXERCISES) * 100;

  const progressLabel =
    phase === 'learn'
      ? 'Learn'
      : phase === 'complete'
        ? `${TOTAL_EXERCISES} / ${TOTAL_EXERCISES}`
        : `${stepIndex + 1} / ${TOTAL_EXERCISES}`;

  const renderTranslateToggle = () => (
    <button
      type="button"
      onClick={handleToggleTranslate}
      disabled={isTranslating}
      aria-pressed={isTranslated}
      aria-label={isTranslated ? 'Switch back to English' : 'Translate this card'}
      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer shrink-0 active:scale-[0.97] ${
        isTranslated
          ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
          : 'border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-800/70 text-stone-600 dark:text-stone-300 hover:border-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
      } disabled:opacity-65 disabled:cursor-wait`}
    >
      {isTranslating ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Languages className="w-3.5 h-3.5" />
      )}
      <span>
        {isTranslating ? 'Translating…' : isTranslated ? 'English' : 'Translate'}
      </span>
    </button>
  );

  // Active translated situation & prompt for practice cards
  const displayPracticeSituation =
    activeChoiceTr?.situation ||
    activeFillTr?.situation ||
    activeBuildTr?.situation ||
    currentExercise.situation;

  const displayPracticePrompt =
    activeChoiceTr?.prompt ||
    activeFillTr?.prompt ||
    activeBuildTr?.prompt ||
    currentExercise.prompt;

  return (
    <div className="w-full min-h-[calc(100vh-140px)] bg-[#FAF9F6] dark:bg-stone-950 rounded-3xl px-4 py-6 sm:px-8 sm:py-10 flex flex-col">
      {/* Clean Top Bar: X close button + Linear Progress Bar + Learn / 1..6 Counter */}
      <header className="max-w-xl w-full mx-auto flex items-center gap-4 mb-7 sm:mb-9">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close lesson"
          className="w-10 h-10 -ml-1.5 rounded-full flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>

        <div
          className="flex-1 h-3 rounded-full bg-stone-200/90 dark:bg-stone-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={phase === 'learn' ? 0 : phase === 'complete' ? TOTAL_EXERCISES : stepIndex + 1}
          aria-valuemin={0}
          aria-valuemax={TOTAL_EXERCISES}
          aria-label={
            phase === 'learn'
              ? 'Learn the technique'
              : `Exercise ${phase === 'complete' ? TOTAL_EXERCISES : stepIndex + 1} of ${TOTAL_EXERCISES}`
          }
        >
          <div
            className="h-full rounded-full bg-emerald-500 dark:bg-emerald-500 transition-all duration-500 ease-out"
            style={{ width: `${Math.min(100, progressPercent)}%` }}
          />
        </div>

        <span className="text-sm font-semibold tabular-nums text-stone-500 dark:text-stone-400 shrink-0 select-none">
          {progressLabel}
        </span>
      </header>

      {/* Single Centered Card */}
      <main className="flex-1 flex items-center justify-center">
        <div
          key={`${phase}-${levelNumber}-${stepIndex}`}
          className="max-w-xl w-full bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-3xl p-6 sm:p-9 shadow-[0_2px_18px_rgba(24,24,27,0.04)] animate-subtle-fade"
        >
          {/* ============================================================
              CARD 0 — LEARN THE TECHNIQUE (BEFORE QUESTION 1 / 6)
             ============================================================ */}
          {phase === 'learn' && (
            <div className="space-y-6">
              {/* Header Row: Quiet Kicker + Inline Translate Toggle */}
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-wide text-stone-500 dark:text-stone-400">
                  Level {levelNumber} · Learn the Technique
                  {activeLearnTr ? ` · ${activeLearnTr.languageLabel}` : ''}
                </p>
                {renderTranslateToggle()}
              </div>

              {translateError && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  {translateError}
                </p>
              )}

              {/* Framework Name + 2-Line Plain Idea (translated in-place inside exact boxes) */}
              <div className="space-y-2.5">
                <h1 className="text-2xl sm:text-[28px] font-display font-bold tracking-tight text-stone-900 dark:text-stone-50 leading-snug">
                  {activeLearnTr ? activeLearnTr.name : learnCard.framework.name}
                </h1>
                <div className="space-y-1.5 text-[15px] sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed">
                  <p>{activeLearnTr ? activeLearnTr.ideaLines[0] : learnCard.framework.ideaLines[0]}</p>
                  <p>{activeLearnTr ? activeLearnTr.ideaLines[1] : learnCard.framework.ideaLines[1]}</p>
                </div>
              </div>

              {/* 3 Tiny Visual Steps (translated cleanly inside each separate step box) */}
              <div className="grid grid-cols-3 gap-2.5">
                {(activeLearnTr ? activeLearnTr.steps : learnCard.framework.steps).map((stepText, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-stone-200/85 dark:border-stone-800 bg-[#FAF9F6] dark:bg-stone-950 p-3 sm:p-3.5 flex flex-col gap-2"
                  >
                    <span className="w-6 h-6 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-bold flex items-center justify-center tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-xs sm:text-[13px] font-semibold text-stone-800 dark:text-stone-200 leading-snug">
                      {stepText}
                    </span>
                  </div>
                ))}
              </div>

              {/* 1 Everyday Reactive vs. Calm Example (both boxes translated in-place) */}
              <div className="space-y-2.5 pt-1">
                <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  Example:{' '}
                  {activeLearnTr
                    ? activeLearnTr.exampleSituation
                    : learnCard.framework.example.situation}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-rose-200/90 dark:border-rose-900/60 bg-rose-50/45 dark:bg-rose-950/25 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 text-xs font-semibold">
                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Reactive</span>
                    </div>
                    <p className="text-[13px] sm:text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
                      “{activeLearnTr ? activeLearnTr.exampleReactive : learnCard.framework.example.reactive}”
                    </p>
                  </div>

                  <div className="rounded-2xl border border-emerald-200/90 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/25 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Calm</span>
                    </div>
                    <p className="text-[13px] sm:text-sm font-medium text-stone-900 dark:text-stone-100 leading-relaxed">
                      “{activeLearnTr ? activeLearnTr.exampleCalm : learnCard.framework.example.calm}”
                    </p>
                  </div>
                </div>
              </div>

              {/* Single Primary CTA to Begin Practice 1 / 6 */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleStartPractice}
                  className="w-full py-3.5 px-6 rounded-2xl bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-stone-900 font-display font-semibold text-base shadow-[0_3px_0_0_rgba(12,10,9,0.45)] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Got it, Let’s Practice</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================
              EXERCISES 1 / 6 TO 6 / 6 (100% STATIC TAP-ONLY GAME)
             ============================================================ */}
          {phase === 'practice' && (
            <div className="space-y-6">
              {/* Card Header Row: Quiet Exercise Label + Compact Inline Translate Toggle */}
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-wide text-stone-500 dark:text-stone-400">
                  {learnCard.framework.name} · {currentExercise.label}
                  {isTranslated && translatedCard ? ` · ${translatedCard.languageLabel}` : ''}
                </p>
                {renderTranslateToggle()}
              </div>

              {translateError && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  {translateError}
                </p>
              )}

              {/* Situation & Question (Translated cleanly in-place inside its exact box) */}
              <div className="space-y-2">
                <h2 className="text-lg sm:text-[21px] font-display font-bold tracking-tight text-stone-900 dark:text-stone-50 leading-snug">
                  {displayPracticeSituation}
                </h2>
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">
                  {displayPracticePrompt}
                </p>
              </div>

              {/* Exercise 3 — Reactive Quote Box */}
              {currentExercise.type === 'fix_reactive' && (
                <div className="rounded-2xl border border-rose-200/90 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/25 px-4 py-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 text-xs font-semibold">
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Reactive reply</span>
                  </div>
                  <p className="text-[15px] sm:text-base font-medium text-stone-900 dark:text-stone-100 leading-relaxed">
                    “{activeChoiceTr?.reactiveQuote || currentExercise.reactiveQuote}”
                  </p>
                </div>
              )}

              {/* Exercises 1, 3, 6 — Tappable Choice Cards (every option translated in its own button) */}
              {(currentExercise.type === 'quick_spot' ||
                currentExercise.type === 'fix_reactive' ||
                currentExercise.type === 'final_boss') && (
                <div className="space-y-3" role="radiogroup" aria-label={displayPracticePrompt}>
                  {currentExercise.options.map((option) => {
                    const isSelected = selectedChoiceId === option.id;
                    const isBestSolved = stepSolved && option.isBest;
                    const isWrongSelected = isSelected && !option.isBest;
                    const optionDisplayText = activeChoiceTr?.options[option.id]?.text || option.text;

                    let cardClasses =
                      'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-stone-400 dark:hover:border-stone-500 text-stone-800 dark:text-stone-100 shadow-[0_2px_0_0_rgba(214,211,209,0.85)] dark:shadow-[0_2px_0_0_rgba(41,37,36,0.9)]';

                    if (isBestSolved) {
                      cardClasses =
                        'border-emerald-500 dark:border-emerald-500 bg-emerald-50/75 dark:bg-emerald-950/40 text-stone-900 dark:text-stone-50 shadow-[0_2px_0_0_rgba(16,185,129,0.35)]';
                    } else if (isWrongSelected) {
                      cardClasses =
                        'border-amber-400 dark:border-amber-500 bg-amber-50/75 dark:bg-amber-950/35 text-stone-900 dark:text-stone-50 shadow-[0_2px_0_0_rgba(245,158,11,0.3)]';
                    } else if (stepSolved) {
                      cardClasses =
                        'border-stone-200/70 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/50 text-stone-400 dark:text-stone-500 shadow-none';
                    }

                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={stepSolved}
                        onClick={() =>
                          handleSelectChoice(option, currentExercise.type === 'final_boss')
                        }
                        className={`w-full min-h-[58px] text-left rounded-2xl border px-4 py-3.5 transition-all flex items-start justify-between gap-3 ${
                          stepSolved
                            ? 'cursor-default'
                            : 'cursor-pointer active:translate-y-[2px] active:shadow-none'
                        } ${cardClasses}`}
                      >
                        <span className="text-[15px] leading-relaxed font-medium">
                          {optionDisplayText}
                        </span>
                        {isBestSolved && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        )}
                        {isWrongSelected && (
                          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Exercises 2 & 5 — Fill the Missing Word (Sentence + Blanks + Word Chips translated in-place) */}
              {(currentExercise.type === 'fill_blank' ||
                currentExercise.type === 'word_bridge') && (() => {
                const allFilled =
                  filledBlanks.length === currentExercise.answers.length &&
                  filledBlanks.every((s) => s !== null);

                const visualTokens = activeFillTr
                  ? activeFillTr.sentenceTokens
                  : currentExercise.segments.flatMap((seg, segIdx) => {
                      const list: Array<
                        | { type: 'text'; value: string }
                        | { type: 'blank'; blankIndex: number }
                      > = [];
                      if (seg) list.push({ type: 'text', value: seg });
                      if (segIdx < currentExercise.answers.length) {
                        list.push({ type: 'blank', blankIndex: segIdx });
                      }
                      return list;
                    });

                const visualBlankOrder = visualTokens
                  .filter((t): t is { type: 'blank'; blankIndex: number } => t.type === 'blank')
                  .map((t) => t.blankIndex);
                const nextEmptyBlankIndex = visualBlankOrder.find(
                  (idx) => filledBlanks[idx] === null
                );

                return (
                  <div className="space-y-5">
                    <div
                      className={`rounded-2xl border p-5 transition-colors leading-[2.1] text-base sm:text-[17px] font-medium ${
                        stepSolved
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/45 dark:bg-emerald-950/25 text-stone-900 dark:text-stone-50'
                          : allFilled
                            ? 'border-amber-300 dark:border-amber-800 bg-amber-50/45 dark:bg-amber-950/20 text-stone-900 dark:text-stone-50'
                            : 'border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-stone-950 text-stone-800 dark:text-stone-100'
                      }`}
                    >
                      <span>“</span>
                      {visualTokens.map((token, tokIdx) => {
                        if (token.type === 'text') {
                          return <span key={`txt-${tokIdx}`}>{token.value}</span>;
                        }

                        const blankIdx = token.blankIndex;
                        const chipId = filledBlanks[blankIdx];
                        const rawWord = chipId
                          ? currentExercise.wordBank.find((w) => w.id === chipId)?.word
                          : null;
                        const chipWord =
                          chipId && activeFillTr?.wordBank[chipId]
                            ? activeFillTr.wordBank[chipId]
                            : rawWord;
                        const isActiveSlot = blankIdx === nextEmptyBlankIndex;

                        return (
                          <button
                            key={`blk-${blankIdx}`}
                            type="button"
                            disabled={!chipWord || stepSolved}
                            onClick={() => handleClearBlankSlot(blankIdx)}
                            aria-label={
                              chipWord
                                ? `Remove ${chipWord} from blank ${blankIdx + 1}`
                                : `Blank ${blankIdx + 1}`
                            }
                            className={`inline-flex items-center justify-center min-w-[88px] px-3 py-0.5 mx-1 rounded-xl border text-[15px] font-semibold align-baseline transition-all ${
                              chipWord
                                ? stepSolved
                                  ? 'border-emerald-500 bg-emerald-100/90 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-100 cursor-default'
                                  : allFilled
                                    ? 'border-amber-400 bg-amber-100/90 dark:bg-amber-900/50 text-amber-950 dark:text-amber-100 cursor-pointer hover:bg-amber-200/80'
                                    : 'border-stone-900 dark:border-stone-200 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50 cursor-pointer shadow-[0_1.5px_0_0_rgba(28,25,23,0.18)]'
                                : isActiveSlot
                                  ? 'border-stone-500 border-dashed bg-white dark:bg-stone-900 text-stone-400 cursor-default'
                                  : 'border-stone-300 dark:border-stone-700 border-dashed bg-white/70 dark:bg-stone-900/60 text-stone-300 dark:text-stone-600 cursor-default'
                            }`}
                          >
                            {chipWord || '_____'}
                          </button>
                        );
                      })}
                      <span>”</span>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      {currentExercise.wordBank.map((chip) => {
                        const isUsed = filledBlanks.includes(chip.id);
                        const chipLabel = activeFillTr?.wordBank[chip.id] || chip.word;
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            disabled={isUsed || stepSolved}
                            onClick={() => handleTapWordChip(chip.id, currentExercise)}
                            className={`px-4 py-2.5 rounded-2xl border text-[15px] font-semibold transition-all ${
                              isUsed
                                ? 'border-stone-200/70 dark:border-stone-800 bg-stone-100 dark:bg-stone-800/50 text-transparent select-none shadow-none cursor-default'
                                : stepSolved
                                  ? 'border-stone-200/70 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-stone-400 shadow-none cursor-default'
                                  : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-100 hover:border-stone-400 dark:hover:border-stone-500 shadow-[0_2px_0_0_rgba(214,211,209,0.9)] dark:shadow-[0_2px_0_0_rgba(41,37,36,0.9)] active:translate-y-[2px] active:shadow-none cursor-pointer'
                            }`}
                          >
                            {chipLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Exercise 4 — Build the Calm Reply (Every Word-Tile translated in its own chip) */}
              {currentExercise.type === 'build_reply' && (() => {
                const allPlaced =
                  arrangedTileIds.length === currentExercise.correctTiles.length;

                return (
                  <div className="space-y-5">
                    <div
                      className={`min-h-[84px] rounded-2xl border p-4 transition-colors flex flex-col justify-between gap-3 ${
                        stepSolved
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/45 dark:bg-emerald-950/25'
                          : allPlaced
                            ? 'border-amber-300 dark:border-amber-800 bg-amber-50/45 dark:bg-amber-950/20'
                            : 'border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-stone-950'
                      }`}
                    >
                      {arrangedTileIds.length === 0 ? (
                        <p className="text-sm text-stone-400 dark:text-stone-500 my-auto">
                          {displayPracticePrompt}
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {arrangedTileIds.map((tileId) => {
                            const tile = currentExercise.shuffledTiles.find(
                              (t) => t.id === tileId
                            );
                            if (!tile) return null;
                            const tileLabel = activeBuildTr?.tiles[tile.id] || tile.text;
                            return (
                              <button
                                key={tile.id}
                                type="button"
                                disabled={stepSolved}
                                onClick={() => handleRemoveArrangedTile(tile.id)}
                                className={`px-3.5 py-2 rounded-xl border text-[15px] font-semibold transition-all ${
                                  stepSolved
                                    ? 'border-emerald-500 bg-emerald-100/90 dark:bg-emerald-900/60 text-emerald-950 dark:text-emerald-100 cursor-default'
                                    : allPlaced
                                      ? 'border-amber-400 bg-amber-100/90 dark:bg-amber-900/50 text-amber-950 dark:text-amber-100 cursor-pointer hover:bg-amber-200/70'
                                      : 'border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-[0_2px_0_0_rgba(214,211,209,0.85)] active:translate-y-[1px] active:shadow-none cursor-pointer'
                                }`}
                              >
                                {tileLabel}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {arrangedTileIds.length > 0 && !stepSolved && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setArrangedTileIds([]);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Clear</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      {currentExercise.shuffledTiles.map((tile) => {
                        const isPlaced = arrangedTileIds.includes(tile.id);
                        const tileLabel = activeBuildTr?.tiles[tile.id] || tile.text;
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            disabled={isPlaced || stepSolved}
                            onClick={() => handleTapBankTile(tile.id, currentExercise)}
                            className={`px-3.5 py-2.5 rounded-2xl border text-[15px] font-semibold transition-all ${
                              isPlaced
                                ? 'border-stone-200/70 dark:border-stone-800 bg-stone-100 dark:bg-stone-800/50 text-transparent select-none shadow-none cursor-default'
                                : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-100 hover:border-stone-400 dark:hover:border-stone-500 shadow-[0_2px_0_0_rgba(214,211,209,0.9)] dark:shadow-[0_2px_0_0_rgba(41,37,36,0.9)] active:translate-y-[2px] active:shadow-none cursor-pointer'
                            }`}
                          >
                            {tileLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Instant Green / Amber Dopamine Feedback Banner (translated in-place) */}
              {feedbackBanner && (
                <div
                  className={`rounded-2xl border px-4 py-3.5 space-y-1 text-sm leading-relaxed animate-subtle-fade ${
                    feedbackBanner.isCorrect
                      ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100'
                      : 'border-amber-200 dark:border-amber-900/70 bg-amber-50/80 dark:bg-amber-950/35 text-amber-950 dark:text-amber-100'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {feedbackBanner.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    )}
                    <span>{feedbackBanner.title}</span>
                  </div>
                  <p className="text-stone-700 dark:text-stone-300 pl-6">
                    {feedbackBanner.detail}
                  </p>
                </div>
              )}

              {/* Single Primary Bottom Action Button */}
              <div className="pt-1">
                <button
                  type="button"
                  disabled={!stepSolved || isCompleting}
                  onClick={handleNextOrFinish}
                  className={`w-full py-3.5 px-6 rounded-2xl font-display font-semibold text-base transition-all flex items-center justify-center gap-2 ${
                    stepSolved
                      ? stepIndex === TOTAL_EXERCISES - 1
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-[0_3px_0_0_rgba(4,120,87,0.9)] active:translate-y-[2px] active:shadow-none cursor-pointer'
                        : 'bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-stone-900 shadow-[0_3px_0_0_rgba(12,10,9,0.45)] active:translate-y-[2px] active:shadow-none cursor-pointer'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-400 dark:text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {isCompleting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving +{XP_PER_LESSON} XP…</span>
                    </>
                  ) : !stepSolved ? (
                    <span>Tap to answer</span>
                  ) : stepIndex === TOTAL_EXERCISES - 1 ? (
                    <>
                      <span>Claim +{XP_PER_LESSON} XP</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ============================================================
              CELEBRATORY LESSON COMPLETE CARD
             ============================================================ */}
          {phase === 'complete' && (
            <div className="text-center space-y-7 py-4 animate-subtle-fade">
              <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wide text-emerald-700 dark:text-emerald-400">
                  Level {levelNumber} Complete · +{XP_PER_LESSON} XP
                </p>
                <h2 className="text-2xl sm:text-[30px] font-display font-bold tracking-tight text-stone-900 dark:text-stone-50">
                  {learnCard.framework.name} practiced.
                </h2>
                <p className="text-base text-stone-600 dark:text-stone-400 max-w-sm mx-auto leading-relaxed">
                  You cleared all {TOTAL_EXERCISES} exercises ({firstTryCount}/{TOTAL_EXERCISES} on the first tap).
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {onPracticeWithAI && (
                  <button
                    type="button"
                    onClick={handleOpenAIPractice}
                    className="w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-semibold text-base shadow-[0_3px_0_0_rgba(4,120,87,0.9)] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span>Practice more on this lesson with our AI</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (levelNumber < 75) {
                      onAdvanceToNextLevel(levelNumber + 1);
                    } else {
                      onBackToMap();
                    }
                  }}
                  className="w-full py-3.5 px-6 rounded-2xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-display font-semibold text-base hover:bg-stone-800 dark:hover:bg-white shadow-[0_3px_0_0_rgba(12,10,9,0.4)] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>
                    {levelNumber < 75
                      ? `Continue to Level ${levelNumber + 1}`
                      : 'Back to Journey Map'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Subtle inline link inside the lesson for extra AI roleplay practice */}
      {phase !== 'complete' && onPracticeWithAI && (
        <div className="max-w-xl w-full mx-auto mt-5 text-center">
          <button
            type="button"
            onClick={handleOpenAIPractice}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 transition-colors cursor-pointer py-1 px-2 rounded-lg"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="underline underline-offset-4 decoration-stone-300 dark:decoration-stone-600">
              Practice more on this lesson with our AI
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
