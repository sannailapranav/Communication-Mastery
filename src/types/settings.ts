export type PracticeInputMode = 'VOICE' | 'TEXT';
export type DailyTargetGoal = '5_MIN' | '10_MIN' | '15_MIN' | '1_LEVEL';
export type SpeechRate = 0.75 | 1.0 | 1.25 | 1.5;
export type EvaluationStrictness = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type ThemeMode = 'LIGHT' | 'DARK' | 'SYSTEM';
export type DisplayDensity = 'COMPACT' | 'DETAILED';
export type AvatarBadge = 'slate' | 'amber' | 'emerald' | 'indigo' | 'rose' | 'violet';

export interface UserSettings {
  practiceInputMode: PracticeInputMode;
  dailyTargetGoal: DailyTargetGoal;
  defaultTranslatorLanguage: string;
  speechRate: SpeechRate;
  evaluationStrictness: EvaluationStrictness;
  avatarBadge: AvatarBadge;
  themeMode: ThemeMode;
  soundEffectsEnabled: boolean;
  musicEnabled: boolean;
  confettiEnabled: boolean;
  displayDensity: DisplayDensity;
}

export const TRANSLATOR_LANGUAGES = [
  { id: 'Telugu (Tenglish)', label: 'Telugu (Tenglish - Romanized)', nativeLabel: 'తెలుగు (Tenglish)', script: 'romanized' },
  { id: 'Telugu (తెలుగు)', label: 'Telugu (తెలుగు - Native Script)', nativeLabel: 'తెలుగు లిపి', script: 'native' },
  { id: 'Hindi (Hinglish)', label: 'Hindi (Hinglish - Romanized)', nativeLabel: 'हिन्दी (Hinglish)', script: 'romanized' },
  { id: 'Hindi (हिन्दी)', label: 'Hindi (हिन्दी - Devanagari)', nativeLabel: 'हिन्दी लिपि', script: 'native' },
  { id: 'Tamil', label: 'Tamil (தமிழ்)', nativeLabel: 'தமிழ்', script: 'native' },
  { id: 'Kannada', label: 'Kannada (ಕನ್ನಡ)', nativeLabel: 'ಕನ್ನಡ', script: 'native' },
  { id: 'Marathi', label: 'Marathi (मराठी)', nativeLabel: 'मराठी', script: 'native' },
  { id: 'Gujarati', label: 'Gujarati (ગુજરાતી)', nativeLabel: 'ગુજરાતી', script: 'native' },
  { id: 'Bengali', label: 'Bengali (বাংলা)', nativeLabel: 'বাংলা', script: 'native' },
  { id: 'Malayalam', label: 'Malayalam (മലയാളം)', nativeLabel: 'മലയാളം', script: 'native' },
  { id: 'Spanish', label: 'Spanish (Español)', nativeLabel: 'Español', script: 'romanized' },
  { id: 'English', label: 'English Only (No Translation)', nativeLabel: 'English', script: 'romanized' },
] as const;

export const AVATAR_BADGES: { id: AvatarBadge; label: string; bg: string; border: string; text: string }[] = [
  { id: 'slate', label: 'Executive Slate', bg: 'bg-stone-900', border: 'border-stone-700', text: 'text-stone-100' },
  { id: 'indigo', label: 'Royal Indigo', bg: 'bg-indigo-600', border: 'border-indigo-400', text: 'text-white' },
  { id: 'emerald', label: 'Vibrant Emerald', bg: 'bg-emerald-600', border: 'border-emerald-400', text: 'text-white' },
  { id: 'amber', label: 'Warm Amber', bg: 'bg-amber-600', border: 'border-amber-400', text: 'text-white' },
  { id: 'rose', label: 'Bold Rose', bg: 'bg-rose-600', border: 'border-rose-400', text: 'text-white' },
  { id: 'violet', label: 'Deep Violet', bg: 'bg-violet-600', border: 'border-violet-400', text: 'text-white' },
];
