import { api } from '../../services/api';
import { CoreFramework } from './lessonCardBuilder';
import {
  LessonExercise,
  FillBlankExercise,
  BuildReplyExercise
} from './lessonGameBuilder';

export interface TranslatedLearnCard {
  kind: 'learn';
  languageLabel: string;
  name: string;
  ideaLines: [string, string];
  steps: [string, string, string];
  exampleSituation: string;
  exampleReactive: string;
  exampleCalm: string;
}

export interface TranslatedChoiceExercise {
  kind: 'choice';
  languageLabel: string;
  situation: string;
  prompt: string;
  reactiveQuote?: string;
  options: Record<string, { text: string; feedback: string }>;
  correctTitle: string;
  wrongTitle: string;
}

export type TranslatedBlankToken =
  | { type: 'text'; value: string }
  | { type: 'blank'; blankIndex: number };

export interface TranslatedFillBlankExercise {
  kind: 'fill_blank';
  languageLabel: string;
  situation: string;
  prompt: string;
  /** Parsed tokens preserving exact blank positions and answer indices */
  sentenceTokens: TranslatedBlankToken[];
  /** Map from chip.id -> translated word */
  wordBank: Record<string, string>;
  successFeedback: string;
  retryFeedback: string;
  correctTitle: string;
  wrongTitle: string;
}

export interface TranslatedBuildReplyExercise {
  kind: 'build_reply';
  languageLabel: string;
  situation: string;
  prompt: string;
  /** Map from tile.id -> translated phrase */
  tiles: Record<string, string>;
  successFeedback: string;
  retryFeedback: string;
  correctTitle: string;
  wrongTitle: string;
}

export type TranslatedCardData =
  | TranslatedLearnCard
  | TranslatedChoiceExercise
  | TranslatedFillBlankExercise
  | TranslatedBuildReplyExercise;

// Bumped cache version to clear any previously cached inaccurate translations
const STORAGE_KEY = 'sakshi_lesson_card_translations_v3';
const LEGACY_STORAGE_KEYS = [
  'sakshi_lesson_card_translations_v1',
  'sakshi_lesson_card_translations_v2'
];
const CACHE_KEY_VERSION = 'v3';
const MAX_CACHE_ENTRIES = 160;
const REQUEST_TIMEOUT_MS = 15000;

const memoryCache = new Map<string, TranslatedCardData>();
let hasHydratedStorage = false;

function hydrateFromStorage() {
  if (hasHydratedStorage || typeof window === 'undefined') return;
  hasHydratedStorage = true;
  try {
    // Purge old cached translations so they re-fetch cleanly
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(legacyKey);
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, TranslatedCardData>;
    if (parsed && typeof parsed === 'object') {
      for (const [key, val] of Object.entries(parsed)) {
        if (
          key.startsWith(`${CACHE_KEY_VERSION}:`) &&
          val &&
          typeof val === 'object' &&
          'kind' in val
        ) {
          memoryCache.set(key, val);
        }
      }
    }
  } catch {
    // Ignore restricted/corrupted storage
  }
}

function persistToStorage() {
  if (typeof window === 'undefined') return;
  try {
    while (memoryCache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = memoryCache.keys().next().value;
      if (oldestKey) memoryCache.delete(oldestKey);
      else break;
    }
    const serialized: Record<string, TranslatedCardData> = {};
    memoryCache.forEach((val, key) => {
      serialized[key] = val;
    });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildCardTranslationCacheKey(
  levelNumber: number,
  cardId: string,
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): string {
  return `${CACHE_KEY_VERSION}:${levelNumber}:${cardId}:${targetLanguage.trim().toLowerCase()}:${scriptPreference}`;
}

export function getCachedCardTranslation(cacheKey: string): TranslatedCardData | null {
  hydrateFromStorage();
  return memoryCache.get(cacheKey) || null;
}

function setCachedCardTranslation(cacheKey: string, data: TranslatedCardData) {
  hydrateFromStorage();
  memoryCache.set(cacheKey, data);
  persistToStorage();
}

function cleanLineValue(raw: string, original: string): string {
  let cleaned = raw.trim();
  // Remove any accidental repeated line index prefix like "[1]" or "1."
  cleaned = cleaned.replace(/^(?:\[\d+\]|\d+[.):])\s*/, '').trim();
  // Strip wrapping quotes only if the original did not have them
  const origQuoted =
    (original.startsWith('"') && original.endsWith('"')) ||
    (original.startsWith('“') && original.endsWith('”'));
  if (
    !origQuoted &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith('“') && cleaned.endsWith('”')))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned || original;
}

