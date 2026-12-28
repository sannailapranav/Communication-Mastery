import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { useAuth } from '../../context/AuthContext';
import { useUserSettings } from '../../context/UserSettingsContext';
import { sound } from '../../services/soundEngine';

const CACHE_STORAGE_KEY = 'infirien_transformation_i18n_cache_v2';
const MAX_CACHE_ENTRIES = 1600;

interface TranslationBatchResponse {
  translations: string[];
  language: string;
  languageLabel: string;
}

// Fast deterministic FNV-1a 32-bit hash for stable (language + originalTextHash) keys
export function hashOriginalText(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export function normalizeLanguageKey(
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): string {
  const lower = targetLanguage.trim().toLowerCase();
  if (lower === 'english' || lower.startsWith('english only')) return 'english';
  if (lower.includes('tenglish') || (lower.includes('telugu') && !lower.includes('తెలుగు') && scriptPreference === 'romanized')) {
    return 'tenglish';
  }
  if (lower.includes('telugu') || lower.includes('తెలుగు')) return 'telugu_native';
  if (lower.includes('hinglish') || (lower.includes('hindi') && !lower.includes('हिन्दी') && scriptPreference === 'romanized')) {
    return 'hinglish';
  }
  if (lower.includes('hindi') || lower.includes('हिन्दी')) return 'hindi_native';
  if (lower.includes('tamil') || lower.includes('தமிழ்')) return 'tamil';
  if (lower.includes('kannada') || lower.includes('ಕನ್ನಡ')) return 'kannada';
  if (lower.includes('malayalam') || lower.includes('മലയാളം')) return 'malayalam';
  return lower.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'tenglish';
}

function buildCacheKey(languageKey: string, originalText: string): string {
  return `${languageKey}:${hashOriginalText(originalText.trim())}`;
}

// Module-level synchronous memory cache hydrated once from localStorage
const memoryTranslationCache = new Map<string, string>();
let cacheHydrated = false;

function hydrateCache(): void {
  if (cacheHydrated || typeof window === 'undefined') return;
  cacheHydrated = true;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.trim()) {
        memoryTranslationCache.set(k, v);
      }
    }
  } catch {
    // Ignore corrupt localStorage entries
  }
}

function persistCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Array.from(memoryTranslationCache.entries());
    const trimmed =
      entries.length > MAX_CACHE_ENTRIES
        ? entries.slice(entries.length - MAX_CACHE_ENTRIES)
        : entries;
    const obj: Record<string, string> = {};
    for (const [k, v] of trimmed) {
      obj[k] = v;
    }
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function getCachedTranslation(languageKey: string, originalText: string): string | undefined {
  hydrateCache();
  return memoryTranslationCache.get(buildCacheKey(languageKey, originalText));
}

function setCachedTranslation(languageKey: string, originalText: string, translated: string): void {
  hydrateCache();
  memoryTranslationCache.set(buildCacheKey(languageKey, originalText), translated);
}

async function fetchBatchTranslations(
  texts: string[],
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): Promise<string[]> {
  if (texts.length === 0) return [];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };

  if (typeof window !== 'undefined') {
    try {
      const token = window.localStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  const response = await fetch('/api/translate', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      texts,
      targetLanguage,
      scriptPreference
    })
  });

  if (!response.ok) {
    let message = "Translation isn't available right now. Please try again.";
    try {
      const errData = (await response.json()) as { error?: string };
      if (errData?.error) message = errData.error;
    } catch {
      // Keep default error message
    }
    throw new Error(message);
  }

  const data = (await response.json()) as TranslationBatchResponse;
  if (!Array.isArray(data?.translations) || data.translations.length !== texts.length) {
    throw new Error('Unexpected translation response.');
  }
  return data.translations;
}

