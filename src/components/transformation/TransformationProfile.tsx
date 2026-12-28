import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Download,
  Eye,
  HelpCircle,
  Languages,
  Mail,
  MessageSquare,
  Settings,
  Shield,
  Upload,
  X
} from 'lucide-react';
import { useUserSettings } from '../../context/UserSettingsContext';
import { sound } from '../../services/soundEngine';
import {
  DEFAULT_DESTINATION_TIME,
  Sector1BoardData,
  Sector1Note,
  getTodayIso,
  groupNotesByDomain,
  hasSeenSector1Guide,
  loadSavedReminderEmail,
  loadSector1Board,
  markSector1GuideSeen,
  saveReminderEmail,
  saveSector1Board
} from './sector1Storage';
import { useTransformationTranslation } from './transformationI18n';

export interface TransformationBackupPayload {
  schema: 'infirien-transformation-backup-v1';
  exportedAt: string;
  sector1: Sector1BoardData;
  sector2: unknown[];
  warlog: unknown[];
  preferences: {
    defaultDestinationTime: string;
    reminderEmail: string;
  };
}

interface TransformationProfileProps {
  userId?: string;
  userDisplayName?: string;
  userEmail?: string;
  seekerCount: number;
  sector1Summary: Sector1BoardData;
  onSector1DataRestored: (data: Sector1BoardData) => void;
  onRevisitManifesto: () => void;
  onSetupWithSakshi?: () => void;
  ctaHeading?: string;
  ctaBody?: string;
  ctaButton?: string;
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const PREFERRED_TRANSLATION_OPTIONS: { value: string; label: string }[] = [
  { value: 'Telugu (తెలుగు)', label: 'Telugu' },
  { value: 'Telugu (Tenglish)', label: 'Tenglish' },
  { value: 'Hindi (हिन्दी)', label: 'Hindi' },
  { value: 'Hindi (Hinglish)', label: 'Hinglish' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Kannada', label: 'Kannada' },
  { value: 'Malayalam', label: 'Malayalam' },
  { value: 'English', label: 'English' }
];

function getScope(userId?: string): string {
  return userId ? userId : 'guest';
}

function getSector1GuideSeenKey(userId?: string): string {
  return `infirien_transformation_sector1_guide_seen_v1_${getScope(userId)}`;
}

function getSector2StorageKey(userId?: string): string {
  return `infirien_transformation_sector2_v1_${getScope(userId)}`;
}

function getSector2GuideSeenKey(userId?: string): string {
  return `infirien_transformation_sector2_guide_seen_v1_${getScope(userId)}`;
}

function getWarlogStorageKey(userId?: string): string {
  return `infirien_transformation_warlog_v1_${getScope(userId)}`;
}

function getWarlogGuideSeenKey(userId?: string): string {
  return `infirien_transformation_warlog_guide_seen_v1_${getScope(userId)}`;
}

export function getDefaultDestinationTimeKey(userId?: string): string {
  return `infirien_transformation_default_time_v1_${getScope(userId)}`;
}

export function loadDefaultDestinationTime(userId?: string): string {
  if (typeof window === 'undefined') return DEFAULT_DESTINATION_TIME;
  try {
    const raw = (window.localStorage.getItem(getDefaultDestinationTimeKey(userId)) || '').trim();
    return /^\d{2}:\d{2}$/.test(raw) ? raw : DEFAULT_DESTINATION_TIME;
  } catch {
    return DEFAULT_DESTINATION_TIME;
  }
}

function saveDefaultDestinationTime(timeHHMM: string, userId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const safe = /^\d{2}:\d{2}$/.test(timeHHMM) ? timeHHMM : DEFAULT_DESTINATION_TIME;
    window.localStorage.setItem(getDefaultDestinationTimeKey(userId), safe);
  } catch {
    // Ignore storage errors
  }
}

function readLocalArray(key: string): unknown[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object') {
      if (Array.isArray((parsed as { notes?: unknown[] }).notes)) {
        return (parsed as { notes: unknown[] }).notes;
      }
      if (Array.isArray((parsed as { entries?: unknown[] }).entries)) {
        return (parsed as { entries: unknown[] }).entries;
      }
    }
    return [];
  } catch {
    return [];
  }
}