/**
 * Parses numbered lines `[1] ...`, `[2] ...` back into an indexed map.
 */
function parseNumberedBatch(rawText: string, expectedCount: number): Map<number, string> {
  const result = new Map<number, string>();
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let lastIndex: number | null = null;

  for (const line of lines) {
    // Skip echoed instruction headers
    if (/^(?:STRICT RULES|Translate EVERY numbered|Keep exact)/i.test(line)) continue;

    const match = line.match(/^(?:\[(\d+)\]|(\d+)[.):])\s*(.*)$/);
    if (match) {
      const idx = parseInt(match[1] || match[2], 10);
      if (idx >= 1 && idx <= expectedCount) {
        result.set(idx, (match[3] || '').trim());
        lastIndex = idx;
        continue;
      }
    }

    // Continuation line if a long item wrapped across a newline
    if (lastIndex !== null && result.has(lastIndex)) {
      result.set(lastIndex, `${result.get(lastIndex)} ${line}`.trim());
    }
  }

  return result;
}

/**
 * Parses a translated blanked sentence into alternating text and indexed blank tokens.
 * Supports numbered markers (`[[1]]`, `{{1}}`, `___1___`, `[BLANK 1]`) as well as
 * plain underscore blanks (`_____` / `___`) when count matches `expectedBlanks`.
 */
function parseBlankSentenceTokens(
  translatedSentence: string,
  expectedBlanks: number
): TranslatedBlankToken[] | null {
  // Pass 1: Look for explicit numbered blank markers (preserves exact answer index even if grammar reorders clauses)
  const numberedRegex =
    /(?:\[\[\s*(\d+)\s*\]\]|\{\{\s*(\d+)\s*\}\}|_{2,}\s*(\d+)\s*_{2,}|\[BLANK\s*(\d+)\]|\[(\d+)\])/gi;
  const numberedTokens: TranslatedBlankToken[] = [];
  const seenBlanks = new Set<number>();
  let lastPos = 0;
  let match: RegExpExecArray | null;

  while ((match = numberedRegex.exec(translatedSentence)) !== null) {
    if (match.index > lastPos) {
      numberedTokens.push({
        type: 'text',
        value: translatedSentence.slice(lastPos, match.index)
      });
    }
    const rawNum = match[1] || match[2] || match[3] || match[4] || match[5];
    const blankIdx = parseInt(rawNum, 10) - 1;
    if (blankIdx >= 0 && blankIdx < expectedBlanks && !seenBlanks.has(blankIdx)) {
      seenBlanks.add(blankIdx);
      numberedTokens.push({ type: 'blank', blankIndex: blankIdx });
    }
    lastPos = match.index + match[0].length;
  }

  if (seenBlanks.size === expectedBlanks) {
    if (lastPos < translatedSentence.length) {
      numberedTokens.push({ type: 'text', value: translatedSentence.slice(lastPos) });
    }
    return numberedTokens;
  }

  // Pass 2: Look for plain underscore blanks (`_____`, `___`, or `__`) matching exact blank count
  const plainBlankRegex = /_{2,}/g;
  const plainTokens: TranslatedBlankToken[] = [];
  let plainBlankCount = 0;
  lastPos = 0;

  while ((match = plainBlankRegex.exec(translatedSentence)) !== null) {
    if (match.index > lastPos) {
      plainTokens.push({
        type: 'text',
        value: translatedSentence.slice(lastPos, match.index)
      });
    }
    if (plainBlankCount < expectedBlanks) {
      plainTokens.push({ type: 'blank', blankIndex: plainBlankCount });
      plainBlankCount += 1;
    }
    lastPos = match.index + match[0].length;
  }

  if (plainBlankCount === expectedBlanks) {
    if (lastPos < translatedSentence.length) {
      plainTokens.push({ type: 'text', value: translatedSentence.slice(lastPos) });
    }
    return plainTokens;
  }

  return null;
}

function buildFallbackBlankTokens(exercise: FillBlankExercise): TranslatedBlankToken[] {
  const tokens: TranslatedBlankToken[] = [];
  exercise.segments.forEach((seg, idx) => {
    if (seg) tokens.push({ type: 'text', value: seg });
    if (idx < exercise.answers.length) {
      tokens.push({ type: 'blank', blankIndex: idx });
    }
  });
  return tokens;
}