export interface TransformationTranslationContextValue {
  isTranslated: boolean;
  isTranslating: boolean;
  translateError: string | null;
  targetLanguage: string;
  scriptPreference: 'romanized' | 'native';
  languageKey: string;
  isEnglishSelected: boolean;
  toggleTranslate: (prefetchStrings?: string[]) => Promise<void>;
  ensureTranslated: (strings: string[]) => Promise<void>;
  t: (text: string) => string;
  tf: (template: string, vars: Record<string, string | number>) => string;
}

const TransformationTranslationContext =
  createContext<TransformationTranslationContextValue | null>(null);

export const TransformationTranslationProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const { user } = useAuth();
  const { settings } = useUserSettings();

  const [isTranslated, setIsTranslated] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [, setCacheVersion] = useState<number>(0);

  const isEnglishSelected = settings.defaultTranslatorLanguage === 'English';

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
    const romanizedMarkers = ['Tenglish', 'Hinglish', 'Romanized', 'English'];
    if (romanizedMarkers.some((m) => targetLanguage.includes(m))) {
      return 'romanized';
    }
    const nativeExact = new Set([
      'Tamil',
      'Kannada',
      'Malayalam',
      'Marathi',
      'Gujarati',
      'Bengali'
    ]);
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
    if (
      nativeExact.has(targetLanguage) ||
      nativeMarkers.some((m) => targetLanguage.includes(m))
    ) {
      return 'native';
    }
    return user?.scriptPreference === 'native' ? 'native' : 'romanized';
  }, [targetLanguage, user?.scriptPreference]);

  const languageKey = useMemo(
    () => normalizeLanguageKey(targetLanguage, scriptPreference),
    [targetLanguage, scriptPreference]
  );

  // Refs for race-safe micro-batching of dynamically rendered strings (popups, sticky notes, modals)
  const activeLangKeyRef = useRef<string>(languageKey);
  const activeTargetLangRef = useRef<string>(targetLanguage);
  const activeScriptPrefRef = useRef<'romanized' | 'native'>(scriptPreference);
  const isTranslatedRef = useRef<boolean>(isTranslated);
  const pendingQueueRef = useRef<Set<string>>(new Set());
  const inFlightKeysRef = useRef<Set<string>>(new Set());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRequestsRef = useRef<number>(0);

  activeLangKeyRef.current = languageKey;
  activeTargetLangRef.current = targetLanguage;
  activeScriptPrefRef.current = scriptPreference;
  isTranslatedRef.current = isTranslated;

  // Clear stale queue/errors when language changes; if English is chosen, disable translation mode
  useEffect(() => {
    pendingQueueRef.current.clear();
    inFlightKeysRef.current.clear();
    setTranslateError(null);
    if (isEnglishSelected && isTranslated) {
      setIsTranslated(false);
    }
  }, [languageKey, isEnglishSelected]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
      }
    };
  }, []);

  const translateMissingList = useCallback(
    async (rawStrings: string[]): Promise<void> => {
      const langKey = activeLangKeyRef.current;
      const targetLang = activeTargetLangRef.current;
      const scriptPref = activeScriptPrefRef.current;

      if (langKey === 'english') return;

      hydrateCache();
      const missing: string[] = [];
      const seen = new Set<string>();

      for (const item of rawStrings) {
        const trimmed = item.trim();
        if (!trimmed || seen.has(trimmed)) continue;
        seen.add(trimmed);
        const key = buildCacheKey(langKey, trimmed);
        if (!memoryTranslationCache.has(key) && !inFlightKeysRef.current.has(key)) {
          missing.push(trimmed);
          inFlightKeysRef.current.add(key);
        }
      }

      if (missing.length === 0) return;

      activeRequestsRef.current += 1;
      setIsTranslating(true);
      setTranslateError(null);

      try {
        // Chunk into <= 55 strings per HTTP call for snappy responses
        const BATCH_LIMIT = 55;
        for (let i = 0; i < missing.length; i += BATCH_LIMIT) {
          const slice = missing.slice(i, i + BATCH_LIMIT);
          const translated = await fetchBatchTranslations(slice, targetLang, scriptPref);
          slice.forEach((orig, idx) => {
            const tr = translated[idx];
            if (tr && tr.trim()) {
              setCachedTranslation(langKey, orig, tr.trim());
            }
          });
        }
        persistCache();
        setCacheVersion((v) => v + 1);
      } catch (err: any) {
        setTranslateError(
          err?.message || 'Could not translate right now. Tap Translate to try again.'
        );
        throw err;
      } finally {
        for (const item of missing) {
          inFlightKeysRef.current.delete(buildCacheKey(langKey, item));
        }
        activeRequestsRef.current = Math.max(0, activeRequestsRef.current - 1);
        if (activeRequestsRef.current === 0) {
          setIsTranslating(false);
        }
      }
    },
    []
  );

  const scheduleQueueFlush = useCallback(() => {
    if (flushTimerRef.current) return;
    flushTimerRef.current = setTimeout(() => {
      flushTimerRef.current = null;
      if (!isTranslatedRef.current) {
        pendingQueueRef.current.clear();
        return;
      }
      const batch = Array.from(pendingQueueRef.current);
      pendingQueueRef.current.clear();
      if (batch.length > 0) {
        translateMissingList(batch).catch(() => {
          // Error is surfaced through translateError state
        });
      }
    }, 35);
  }, [translateMissingList]);

  const ensureTranslated = useCallback(
    async (strings: string[]): Promise<void> => {
      if (isEnglishSelected) return;
      await translateMissingList(strings);
    },
    [isEnglishSelected, translateMissingList]
  );

  const toggleTranslate = useCallback(
    async (prefetchStrings: string[] = []): Promise<void> => {
      sound.playClick();

      if (isTranslated) {
        setIsTranslated(false);
        setTranslateError(null);
        return;
      }

      if (isEnglishSelected) {
        setTranslateError(
          'Preferred translation language is set to English. Choose another language in Profile Settings to translate.'
        );
        return;
      }

      setTranslateError(null);
      try {
        if (prefetchStrings.length > 0) {
          await translateMissingList(prefetchStrings);
        }
        setIsTranslated(true);
      } catch {
        // Error already stored in translateError
      }
    },
    [isTranslated, isEnglishSelected, translateMissingList]
  );

  const t = useCallback(
    (text: string): string => {
      if (!isTranslated || isEnglishSelected) return text;
      const trimmed = text.trim();
      if (!trimmed) return text;

      const cached = getCachedTranslation(languageKey, trimmed);
      if (cached) return cached;

      const cacheKey = buildCacheKey(languageKey, trimmed);
      if (!inFlightKeysRef.current.has(cacheKey) && !pendingQueueRef.current.has(trimmed)) {
        pendingQueueRef.current.add(trimmed);
        scheduleQueueFlush();
      }
      return text;
    },
    [isTranslated, isEnglishSelected, languageKey, scheduleQueueFlush]
  );

  const tf = useCallback(
    (template: string, vars: Record<string, string | number>): string => {
      const base = t(template);
      return base.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) =>
        key in vars ? String(vars[key]) : match
      );
    },
    [t]
  );

  const value = useMemo<TransformationTranslationContextValue>(
    () => ({
      isTranslated,
      isTranslating,
      translateError,
      targetLanguage,
      scriptPreference,
      languageKey,
      isEnglishSelected,
      toggleTranslate,
      ensureTranslated,
      t,
      tf
    }),
    [
      isTranslated,
      isTranslating,
      translateError,
      targetLanguage,
      scriptPreference,
      languageKey,
      isEnglishSelected,
      toggleTranslate,
      ensureTranslated,
      t,
      tf
    ]
  );

  return (
    <TransformationTranslationContext.Provider value={value}>
      {children}
    </TransformationTranslationContext.Provider>
  );
};

export function useTransformationTranslation(): TransformationTranslationContextValue {
  const ctx = useContext(TransformationTranslationContext);
  if (!ctx) {
    throw new Error(
      'useTransformationTranslation must be used within TransformationTranslationProvider'
    );
  }
  return ctx;
}