function countUniqueWarlogDays(entries: unknown[]): number {
  if (!entries.length) return 0;
  const daySet = new Set<string>();
  entries.forEach((item, index) => {
    if (item && typeof item === 'object') {
      const record = item as Record<string, unknown>;
      const rawDate = record.date || record.day || record.loggedDate;
      if (typeof rawDate === 'string' && rawDate.trim()) {
        daySet.add(rawDate.trim().slice(0, 10));
        return;
      }
      if (typeof record.createdAt === 'number' && Number.isFinite(record.createdAt)) {
        const d = new Date(record.createdAt);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        daySet.add(iso);
        return;
      }
    }
    daySet.add(`entry_${index}`);
  });
  return daySet.size;
}

function normalizeTranslationValue(raw?: string): string {
  if (!raw) return 'Telugu (Tenglish)';
  if (raw === 'Telugu') return 'Telugu (తెలుగు)';
  if (raw === 'Tenglish') return 'Telugu (Tenglish)';
  if (raw === 'Hindi') return 'Hindi (हिन्दी)';
  if (raw === 'Hinglish') return 'Hindi (Hinglish)';
  return raw;
}

function formatSeekerCountLabel(count: number): string {
  return count === 1 ? '1 seeker committed' : `${count.toLocaleString()} seekers committed`;
}

function isValidSector1Note(item: unknown): item is Sector1Note {
  if (!item || typeof item !== 'object') return false;
  const n = item as Partial<Sector1Note>;
  return (
    typeof n.id === 'string' &&
    typeof n.domainNumber === 'number' &&
    Number.isFinite(n.domainNumber) &&
    typeof n.task === 'string' &&
    typeof n.startDate === 'string' &&
    typeof n.destinationDate === 'string' &&
    (n.status === 'IN_PROGRESS' || n.status === 'I_WON' || n.status === 'FAILED')
  );
}

function sanitizeImportedSector1(raw: unknown): Sector1BoardData | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<Sector1BoardData>;
  if (!Array.isArray(candidate.notes)) return null;
  const validNotes = candidate.notes.filter(isValidSector1Note).map((n) => ({
    ...n,
    attemptNumber:
      typeof n.attemptNumber === 'number' && Number.isFinite(n.attemptNumber) && n.attemptNumber >= 1
        ? n.attemptNumber
        : 1,
    createdAt:
      typeof n.createdAt === 'number' && Number.isFinite(n.createdAt) ? n.createdAt : Date.now()
  }));
  const maxDomain = validNotes.reduce((max, n) => Math.max(max, n.domainNumber), 0);
  const nextDomainNumber =
    typeof candidate.nextDomainNumber === 'number' && candidate.nextDomainNumber > maxDomain
      ? candidate.nextDomainNumber
      : maxDomain + 1;
  return {
    nextDomainNumber: Math.max(1, nextDomainNumber),
    notes: validNotes
  };
}

interface PendingImportSummary {
  fileName: string;
  sector1: Sector1BoardData;
  sector2: unknown[];
  warlog: unknown[];
  preferences?: {
    defaultDestinationTime?: string;
    reminderEmail?: string;
  };
}