const STRICT_QUALITY_DIRECTIVES = [
  'Translate EVERY numbered item below into natural, everyday target-language phrasing.',
  'STRICT RULES:',
  '1) Preserve exact subject & pronoun meaning: third-person singular "they/their/them" referring to a sibling, friend, or person MUST translate as third-person ("thanu/vaallu" in Tenglish, "వారు/తను" in Telugu, "woh/unhe" in Hinglish, "वे/वह" in Hindi) — NEVER second-person ("nuvvu/you/tum").',
  '2) Use clean, complete, typo-free everyday spelling with zero dropped letters or broken words (e.g., write "kashtapadi", never "kashta pdi").',
  '3) Keep the exact [1], [2], [3]... tag at the start of every line on its own line. Never merge or omit any line.'
].join(' ');

async function requestBatchTranslation(
  items: string[],
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native',
  extraRule?: string
): Promise<{ translatedItems: string[]; languageLabel: string }> {
  const numberedLines = items.map((text, idx) => `[${idx + 1}] ${text}`).join('\n');
  const instruction = [STRICT_QUALITY_DIRECTIVES, extraRule || '']
    .filter(Boolean)
    .join(' ');

  const batchPayload = `${instruction}\n${numberedLines}`;

  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const apiPromise = api.translateQuestion({
        text: batchPayload,
        targetLanguage,
        scriptPreference
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Translation timed out')), REQUEST_TIMEOUT_MS)
      );

      const res = await Promise.race([apiPromise, timeoutPromise]);
      if (!res?.translated) {
        throw new Error('Empty translation response');
      }

      const parsed = parseNumberedBatch(res.translated, items.length);

      if (parsed.size < Math.ceil(items.length * 0.6)) {
        throw new Error('Incomplete structured translation');
      }

      const translatedItems = items.map((orig, idx) => {
        const raw = parsed.get(idx + 1);
        return raw ? cleanLineValue(raw, orig) : orig;
      });

      return {
        translatedItems,
        languageLabel: res.languageLabel || targetLanguage
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 450));
      }
    }
  }

  throw lastError || new Error('Translation unavailable right now.');
}

/**
 * Dedicated fallback pass if the batch response accidentally dropped blank markers in item [3].
 * Ensures Fill-the-Blank sentence templates are NEVER left untranslated in English.
 */
async function translateBlankSentenceFallback(
  exercise: FillBlankExercise,
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): Promise<TranslatedBlankToken[] | null> {
  try {
    const templateWithBlanks = exercise.segments
      .map((seg, idx) => (idx < exercise.answers.length ? `${seg}[[${idx + 1}]]` : seg))
      .join('');
    const markerList = exercise.answers.map((_, idx) => `[[${idx + 1}]]`).join(' and ');

    const { translatedItems } = await requestBatchTranslation(
      [templateWithBlanks],
      targetLanguage,
      scriptPreference,
      `Keep ${markerList} verbatim inside the translated sentence as blank slots. Do not fill them in.`
    );

    const parsed = parseBlankSentenceTokens(translatedItems[0], exercise.answers.length);
    if (parsed) return parsed;

    // Secondary segment-by-segment fallback if markers were still stripped
    const nonEmptySegments = exercise.segments.filter((s) => s.trim().length > 0);
    if (nonEmptySegments.length > 0) {
      const segRes = await requestBatchTranslation(
        nonEmptySegments,
        targetLanguage,
        scriptPreference,
        'Translate each short sentence fragment naturally.'
      );
      let segCursor = 0;
      const tokens: TranslatedBlankToken[] = [];
      exercise.segments.forEach((seg, idx) => {
        if (seg.trim().length > 0) {
          tokens.push({ type: 'text', value: `${segRes.translatedItems[segCursor++]} ` });
        }
        if (idx < exercise.answers.length) {
          tokens.push({ type: 'blank', blankIndex: idx });
        }
      });
      return tokens;
    }
  } catch {
    // Fall through to English fallback only if network fails completely
  }
  return null;
}

/**
 * Translates Card 0 (Learn the Technique) in one structured call and caches permanently.
 */
