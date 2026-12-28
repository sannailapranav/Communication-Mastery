import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { UserSettings, PracticeInputMode, DailyTargetGoal, SpeechRate, EvaluationStrictness, ThemeMode, DisplayDensity, AvatarBadge } from '../types/settings';
import { voiceService } from '../services/voiceService';
import { sound } from '../services/soundEngine';
import { useAuth } from './AuthContext';

interface UserSettingsContextType {
  settings: UserSettings;
  updateSetting: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
  updateSettings: (partial: Partial<UserSettings>) => void;
  triggerConfetti: () => void;
  resetSettingsToDefault: () => void;
}

const DEFAULT_SETTINGS: UserSettings = {
  practiceInputMode: 'VOICE',
  dailyTargetGoal: '10_MIN',
  defaultTranslatorLanguage: 'Telugu (Tenglish)',
  speechRate: 1.0,
  evaluationStrictness: 'INTERMEDIATE',
  avatarBadge: 'slate',
  themeMode: 'LIGHT',
  soundEffectsEnabled: true,
  musicEnabled: true,
  confettiEnabled: true,
  displayDensity: 'COMPACT'
};

const STORAGE_KEY = 'cm_user_settings';

const UserSettingsContext = createContext<UserSettingsContextType | undefined>(undefined);

export const UserSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, updateProfile } = useAuth();

  // Load from localStorage or defaults
  const [settings, setSettings] = useState<UserSettings>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          return { ...DEFAULT_SETTINGS, ...parsed };
        }
      } catch (e) {
        console.warn('Failed to parse stored user settings:', e);
      }
    }
    return DEFAULT_SETTINGS;
  });

  // Track last synced backend values so local changes aren't overwritten while saving
  const lastSyncedLangRef = React.useRef<string | undefined>(undefined);
  const lastSyncedAvatarRef = React.useRef<string | undefined>(undefined);

  // Keep settings aligned with auth user's preferred language & avatar when backend profile loads/changes
  useEffect(() => {
    if (
      user?.preferredAILanguage &&
      user.preferredAILanguage !== lastSyncedLangRef.current
    ) {
      lastSyncedLangRef.current = user.preferredAILanguage;
      setSettings(prev => {
        if (prev.defaultTranslatorLanguage === user.preferredAILanguage) return prev;
        return {
          ...prev,
          defaultTranslatorLanguage: user.preferredAILanguage || prev.defaultTranslatorLanguage
        };
      });
    }
    if (
      user?.avatarUrl &&
      user.avatarUrl !== lastSyncedAvatarRef.current &&
      ['slate', 'amber', 'emerald', 'indigo', 'rose', 'violet'].includes(user.avatarUrl)
    ) {
      lastSyncedAvatarRef.current = user.avatarUrl;
      setSettings(prev => ({
        ...prev,
        avatarBadge: (user.avatarUrl as AvatarBadge) || prev.avatarBadge
      }));
    }
  }, [user?.preferredAILanguage, user?.avatarUrl]);

  // Persist settings changes to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch (e) {
        console.warn('Failed to persist user settings:', e);
      }
    }
  }, [settings]);

  // Sync speech rate
  useEffect(() => {
    voiceService.setSpeechRate(settings.speechRate);
  }, [settings.speechRate]);

  // Sync sound effects & haptics preference
  useEffect(() => {
    sound.setSfxEnabled(settings.soundEffectsEnabled);
    sound.setMusicEnabled(settings.musicEnabled);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.haptics = settings.soundEffectsEnabled ? 'on' : 'off';
    }
  }, [settings.soundEffectsEnabled, settings.musicEnabled]);

  // Sync Theme Mode (LIGHT / DARK / SYSTEM with live OS updates)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const applyDarkClass = (isDark: boolean) => {
      const root = document.documentElement;
      root.classList.toggle('dark', isDark);
      root.style.colorScheme = isDark ? 'dark' : 'light';
    };

    if (settings.themeMode === 'DARK') {
      applyDarkClass(true);
      return;
    }

    if (settings.themeMode === 'LIGHT') {
      applyDarkClass(false);
      return;
    }

    // SYSTEM: follow OS/browser prefers-color-scheme and react live to changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    applyDarkClass(mediaQuery.matches);

    const listener = (e: MediaQueryListEvent) => {
      applyDarkClass(e.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }

    // Safari / legacy browser fallback
    mediaQuery.addListener(listener);
    return () => mediaQuery.removeListener(listener);
  }, [settings.themeMode]);

  const updateSetting = useCallback(<K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    setSettings(prev => {
      const updated = { ...prev, [key]: value };

      // Also sync relevant settings with user profile if applicable
      if (key === 'defaultTranslatorLanguage' && typeof value === 'string') {
        lastSyncedLangRef.current = value;
        if (user && !user.isGuest) {
          const nativeLanguages = new Set(['Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Gujarati', 'Bengali']);
          const isNative =
            nativeLanguages.has(value) ||
            value.includes('Native') ||
            value.includes('తెలుగు') ||
            value.includes('हिन्दी') ||
            value.includes('தமிழ்') ||
            value.includes('ಕನ್ನಡ') ||
            value.includes('मराठी') ||
            value.includes('বাংলা') ||
            value.includes('ગુજરાતી') ||
            value.includes('മലയാളം');
          updateProfile({
            preferredAILanguage: value,
            scriptPreference: isNative ? 'native' : 'romanized'
          }).catch(err => console.warn('Failed to sync preferred language to profile:', err));
        }
      }

      if (key === 'avatarBadge' && typeof value === 'string') {
        lastSyncedAvatarRef.current = value;
        if (user && !user.isGuest) {
          updateProfile({
            avatarUrl: value
          }).catch(err => console.warn('Failed to sync avatar badge to profile:', err));
        }
      }

      return updated;
    });
  }, [user, updateProfile]);

  const updateSettings = useCallback((partial: Partial<UserSettings>) => {
    setSettings(prev => ({ ...prev, ...partial }));
  }, []);

  const triggerConfetti = useCallback(() => {
    if (!settings.confettiEnabled || typeof window === 'undefined') return;
    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {
      console.warn('Failed to launch confetti:', e);
    }
  }, [settings.confettiEnabled]);

  const resetSettingsToDefault = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return (
    <UserSettingsContext.Provider
      value={{
        settings,
        updateSetting,
        updateSettings,
        triggerConfetti,
        resetSettingsToDefault
      }}
    >
      {children}
    </UserSettingsContext.Provider>
  );
};

export const useUserSettings = () => {
  const ctx = useContext(UserSettingsContext);
  if (!ctx) {
    throw new Error('useUserSettings must be used within a UserSettingsProvider');
  }
  return ctx;
};