export const TransformationProfile: React.FC<TransformationProfileProps> = ({
  userId,
  userDisplayName,
  userEmail,
  seekerCount,
  sector1Summary,
  onSector1DataRestored,
  onRevisitManifesto,
  onSetupWithSakshi,
  ctaButton = 'Set Up My Sector 1 & WARLOG With Sākshi'
}) => {
  const { settings, updateSetting } = useUserSettings();
  const { isTranslated, ensureTranslated, t, tf } = useTransformationTranslation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Corner Settings Drawer visibility
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Local Sector 2 & WARLOG snapshots (read strictly from device localStorage)
  const [sector2Notes, setSector2Notes] = useState<unknown[]>(() =>
    readLocalArray(getSector2StorageKey(userId))
  );
  const [warlogEntries, setWarlogEntries] = useState<unknown[]>(() =>
    readLocalArray(getWarlogStorageKey(userId))
  );

  // Default Sector 1 Destination Time & Confirmation Email
  const [defaultTime, setDefaultTime] = useState<string>(() => loadDefaultDestinationTime(userId));
  const [defaultEmail, setDefaultEmail] = useState<string>(
    () => loadSavedReminderEmail(userId) || (userEmail || '').trim()
  );
  const [defaultsFeedback, setDefaultsFeedback] = useState<string | null>(null);
  const [defaultsError, setDefaultsError] = useState<string | null>(null);

  // Guided Onboarding Popups toggle (ON = popups appear on next visit to Sector 1, Sector 2, WARLOG)
  const [guidesEnabled, setGuidesEnabled] = useState<boolean>(() => !hasSeenSector1Guide(userId));
  const [guideFeedback, setGuideFeedback] = useState<string | null>(null);

  // Private Backup Export & Import states
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<PendingImportSummary | null>(null);

  // Reload local snapshots if userId changes
  useEffect(() => {
    setSector2Notes(readLocalArray(getSector2StorageKey(userId)));
    setWarlogEntries(readLocalArray(getWarlogStorageKey(userId)));
    setDefaultTime(loadDefaultDestinationTime(userId));
    setDefaultEmail(loadSavedReminderEmail(userId) || (userEmail || '').trim());
    setGuidesEnabled(!hasSeenSector1Guide(userId));
  }, [userId, userEmail]);

  // Close drawer on Escape & lock background scroll while open
  useEffect(() => {
    if (!isSettingsOpen || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSettingsOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSettingsOpen]);

  // Pre-warm Profile Mirror & Settings drawer strings when Translate is ON
  useEffect(() => {
    if (!isTranslated) return;
    const strings = [
      'Transformation Mirror',
      'Private Seeker',
      '1 seeker committed globally',
      '{count} seekers committed globally',
      'Active Domains',
      '1 Sector 1 domain total',
      '{count} Sector 1 domains total',
      'Victories',
      'I WON',
      'Honest Failures Examined',
      'FAILED',
      'Sector 2 Notes',
      'Wisdom Book entries',
      'WARLOG Days Recorded',
      'Truth Mirror days',
      '100% stored locally on this device. Zero cloud tracking.',
      ...(isSettingsOpen
        ? [
            'Transformation Settings',
            'Preferred Translation Language',
            'Synced with the top-right Translate button across Transformation tabs.',
            'Default Sector 1 Destination Time & Email',
            'Saved locally to prefill your check-in time and accountability email.',
            'Check-in Time',
            'Confirmation Email',
            'Save Defaults',
            'Guided Onboarding Popups',
            'Re-enable "Do you know how to build and use…" prompts for Sector 1, Sector 2, and WARLOG.',
            'ON',
            'OFF',
            'Private Backup & Restore',
            'Export or restore all local Sector 1, Sector 2, and WARLOG entries as a single .json file.',
            'Export Backup (.json)',
            'Import Backup (.json)',
            'Revisit Entry Manifesto',
            ctaButton
          ]
        : [])
    ];
    ensureTranslated(strings).catch(() => {});
  }, [isTranslated, isSettingsOpen, ctaButton, ensureTranslated]);

  // Real Private Transformation Mirror stats
  const mirrorStats = useMemo(() => {
    const threads = groupNotesByDomain(sector1Summary.notes);
    const activeDomains = threads.filter((t) => t.latestNote.status === 'IN_PROGRESS').length;
    const totalDomains = threads.length;
    const victories = sector1Summary.notes.filter((n) => n.status === 'I_WON').length;
    const failuresExamined = sector1Summary.notes.filter((n) => n.status === 'FAILED').length;
    const sector2Count = sector2Notes.length;
    const warlogDays = countUniqueWarlogDays(warlogEntries);

    return {
      activeDomains,
      totalDomains,
      victories,
      failuresExamined,
      sector2Count,
      warlogDays
    };
  }, [sector1Summary, sector2Notes, warlogEntries]);

  const normalizedTranslationLang = normalizeTranslationValue(settings.defaultTranslatorLanguage);
  const hasCustomTranslationLang = !PREFERRED_TRANSLATION_OPTIONS.some(
    (opt) => opt.value === normalizedTranslationLang
  );

  const handleOpenSettings = () => {
    sound.playClick();
    setGuidesEnabled(!hasSeenSector1Guide(userId));
    setIsSettingsOpen(true);
  };

  const handleCloseSettings = () => {
    sound.playClick();
    setIsSettingsOpen(false);
  };

  const handleLanguageChange = (nextLang: string) => {
    sound.playClick();
    updateSetting('defaultTranslatorLanguage', nextLang);
  };

  const handleSaveDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    setDefaultsError(null);
    setDefaultsFeedback(null);

    const trimmedEmail = defaultEmail.trim();
    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      setDefaultsError(
        'Enter a valid email address, or leave blank to disable default email prefill.'
      );
      return;
    }

    const safeTime = /^\d{2}:\d{2}$/.test(defaultTime) ? defaultTime : DEFAULT_DESTINATION_TIME;
    sound.playClick();
    saveDefaultDestinationTime(safeTime, userId);
    saveReminderEmail(trimmedEmail, userId);
    setDefaultTime(safeTime);
    setDefaultEmail(trimmedEmail);
    setDefaultsFeedback('Saved on this device.');
    setTimeout(() => setDefaultsFeedback(null), 2600);
  };

  const handleToggleGuidedPopups = () => {
    sound.playClick();
    const nextEnabled = !guidesEnabled;
    if (typeof window !== 'undefined') {
      try {
        if (nextEnabled) {
          window.localStorage.removeItem(getSector1GuideSeenKey(userId));
          window.localStorage.removeItem(getSector2GuideSeenKey(userId));
          window.localStorage.removeItem(getWarlogGuideSeenKey(userId));
        } else {
          markSector1GuideSeen(userId);
          window.localStorage.setItem(getSector2GuideSeenKey(userId), 'true');
          window.localStorage.setItem(getWarlogGuideSeenKey(userId), 'true');
        }
      } catch {
        // Ignore storage errors
      }
    }
    setGuidesEnabled(nextEnabled);
    setGuideFeedback(
      nextEnabled
        ? 'Guided popups re-enabled for Sector 1, Sector 2, and WARLOG.'
        : 'Guided popups muted until opened manually.'
    );
    setTimeout(() => setGuideFeedback(null), 3200);
  };

  const handleExportBackup = () => {
    sound.playClick();
    setBackupError(null);
    setBackupMessage(null);

    try {
      const latestSector1 = loadSector1Board(userId);
      const latestSector2 = readLocalArray(getSector2StorageKey(userId));
      const latestWarlog = readLocalArray(getWarlogStorageKey(userId));

      const payload: TransformationBackupPayload = {
        schema: 'infirien-transformation-backup-v1',
        exportedAt: new Date().toISOString(),
        sector1: latestSector1,
        sector2: latestSector2,
        warlog: latestWarlog,
        preferences: {
          defaultDestinationTime: loadDefaultDestinationTime(userId),
          reminderEmail: loadSavedReminderEmail(userId) || (userEmail || '').trim()
        }
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `transformation-backup-${getTodayIso()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      setBackupMessage(
        `Exported backup (${latestSector1.notes.length} Sector 1 notes, ${latestSector2.length} Sector 2 notes, ${latestWarlog.length} WARLOG entries).`
      );
    } catch {
      setBackupError('Could not generate backup file on this browser.');
    }
  };

  const handleTriggerImport = () => {
    sound.playClick();
    setBackupError(null);
    setBackupMessage(null);
    fileInputRef.current?.click();
  };

  const handleImportFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBackupError(null);
    setBackupMessage(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;

      if (!parsed || typeof parsed !== 'object') {
        setBackupError('Invalid backup file: expected a JSON object.');
        return;
      }

      const hasBackupShape =
        parsed.schema === 'infirien-transformation-backup-v1' ||
        'sector1' in parsed ||
        'sector2' in parsed ||
        'warlog' in parsed;

      let sector1Data: Sector1BoardData | null = null;
      let nextSector2: unknown[] = [];
      let nextWarlog: unknown[] = [];
      let nextPreferences: { defaultDestinationTime?: string; reminderEmail?: string } | undefined;

      if (hasBackupShape) {
        sector1Data = parsed.sector1
          ? sanitizeImportedSector1(parsed.sector1)
          : { nextDomainNumber: 1, notes: [] };
        nextSector2 = Array.isArray(parsed.sector2) ? parsed.sector2 : [];
        nextWarlog = Array.isArray(parsed.warlog) ? parsed.warlog : [];
        if (parsed.preferences && typeof parsed.preferences === 'object') {
          const prefs = parsed.preferences as Record<string, unknown>;
          nextPreferences = {
            defaultDestinationTime:
              typeof prefs.defaultDestinationTime === 'string'
                ? prefs.defaultDestinationTime
                : undefined,
            reminderEmail:
              typeof prefs.reminderEmail === 'string' ? prefs.reminderEmail : undefined
          };
        }
      } else {
        sector1Data = sanitizeImportedSector1(parsed);
      }

      if (!sector1Data) {
        setBackupError('This JSON file is not a recognized Transformation backup.');
        return;
      }

      setPendingImport({
        fileName: file.name,
        sector1: sector1Data,
        sector2: nextSector2,
        warlog: nextWarlog,
        preferences: nextPreferences
      });
    } catch {
      setBackupError('Could not read file. Choose a valid .json Transformation backup.');
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingImport) return;
    sound.playClick();

    try {
      saveSector1Board(pendingImport.sector1, userId);
      onSector1DataRestored(pendingImport.sector1);

      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          getSector2StorageKey(userId),
          JSON.stringify(pendingImport.sector2)
        );
        window.localStorage.setItem(
          getWarlogStorageKey(userId),
          JSON.stringify(pendingImport.warlog)
        );
      }

      setSector2Notes(pendingImport.sector2);
      setWarlogEntries(pendingImport.warlog);

      if (pendingImport.preferences?.defaultDestinationTime) {
        const safeTime = /^\d{2}:\d{2}$/.test(pendingImport.preferences.defaultDestinationTime)
          ? pendingImport.preferences.defaultDestinationTime
          : DEFAULT_DESTINATION_TIME;
        saveDefaultDestinationTime(safeTime, userId);
        setDefaultTime(safeTime);
      }
      if (typeof pendingImport.preferences?.reminderEmail === 'string') {
        saveReminderEmail(pendingImport.preferences.reminderEmail, userId);
        setDefaultEmail(pendingImport.preferences.reminderEmail.trim());
      }

      setBackupMessage(
        `Restored ${pendingImport.sector1.notes.length} Sector 1 notes, ${pendingImport.sector2.length} Sector 2 notes, and ${pendingImport.warlog.length} WARLOG entries from ${pendingImport.fileName}.`
      );
      setPendingImport(null);
    } catch {
      setBackupError('Could not save restored backup to local storage.');
    }
  };

  return (
    <div className="space-y-6 animate-subtle-fade bg-[#000000] text-[#FFFFFF]">
      {/* ================= CLEAN MAIN PROFILE SCREEN: PURE TRANSFORMATION MIRROR ================= */}
      <section className="space-y-5" aria-labelledby="transformation-mirror-heading">
        {/* Header Card with Top-Right Corner Settings Gear Button */}
        <div className="relative bg-[#0D0D0D] rounded-2xl border border-white/15 p-6 sm:p-7">
          {/* Corner Settings Gear Icon Button */}
          <button
            type="button"
            id="transformation-profile-settings-btn"
            onClick={handleOpenSettings}
            aria-label="Open Transformation Settings"
            aria-expanded={isSettingsOpen}
            aria-controls="transformation-settings-drawer"
            title="Settings"
            className="absolute top-4 right-4 sm:top-5 sm:right-5 w-11 h-11 rounded-xl border border-white/15 bg-[#141414] hover:border-white/40 hover:bg-white/[0.1] text-[#FFFFFF] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-4 pr-14">
            {/* Miniature Monochrome Still White Circle (Bindu) */}
            <div
              aria-hidden="true"
              className="w-13 h-13 rounded-xl bg-[#141414] border border-white/15 flex items-center justify-center shrink-0"
            >
              <svg
                viewBox="0 0 40 40"
                className="w-7 h-7"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  cx="20"
                  cy="20"
                  r="15.5"
                  stroke="#FFFFFF"
                  strokeOpacity="0.2"
                  strokeWidth="0.85"
                />
                <circle
                  cx="20"
                  cy="20"
                  r="10.5"
                  stroke="#FFFFFF"
                  strokeOpacity="0.9"
                  strokeWidth="1.2"
                />
                <circle cx="20" cy="20" r="2.1" fill="#FFFFFF" />
              </svg>
            </div>

            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#A3A3A3]">
                {t('Transformation Mirror')}
              </p>
              <h2
                id="transformation-mirror-heading"
                className="text-xl sm:text-2xl font-display font-extrabold text-[#FFFFFF] truncate"
              >
                {userDisplayName || t('Private Seeker')}
              </h2>
              <p className="text-xs font-mono text-[#A3A3A3] tabular-nums">
                {seekerCount === 1
                  ? t('1 seeker committed globally')
                  : tf('{count} seekers committed globally', {
                      count: seekerCount.toLocaleString()
                    })}
              </p>
            </div>
          </div>
        </div>

        {/* Pure Monochrome Stat Cards (Read Only From Device localStorage) */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3.5">
          {/* 1. Active Domains */}
          <div className="sm:col-span-2 rounded-2xl border border-white/15 bg-[#0D0D0D] p-5 sm:p-6 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3]">
              {t('Active Domains')}
            </p>
            <p className="text-3xl font-mono font-bold tabular-nums text-[#FFFFFF]">
              {mirrorStats.activeDomains}
            </p>
            <p className="text-xs font-mono text-[#737373] tabular-nums">
              {mirrorStats.totalDomains === 1
                ? t('1 Sector 1 domain total')
                : tf('{count} Sector 1 domains total', { count: mirrorStats.totalDomains })}
            </p>
          </div>

          {/* 2. Victories (I WON) */}
          <div className="sm:col-span-2 rounded-2xl border border-white/15 bg-[#0D0D0D] p-5 sm:p-6 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3]">
              {t('Victories')}
            </p>
            <p className="text-3xl font-mono font-bold tabular-nums text-[#FFFFFF]">
              {mirrorStats.victories}
            </p>
            <p className="text-xs font-mono text-[#737373]">{t('I WON')}</p>
          </div>

          {/* 3. Honest Failures Examined (FAILED) */}
          <div className="col-span-2 sm:col-span-2 rounded-2xl border border-white/15 bg-[#0D0D0D] p-5 sm:p-6 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3]">
              {t('Honest Failures Examined')}
            </p>
            <p className="text-3xl font-mono font-bold tabular-nums text-[#FFFFFF]">
              {mirrorStats.failuresExamined}
            </p>
            <p className="text-xs font-mono text-[#737373]">{t('FAILED')}</p>
          </div>

          {/* 4. Sector 2 Notes */}
          <div className="sm:col-span-3 rounded-2xl border border-white/15 bg-[#0D0D0D] p-5 sm:p-6 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3]">
              {t('Sector 2 Notes')}
            </p>
            <p className="text-3xl font-mono font-bold tabular-nums text-[#FFFFFF]">
              {mirrorStats.sector2Count}
            </p>
            <p className="text-xs font-mono text-[#737373]">{t('Wisdom Book entries')}</p>
          </div>

          {/* 5. WARLOG Days Recorded */}
          <div className="sm:col-span-3 rounded-2xl border border-white/15 bg-[#0D0D0D] p-5 sm:p-6 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3]">
              {t('WARLOG Days Recorded')}
            </p>
            <p className="text-3xl font-mono font-bold tabular-nums text-[#FFFFFF]">
              {mirrorStats.warlogDays}
            </p>
            <p className="text-xs font-mono text-[#737373]">{t('Truth Mirror days')}</p>
          </div>
        </div>

        {/* Quiet Privacy Line */}
        <p className="pt-1 text-center text-xs text-[#A3A3A3] flex items-center justify-center gap-2">
          <Shield className="w-3.5 h-3.5 text-[#FFFFFF]/70 shrink-0" />
          <span>{t('100% stored locally on this device. Zero cloud tracking.')}</span>
        </p>
      </section>

      {/* ================= CORNER SETTINGS DRAWER (STRICT BLACK & WHITE MONOCHROME) ================= */}
      {isSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-xs animate-subtle-fade"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transformation-settings-drawer-title"
          id="transformation-settings-drawer"
          onClick={handleCloseSettings}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md h-full bg-[#000000] text-[#FFFFFF] border-l border-white/15 flex flex-col overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="shrink-0 h-16 px-5 sm:px-6 border-b border-white/15 flex items-center justify-between gap-3 bg-[#000000]">
              <div className="flex items-center gap-2.5 min-w-0">
                <Settings className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                <h3
                  id="transformation-settings-drawer-title"
                  className="text-base font-display font-bold tracking-tight text-[#FFFFFF]"
                >
                  {t('Transformation Settings')}
                </h3>
              </div>

              <button
                type="button"
                onClick={handleCloseSettings}
                aria-label="Close Settings"
                className="w-10 h-10 rounded-xl border border-white/15 bg-[#0D0D0D] hover:border-white/40 hover:bg-white/[0.1] text-[#FFFFFF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Settings Body */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/15">
              {/* 1. Preferred Translation Language */}
              <div className="p-5 sm:p-6 space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0D0D0D] border border-white/15 flex items-center justify-center text-[#FFFFFF] shrink-0 mt-0.5">
                    <Languages className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <label
                      htmlFor="transformation-translation-language"
                      className="block text-sm font-display font-bold text-[#FFFFFF]"
                    >
                      {t('Preferred Translation Language')}
                    </label>
                    <p className="text-xs text-[#A3A3A3] leading-relaxed">
                      {t('Synced with the top-right Translate button across Transformation tabs.')}
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <select
                    id="transformation-translation-language"
                    value={normalizedTranslationLang}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="w-full min-h-[44px] appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border border-white/20 bg-[#0D0D0D] text-sm font-semibold text-[#FFFFFF] focus:outline-none focus:border-[#FFFFFF] cursor-pointer [color-scheme:dark]"
                  >
                    {PREFERRED_TRANSLATION_OPTIONS.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-[#000000] text-[#FFFFFF]"
                      >
                        {opt.label}
                      </option>
                    ))}
                    {hasCustomTranslationLang && (
                      <option
                        value={normalizedTranslationLang}
                        className="bg-[#000000] text-[#FFFFFF]"
                      >
                        {normalizedTranslationLang}
                      </option>
                    )}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#A3A3A3] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {/* 2. Default Sector 1 Destination Time & Email */}
              <form onSubmit={handleSaveDefaults} className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0D0D0D] border border-white/15 flex items-center justify-center text-[#FFFFFF] shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <h4 className="text-sm font-display font-bold text-[#FFFFFF]">
                      {t('Default Sector 1 Destination Time & Email')}
                    </h4>
                    <p className="text-xs text-[#A3A3A3] leading-relaxed">
                      {t('Saved locally to prefill your check-in time and accountability email.')}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="transformation-default-time"
                      className="block text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3]"
                    >
                      {t('Check-in Time')}
                    </label>
                    <input
                      id="transformation-default-time"
                      type="time"
                      value={defaultTime}
                      onChange={(e) => setDefaultTime(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/20 bg-[#0D0D0D] text-sm font-mono text-[#FFFFFF] focus:outline-none focus:border-[#FFFFFF] [color-scheme:dark]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="transformation-default-email"
                      className="block text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3]"
                    >
                      {t('Confirmation Email')}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#737373] pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="transformation-default-email"
                        type="email"
                        value={defaultEmail}
                        onChange={(e) => setDefaultEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-white/20 bg-[#0D0D0D] text-sm text-[#FFFFFF] placeholder:text-[#737373] focus:outline-none focus:border-[#FFFFFF]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <div className="min-h-[20px]">
                    {defaultsError && (
                      <p className="text-xs text-[#FFFFFF] font-medium">{t(defaultsError)}</p>
                    )}
                    {defaultsFeedback && !defaultsError && (
                      <p className="text-xs text-[#A3A3A3] font-mono inline-flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#FFFFFF]" />
                        <span>{t(defaultsFeedback)}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t('Save Defaults')}
                  </button>
                </div>
              </form>

              {/* 3. Guided Onboarding Popups */}
              <div className="p-5 sm:p-6 space-y-2.5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#0D0D0D] border border-white/15 flex items-center justify-center text-[#FFFFFF] shrink-0 mt-0.5">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <span
                        id="transformation-guides-toggle-label"
                        className="block text-sm font-display font-bold text-[#FFFFFF]"
                      >
                        {t('Guided Onboarding Popups')}
                      </span>
                      <p className="text-xs text-[#A3A3A3] leading-relaxed">
                        {t(
                          'Re-enable "Do you know how to build and use…" prompts for Sector 1, Sector 2, and WARLOG.'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3] w-7 text-right">
                      {guidesEnabled ? t('ON') : t('OFF')}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={guidesEnabled}
                      aria-labelledby="transformation-guides-toggle-label"
                      onClick={handleToggleGuidedPopups}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        guidesEnabled
                          ? 'bg-[#FFFFFF] border-[#FFFFFF]'
                          : 'bg-[#000000] border-white/30'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full transition-transform duration-200 ${
                          guidesEnabled
                            ? 'translate-x-6 bg-[#000000]'
                            : 'translate-x-1 bg-[#FFFFFF]'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {guideFeedback && (
                  <p className="text-xs font-mono text-[#A3A3A3] pl-12">{t(guideFeedback)}</p>
                )}
              </div>

              {/* 4. Private Backup & Restore */}
              <div className="p-5 sm:p-6 space-y-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-display font-bold text-[#FFFFFF]">
                    {t('Private Backup & Restore')}
                  </h4>
                  <p className="text-xs text-[#A3A3A3] leading-relaxed">
                    {t(
                      'Export or restore all local Sector 1, Sector 2, and WARLOG entries as a single .json file.'
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>{t('Export Backup (.json)')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTriggerImport}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-white/25 bg-[#0D0D0D] hover:bg-white/[0.1] text-[#FFFFFF] font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>{t('Import Backup (.json)')}</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFileSelected}
                    className="hidden"
                    aria-label="Import Transformation JSON backup file"
                  />
                </div>

                {pendingImport && (
                  <div className="rounded-xl border border-white/30 bg-[#0D0D0D] p-4 space-y-3 animate-subtle-fade">
                    <div className="space-y-1">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3]">
                        {t('Confirm Restore')}
                      </p>
                      <p className="text-xs font-semibold text-[#FFFFFF] break-all">
                        {pendingImport.fileName}
                      </p>
                      <p className="text-xs text-[#A3A3A3] leading-relaxed">
                        {tf(
                          'Found {s1} Sector 1 notes, {s2} Sector 2 notes, and {w} WARLOG entries. Restoring replaces data on this device.',
                          {
                            s1: pendingImport.sector1.notes.length,
                            s2: pendingImport.sector2.length,
                            w: pendingImport.warlog.length
                          }
                        )}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setPendingImport(null);
                        }}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-white/20 bg-transparent hover:bg-white/[0.08] text-xs font-semibold text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                      >
                        {t('Cancel')}
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmRestore}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] text-xs font-display font-bold transition-colors cursor-pointer"
                      >
                        {t('Confirm Restore')}
                      </button>
                    </div>
                  </div>
                )}

                {backupError && (
                  <p className="text-xs text-[#FFFFFF] border border-white/25 bg-[#0D0D0D] rounded-xl px-3.5 py-2.5">
                    {t(backupError)}
                  </p>
                )}

                {backupMessage && !backupError && (
                  <p className="text-xs font-mono text-[#A3A3A3] border border-white/15 bg-[#0D0D0D] rounded-xl px-3.5 py-2.5">
                    {t(backupMessage)}
                  </p>
                )}
              </div>

              {/* 5. Revisit Entry Manifesto (+ Optional Sākshi Guided Setup) */}
              <div className="p-5 sm:p-6 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setIsSettingsOpen(false);
                    onRevisitManifesto();
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-white/25 bg-[#0D0D0D] hover:bg-white/[0.1] text-[#FFFFFF] font-display font-semibold text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>{t('Revisit Entry Manifesto')}</span>
                </button>

                {onSetupWithSakshi && (
                  <button
                    type="button"
                    id="transformation-setup-with-sakshi-btn"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      onSetupWithSakshi();
                    }}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 bg-transparent hover:bg-white/[0.06] text-[#A3A3A3] hover:text-[#FFFFFF] font-display font-semibold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span>{t(ctaButton)}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