export async function translateLearnCard(
  cacheKey: string,
  framework: CoreFramework,
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): Promise<TranslatedLearnCard> {
  const cached = getCachedCardTranslation(cacheKey);
  if (cached && cached.kind === 'learn') return cached;

  const items = [
    framework.name,
    framework.ideaLines[0],
    framework.ideaLines[1],
    framework.steps[0],
    framework.steps[1],
    framework.steps[2],
    framework.example.situation,
    framework.example.reactive,
    framework.example.calm
  ];

  const { translatedItems, languageLabel } = await requestBatchTranslation(
    items,
    targetLanguage,
    scriptPreference
  );

  const data: TranslatedLearnCard = {
    kind: 'learn',
    languageLabel,
    name: translatedItems[0],
    ideaLines: [translatedItems[1], translatedItems[2]],
    steps: [translatedItems[3], translatedItems[4], translatedItems[5]],
    exampleSituation: translatedItems[6],
    exampleReactive: translatedItems[7],
    exampleCalm: translatedItems[8]
  };

  setCachedCardTranslation(cacheKey, data);
  return data;
}

/**
 * Translates any Practice Exercise card (1/6 through 6/6) completely —
 * situation, prompt, blanked sentence template, all option cards, all word/phrase chips, and feedback —
 * in one structured call and caches permanently.
 */
