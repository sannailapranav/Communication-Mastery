export type StickyNoteStatus = 'IN_PROGRESS' | 'I_WON' | 'FAILED';

export const DEFAULT_DESTINATION_TIME = '21:00';

export interface Sector1Note {
  id: string;
  domainNumber: number;
  attemptNumber: number;
  task: string;
  startDate: string; // YYYY-MM-DD
  destinationDate: string; // YYYY-MM-DD
  destinationTime?: string; // HH:MM (default "21:00")
  status: StickyNoteStatus;
  resolvedDate?: string; // YYYY-MM-DD
  rootCause?: string;
  reminderId?: string;
  reminderEmail?: string;
  createdAt: number;
}

export interface Sector1BoardData {
  nextDomainNumber: number;
  notes: Sector1Note[];
}

export interface Sector1DomainThread {
  domainNumber: number;
  notes: Sector1Note[];
  latestNote: Sector1Note;
}

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateIso(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatStickyDate(isoDate?: string): string {
  if (!isoDate) return '—';
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = String(Number(match[3])).padStart(2, '0');
  const monthLabel = MONTHS_SHORT[monthIdx] || match[2];
  return `${day} ${monthLabel} ${year}`;
}

export function isDestinationInFuture(dateIso: string, timeHHMM: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return false;
  const safeTime = /^\d{2}:\d{2}$/.test(timeHHMM) ? timeHHMM : DEFAULT_DESTINATION_TIME;
  const [y, m, d] = dateIso.split('-').map(Number);
  const [hh, mm] = safeTime.split(':').map(Number);
  const target = new Date(y, m - 1, d, hh, mm, 0, 0);
  return target.getTime() > Date.now();
}

export function getSuggestedTodayTime(): string {
  const now = new Date();
  // Default to 21:00 if it is still ahead today; otherwise 1 hour ahead (capped at 23:55)
  const defaultToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    21,
    0,
    0,
    0
  );
  if (defaultToday.getTime() > now.getTime() + 60_000) {
    return DEFAULT_DESTINATION_TIME;
  }
  const next = new Date(now.getTime() + 60 * 60 * 1000);
  if (next.getDate() !== now.getDate()) {
    return '23:55';
  }
  return `${String(next.getHours()).padStart(2, '0')}:${String(next.getMinutes()).padStart(2, '0')}`;
}

export function createNoteId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `s1_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `s1_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getBoardStorageKey(userId?: string): string {
  return userId
    ? `infirien_transformation_sector1_v1_${userId}`
    : 'infirien_transformation_sector1_v1_guest';
}

function getGuideSeenStorageKey(userId?: string): string {
  return userId
    ? `infirien_transformation_sector1_guide_seen_v1_${userId}`
    : 'infirien_transformation_sector1_guide_seen_v1_guest';
}

export function loadSector1Board(userId?: string): Sector1BoardData {
  if (typeof window === 'undefined') {
    return { nextDomainNumber: 1, notes: [] };
  }
  try {
    const raw = window.localStorage.getItem(getBoardStorageKey(userId));
    if (!raw) return { nextDomainNumber: 1, notes: [] };
    const parsed = JSON.parse(raw) as Partial<Sector1BoardData>;
    const validNotes = Array.isArray(parsed?.notes)
      ? parsed.notes.filter(
          (n): n is Sector1Note =>
            Boolean(n) &&
            typeof n.id === 'string' &&
            typeof n.domainNumber === 'number' &&
            typeof n.task === 'string' &&
            typeof n.startDate === 'string' &&
            typeof n.destinationDate === 'string' &&
            (n.status === 'IN_PROGRESS' || n.status === 'I_WON' || n.status === 'FAILED')
        )
      : [];

    const maxDomain = validNotes.reduce((max, n) => Math.max(max, n.domainNumber), 0);
    const nextDomainNumber =
      typeof parsed?.nextDomainNumber === 'number' && parsed.nextDomainNumber > maxDomain
        ? parsed.nextDomainNumber
        : maxDomain + 1;

    return {
      nextDomainNumber: Math.max(1, nextDomainNumber),
      notes: validNotes
    };
  } catch {
    return { nextDomainNumber: 1, notes: [] };
  }
}

export function saveSector1Board(data: Sector1BoardData, userId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getBoardStorageKey(userId), JSON.stringify(data));
  } catch {
    // Ignore private-mode or quota storage errors
  }
}

export function hasSeenSector1Guide(userId?: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(getGuideSeenStorageKey(userId)) === 'true';
  } catch {
    return false;
  }
}

export function markSector1GuideSeen(userId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getGuideSeenStorageKey(userId), 'true');
  } catch {
    // Ignore storage errors
  }
}

export function groupNotesByDomain(notes: Sector1Note[]): Sector1DomainThread[] {
  const byDomain = new Map<number, Sector1Note[]>();
  for (const note of notes) {
    const list = byDomain.get(note.domainNumber) || [];
    list.push(note);
    byDomain.set(note.domainNumber, list);
  }

  const threads: Sector1DomainThread[] = [];
  byDomain.forEach((domainNotes, domainNumber) => {
    const sorted = [...domainNotes].sort((a, b) => {
      if (a.attemptNumber !== b.attemptNumber) return a.attemptNumber - b.attemptNumber;
      return a.createdAt - b.createdAt;
    });
    threads.push({
      domainNumber,
      notes: sorted,
      latestNote: sorted[sorted.length - 1]
    });
  });

  // Order domains sequentially (#1, #2, #3...)
  threads.sort((a, b) => a.domainNumber - b.domainNumber);
  return threads;
}

function getReminderEmailStorageKey(userId?: string): string {
  return userId
    ? `infirien_transformation_reminder_email_v1_${userId}`
    : 'infirien_transformation_reminder_email_v1_guest';
}

export function loadSavedReminderEmail(userId?: string): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(getReminderEmailStorageKey(userId)) || '').trim();
  } catch {
    return '';
  }
}

export function saveReminderEmail(email: string, userId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getReminderEmailStorageKey(userId), email.trim());
  } catch {
    // Ignore storage errors
  }
}