export async function translatePracticeExercise(
  cacheKey: string,
  exercise: LessonExercise,
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): Promise<TranslatedCardData> {
  const cached = getCachedCardTranslation(cacheKey);
  if (cached && cached.kind !== 'learn') return cached;

  // 1. Choice exercises: Quick Spot (Ex 1), Fix Reactive (Ex 3), Final Boss (Ex 6)
  if (
    exercise.type === 'quick_spot' ||
    exercise.type === 'fix_reactive' ||
    exercise.type === 'final_boss'
  ) {
    const items: string[] = [exercise.situation, exercise.prompt];
    const hasReactiveQuote = exercise.type === 'fix_reactive';
    if (hasReactiveQuote) {
      items.push(exercise.reactiveQuote);
    }

    for (const opt of exercise.options) {
      items.push(opt.text);
      items.push(opt.feedback);
    }

    const correctTitleOrig =
      exercise.type === 'final_boss' ? 'Final Challenge cleared' : 'Nice! Calm & clear';
    const wrongTitleOrig = 'Almost — try the calmer option';
    items.push(correctTitleOrig, wrongTitleOrig);

    const { translatedItems, languageLabel } = await requestBatchTranslation(
      items,
      targetLanguage,
      scriptPreference
    );

    let cursor = 0;
    const situation = translatedItems[cursor++];
    const prompt = translatedItems[cursor++];
    const reactiveQuote = hasReactiveQuote ? translatedItems[cursor++] : undefined;

    const optionsMap: Record<string, { text: string; feedback: string }> = {};
    for (const opt of exercise.options) {
      const text = translatedItems[cursor++];
      const feedback = translatedItems[cursor++];
      optionsMap[opt.id] = { text, feedback };
    }

    const correctTitle = translatedItems[cursor++] || correctTitleOrig;
    const wrongTitle = translatedItems[cursor++] || wrongTitleOrig;

    const data: TranslatedChoiceExercise = {
      kind: 'choice',
      languageLabel,
      situation,
      prompt,
      reactiveQuote,
      options: optionsMap,
      correctTitle,
      wrongTitle
    };

    setCachedCardTranslation(cacheKey, data);
    return data;
  }

  // 2. Fill-in-the-blank exercises: Fill the Blank (Ex 2) & Word Bridge (Ex 5)
  if (exercise.type === 'fill_blank' || exercise.type === 'word_bridge') {
    let sentenceWithPlaceholders = '';
    exercise.segments.forEach((seg, idx) => {
      sentenceWithPlaceholders += seg;
      if (idx < exercise.answers.length) {
        sentenceWithPlaceholders += `[[${idx + 1}]]`;
      }
    });

    const correctTitleOrig = 'Spot on!';
    const wrongTitleOrig = 'Almost — tap a filled word to swap it';
    const chipStartIndex = 4;
    const chipEndIndex = chipStartIndex + exercise.wordBank.length - 1;
    const markerList = exercise.answers.map((_, idx) => `[[${idx + 1}]]`).join(' and ');

    const items: string[] = [
      exercise.situation,
      exercise.prompt,
      sentenceWithPlaceholders,
      ...exercise.wordBank.map((chip) => chip.word),
      exercise.successFeedback,
      exercise.retryFeedback,
      correctTitleOrig,
      wrongTitleOrig
    ];

    const { translatedItems, languageLabel } = await requestBatchTranslation(
      items,
      targetLanguage,
      scriptPreference,
      `4) In item [3], translate the full fill-in-the-blank sentence naturally while keeping the exact ${markerList} blank marker(s) verbatim in place (do NOT replace or remove them). 5) Translate ALL ${exercise.wordBank.length} word-bank chips in items [${chipStartIndex}]-[${chipEndIndex}] into natural target-language words/phrases that fit grammatically into ${markerList} of item [3] — output ONLY the translated word/phrase on each line (no English original, no parentheses), and never leave chips untranslated in English.`
    );

    let cursor = 0;
    const situation = translatedItems[cursor++];
    const prompt = translatedItems[cursor++];
    const translatedSentence = translatedItems[cursor++];

    const wordBankMap: Record<string, string> = {};
    for (const chip of exercise.wordBank) {
      wordBankMap[chip.id] = translatedItems[cursor++];
    }

    const successFeedback = translatedItems[cursor++];
    const retryFeedback = translatedItems[cursor++];
    const correctTitle = translatedItems[cursor++] || correctTitleOrig;
    const wrongTitle = translatedItems[cursor++] || wrongTitleOrig;

    let sentenceTokens = parseBlankSentenceTokens(
      translatedSentence,
      exercise.answers.length
    );

    // If markers were somehow stripped, run one targeted fallback so the blanked sentence is still translated
    if (!sentenceTokens) {
      sentenceTokens =
        (await translateBlankSentenceFallback(exercise, targetLanguage, scriptPreference)) ||
        buildFallbackBlankTokens(exercise);
    }

    // If every word-bank chip came back identical to English for a non-English target language, translate them directly
    const isNonEnglishTarget = !targetLanguage.trim().toLowerCase().startsWith('english');
    const allChipsUntranslated =
      isNonEnglishTarget &&
      exercise.wordBank.length > 0 &&
      exercise.wordBank.every(
        (chip) =>
          (wordBankMap[chip.id] || '').trim().toLowerCase() === chip.word.trim().toLowerCase()
      );

    if (allChipsUntranslated) {
      try {
        const chipRes = await requestBatchTranslation(
          exercise.wordBank.map((chip) => chip.word),
          targetLanguage,
          scriptPreference,
          `Translate each single word/short phrase into a natural ${targetLanguage} word that fits a calm everyday sentence. Output ONLY the translated word/phrase on each line.`
        );
        exercise.wordBank.forEach((chip, idx) => {
          if (chipRes.translatedItems[idx]) {
            wordBankMap[chip.id] = chipRes.translatedItems[idx];
          }
        });
      } catch {
        // Keep existing map if fallback fails
      }
    }

    const data: TranslatedFillBlankExercise = {
      kind: 'fill_blank',
      languageLabel,
      situation,
      prompt,
      sentenceTokens,
      wordBank: wordBankMap,
      successFeedback,
      retryFeedback,
      correctTitle,
      wrongTitle
    };

    setCachedCardTranslation(cacheKey, data);
    return data;
  }

  // 3. Build-the-reply exercise: Word-Tile Arrange (Ex 4)
  const buildEx = exercise as BuildReplyExercise;
  const correctTitleOrig = 'Smooth reply!';
  const wrongTitleOrig = 'Almost — tap a tile to reorder';

  const items: string[] = [
    buildEx.situation,
    buildEx.prompt,
    ...buildEx.shuffledTiles.map((t) => t.text),
    buildEx.successFeedback,
    buildEx.retryFeedback,
    correctTitleOrig,
    wrongTitleOrig
  ];

  const { translatedItems, languageLabel } = await requestBatchTranslation(
    items,
    targetLanguage,
    scriptPreference,
    '4) Keep each short phrase tile concise and natural in the target language so the tiles form one smooth sentence when tapped in order.'
  );

  let cursor = 0;
  const situation = translatedItems[cursor++];
  const prompt = translatedItems[cursor++];

  const tilesMap: Record<string, string> = {};
  for (const tile of buildEx.shuffledTiles) {
    tilesMap[tile.id] = translatedItems[cursor++];
  }

  const successFeedback = translatedItems[cursor++];
  const retryFeedback = translatedItems[cursor++];
  const correctTitle = translatedItems[cursor++] || correctTitleOrig;
  const wrongTitle = translatedItems[cursor++] || wrongTitleOrig;

  const data: TranslatedBuildReplyExercise = {
    kind: 'build_reply',
    languageLabel,
    situation,
    prompt,
    tiles: tilesMap,
    successFeedback,
    retryFeedback,
    correctTitle,
    wrongTitle
  };

  setCachedCardTranslation(cacheKey, data);
  return data;
}
