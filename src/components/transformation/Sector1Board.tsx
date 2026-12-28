import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  ArrowRight,
  X,
  RotateCcw,
  Mail
} from 'lucide-react';
import { api } from '../../services/api';
import { sound } from '../../services/soundEngine';
import {
  DEFAULT_DESTINATION_TIME,
  Sector1BoardData,
  Sector1Note,
  createNoteId,
  formatStickyDate,
  getOffsetDateIso,
  getSuggestedTodayTime,
  getTodayIso,
  groupNotesByDomain,
  hasSeenSector1Guide,
  isDestinationInFuture,
  loadSavedReminderEmail,
  loadSector1Board,
  markSector1GuideSeen,
  saveReminderEmail,
  saveSector1Board
} from './sector1Storage';
import { useTransformationTranslation } from './transformationI18n';

interface Sector1BoardProps {
  userId?: string;
  userEmail?: string;
  visitorId?: string;
  onDataChange?: (data: Sector1BoardData) => void;
}

type ActionModalState =
  | { type: 'closed' }
  | { type: 'new_domain' }
  | { type: 'win'; note: Sector1Note }
  | { type: 'fail'; note: Sector1Note }
  | { type: 'continue_domain'; domainNumber: number; lastNote: Sector1Note };

const EMAIL_CHECK_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const GUIDE_CARDS = [
  {
    number: '01',
    title: 'Why Sector 1 Exists',
    body: 'Originally a physical wall notice board with sticky notes—digitized here for anyone who needs a 100% private space.'
  },
  {
    number: '02',
    title: 'What Goes on Your Board',
    body: 'Habits to change, habits to build, and personal challenges. Every sticky note stamps Today’s Date and requires one clear Destination Date (end point).'
  },
  {
    number: '03',
    title: 'Domain Numbers (#1, #2, #3...)',
    body: 'Every new habit or life area automatically gets its own permanent sequential Domain Number so your board stays orderly.'
  },
  {
    number: '04',
    title: 'When You Win (I WON)',
    body: 'Mark the sticky note I WON and continue the exact same domain with a fresh Destination Date so real momentum never fades.'
  },
  {
    number: '05',
    title: 'When You Fail (FAILED)',
    body: 'Mark FAILED honestly and never delete the old sticky note. Add a modified task under the EXACT SAME Domain Number so your full evolution history stays visible.'
  }
];

const QUICK_DAY_OFFSETS = [
  { label: 'Today', days: 0 },
  { label: '+7d', days: 7 },
  { label: '+14d', days: 14 },
  { label: '+30d', days: 30 }
];

export const Sector1Board: React.FC<Sector1BoardProps> = ({
  userId,
  userEmail,
  visitorId,
  onDataChange
}) => {
  const { isTranslated, ensureTranslated, t, tf } = useTransformationTranslation();
  const [boardData, setBoardData] = useState<Sector1BoardData>(() => loadSector1Board(userId));
  const [guideOpen, setGuideOpen] = useState<boolean>(() => !hasSeenSector1Guide(userId));
  const [guideStep, setGuideStep] = useState<'ask' | 'explain'>('ask');

  const resolveDefaultEmail = () => {
    const saved = loadSavedReminderEmail(userId);
    if (saved) return saved;
    return (userEmail || '').trim();
  };

  const [actionModal, setActionModal] = useState<ActionModalState>({ type: 'closed' });
  const [taskInput, setTaskInput] = useState<string>('');
  const [destinationInput, setDestinationInput] = useState<string>(() => getOffsetDateIso(7));
  const [destinationTimeInput, setDestinationTimeInput] = useState<string>(DEFAULT_DESTINATION_TIME);
  const [rootCauseInput, setRootCauseInput] = useState<string>('');
  const [emailReminderEnabled, setEmailReminderEnabled] = useState<boolean>(() =>
    Boolean(resolveDefaultEmail())
  );
  const [reminderEmailInput, setReminderEmailInput] = useState<string>(() => resolveDefaultEmail());
  const [formError, setFormError] = useState<string | null>(null);

  // Reload board & guide state if user identity changes
  useEffect(() => {
    const loaded = loadSector1Board(userId);
    setBoardData(loaded);
    onDataChange?.(loaded);
    const seen = hasSeenSector1Guide(userId);
    setGuideOpen(!seen);
    setGuideStep('ask');
  }, [userId]);

  const commitBoardData = (next: Sector1BoardData) => {
    setBoardData(next);
    saveSector1Board(next, userId);
    onDataChange?.(next);
  };

  const threads = useMemo(() => groupNotesByDomain(boardData.notes), [boardData.notes]);

  const activeCount = useMemo(
    () => boardData.notes.filter((n) => n.status === 'IN_PROGRESS').length,
    [boardData.notes]
  );

  // Pre-warm Sector 1 board, sticky note tasks, and onboarding popup strings when Translate is ON
  useEffect(() => {
    if (!isTranslated) return;
    const baseStrings = [
      'Sector 1 Notice Board',
      '{count} domain',
      '{count} domains',
      '{count} in progress',
      'Saved privately on this device',
      'Guide',
      'New Domain',
      'Your Sector 1 Board Is Clear',
      'Pin your first sticky note with a real destination date. Every habit gets its own permanent domain number and history.',
      'Add Domain #1',
      'How Sector 1 Works',
      'Domain #{n}',
      '{count} sticky notes',
      'Add Modified Task',
      'Continue Domain',
      'Attempt {n}',
      'IN PROGRESS',
      'I WON',
      'FAILED',
      'Root cause:',
      'Started:',
      'Destination:',
      'Won:',
      'Marked:',
      'Check-in email set',
      'Sector 1 · Quick Check',
      'Do you know how to build and use your Sector 1?',
      'Everything on your board stays 100% private on this device. Choose below to jump straight in or read a 30-second simple walkthrough.',
      'Yes, I know',
      'No, explain simply',
      'Sector 1 · Simple Guide',
      'How Your Notice Board Works',
      'Got it, Open My Sector 1 Board',
      ...GUIDE_CARDS.flatMap((c) => [c.title, c.body]),
      ...boardData.notes.flatMap((n) => (n.rootCause ? [n.task, n.rootCause] : [n.task]))
    ];
    ensureTranslated(baseStrings).catch(() => {});
  }, [isTranslated, boardData.notes, ensureTranslated]);

  const todayIso = getTodayIso();

  const initEmailFields = (preferredEmail?: string) => {
    const prefilled = (preferredEmail || resolveDefaultEmail()).trim();
    setReminderEmailInput(prefilled);
    setEmailReminderEnabled(Boolean(prefilled));
  };

  const scheduleReminderIfEnabled = (note: Sector1Note) => {
    if (!note.reminderId || !note.reminderEmail) return;
    const safeTime =
      note.destinationTime && /^\d{2}:\d{2}$/.test(note.destinationTime)
        ? note.destinationTime
        : DEFAULT_DESTINATION_TIME;
    let destinationAt: string | undefined;
    const dateMatch = note.destinationDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateMatch) {
      const [, y, m, d] = dateMatch;
      const [hh, mm] = safeTime.split(':').map(Number);
      const localDate = new Date(Number(y), Number(m) - 1, Number(d), hh, mm, 0, 0);
      if (Number.isFinite(localDate.getTime())) {
        destinationAt = localDate.toISOString();
      }
    }

    api
      .scheduleTransformationReminder({
        reminderId: note.reminderId,
        email: note.reminderEmail,
        domainNumber: note.domainNumber,
        taskText: note.task,
        startDate: note.startDate,
        destinationDate: note.destinationDate,
        destinationTime: safeTime,
        destinationAt,
        visitorId
      })
      .catch(() => {
        // Keep local board smooth even if network is offline
      });
  };

  const cancelReminderIfScheduled = (note: Sector1Note) => {
    if (!note.reminderId) return;
    api.cancelTransformationReminder(note.reminderId, visitorId).catch(() => {
      // Ignore offline/network errors when cancelling
    });
  };

  const validateEmailField = (): string | null => {
    if (!emailReminderEnabled) return null;
    const cleaned = reminderEmailInput.trim();
    if (!cleaned || !EMAIL_CHECK_REGEX.test(cleaned)) {
      return 'Enter a valid email address or switch off the destination-date check-in toggle.';
    }
    return null;
  };

  const validateDestinationDateTime = (): string | null => {
    if (!destinationInput) {
      return 'Pick a Destination Date (end point).';
    }
    const cleanTime = destinationTimeInput || DEFAULT_DESTINATION_TIME;
    if (!/^\d{2}:\d{2}$/.test(cleanTime)) {
      return 'Pick a valid destination time (HH:MM).';
    }
    if (destinationInput === getTodayIso() && !isDestinationInFuture(destinationInput, cleanTime)) {
      return 'For today’s date, pick a future time—or choose a later date.';
    }
    return null;
  };

  const openGuideModal = () => {
    sound.playClick();
    setGuideStep('ask');
    setGuideOpen(true);
  };

  const closeGuideAndEnterBoard = () => {
    sound.playClick();
    markSector1GuideSeen(userId);
    setGuideOpen(false);
    setGuideStep('ask');
  };

  const openNewDomainModal = () => {
    sound.playClick();
    setTaskInput('');
    setDestinationInput(getOffsetDateIso(7));
    setDestinationTimeInput(DEFAULT_DESTINATION_TIME);
    setRootCauseInput('');
    initEmailFields();
    setFormError(null);
    setActionModal({ type: 'new_domain' });
  };

  const openWinModal = (note: Sector1Note) => {
    sound.playClick();
    setTaskInput(note.task);
    setDestinationInput(getOffsetDateIso(14));
    setDestinationTimeInput(note.destinationTime || DEFAULT_DESTINATION_TIME);
    setRootCauseInput('');
    initEmailFields(note.reminderEmail);
    setFormError(null);
    setActionModal({ type: 'win', note });
  };

  const openFailModal = (note: Sector1Note) => {
    sound.playClick();
    setTaskInput(note.task);
    setDestinationInput(getOffsetDateIso(7));
    setDestinationTimeInput(note.destinationTime || DEFAULT_DESTINATION_TIME);
    setRootCauseInput('');
    initEmailFields(note.reminderEmail);
    setFormError(null);
    setActionModal({ type: 'fail', note });
  };

  const openContinueDomainModal = (domainNumber: number, lastNote: Sector1Note) => {
    sound.playClick();
    setTaskInput(lastNote.task);
    setDestinationInput(getOffsetDateIso(7));
    setDestinationTimeInput(lastNote.destinationTime || DEFAULT_DESTINATION_TIME);
    setRootCauseInput('');
    initEmailFields(lastNote.reminderEmail);
    setFormError(null);
    setActionModal({ type: 'continue_domain', domainNumber, lastNote });
  };

  const closeActionModal = () => {
    sound.playClick();
    setActionModal({ type: 'closed' });
    setFormError(null);
  };

  const buildNoteWithOptionalReminder = (base: Omit<Sector1Note, 'reminderId' | 'reminderEmail'>): Sector1Note => {
    const cleanedEmail = reminderEmailInput.trim().toLowerCase();
    if (emailReminderEnabled && cleanedEmail) {
      saveReminderEmail(cleanedEmail, userId);
      return {
        ...base,
        reminderId: base.id,
        reminderEmail: cleanedEmail
      };
    }
    return base;
  };

  const handleSaveNewDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTask = taskInput.trim();
    if (!cleanedTask) {
      setFormError('Write one clear task or habit commitment.');
      return;
    }
    const destErr = validateDestinationDateTime();
    if (destErr) {
      setFormError(destErr);
      return;
    }
    const emailErr = validateEmailField();
    if (emailErr) {
      setFormError(emailErr);
      return;
    }

    sound.playUnlockChime();
    const newNote = buildNoteWithOptionalReminder({
      id: createNoteId(),
      domainNumber: boardData.nextDomainNumber,
      attemptNumber: 1,
      task: cleanedTask,
      startDate: getTodayIso(),
      destinationDate: destinationInput,
      destinationTime: destinationTimeInput || DEFAULT_DESTINATION_TIME,
      status: 'IN_PROGRESS',
      createdAt: Date.now()
    });

    commitBoardData({
      nextDomainNumber: boardData.nextDomainNumber + 1,
      notes: [...boardData.notes, newNote]
    });
    scheduleReminderIfEnabled(newNote);
    setActionModal({ type: 'closed' });
  };

  const handleConfirmWin = (continueWithNext: boolean) => {
    if (actionModal.type !== 'win') return;
    const target = actionModal.note;
    const cleanedNextTask = taskInput.trim();

    if (continueWithNext) {
      if (!cleanedNextTask) {
        setFormError('Write the next commitment to continue this domain.');
        return;
      }
      const destErr = validateDestinationDateTime();
      if (destErr) {
        setFormError(destErr);
        return;
      }
      const emailErr = validateEmailField();
      if (emailErr) {
        setFormError(emailErr);
        return;
      }
    }

    sound.playUnlockChime();
    cancelReminderIfScheduled(target);

    const resolvedIso = getTodayIso();
    const updatedNotes = boardData.notes.map((n) =>
      n.id === target.id
        ? { ...n, status: 'I_WON' as const, resolvedDate: resolvedIso }
        : n
    );

    let nextNote: Sector1Note | null = null;
    if (continueWithNext) {
      const sameDomainCount = updatedNotes.filter(
        (n) => n.domainNumber === target.domainNumber
      ).length;
      nextNote = buildNoteWithOptionalReminder({
        id: createNoteId(),
        domainNumber: target.domainNumber,
        attemptNumber: sameDomainCount + 1,
        task: cleanedNextTask,
        startDate: resolvedIso,
        destinationDate: destinationInput,
        destinationTime: destinationTimeInput || DEFAULT_DESTINATION_TIME,
        status: 'IN_PROGRESS',
        createdAt: Date.now()
      });
      updatedNotes.push(nextNote);
    }

    commitBoardData({
      ...boardData,
      notes: updatedNotes
    });
    if (nextNote) {
      scheduleReminderIfEnabled(nextNote);
    }
    setActionModal({ type: 'closed' });
  };

  const handleConfirmFail = (addModifiedNow: boolean) => {
    if (actionModal.type !== 'fail') return;
    const target = actionModal.note;
    const cleanedModifiedTask = taskInput.trim();
    const cleanedRootCause = rootCauseInput.trim();

    if (addModifiedNow) {
      if (!cleanedModifiedTask) {
        setFormError('Write your modified method/task under this same domain.');
        return;
      }
      const destErr = validateDestinationDateTime();
      if (destErr) {
        setFormError(destErr);
        return;
      }
      const emailErr = validateEmailField();
      if (emailErr) {
        setFormError(emailErr);
        return;
      }
    }

    sound.playClick();
    cancelReminderIfScheduled(target);

    const resolvedIso = getTodayIso();
    // Never delete the old sticky note — mark it FAILED honestly and keep it visible in the thread
    const updatedNotes = boardData.notes.map((n) =>
      n.id === target.id
        ? {
            ...n,
            status: 'FAILED' as const,
            resolvedDate: resolvedIso,
            rootCause: cleanedRootCause || n.rootCause
          }
        : n
    );

    let nextNote: Sector1Note | null = null;
    if (addModifiedNow) {
      const sameDomainCount = updatedNotes.filter(
        (n) => n.domainNumber === target.domainNumber
      ).length;
      nextNote = buildNoteWithOptionalReminder({
        id: createNoteId(),
        domainNumber: target.domainNumber,
        attemptNumber: sameDomainCount + 1,
        task: cleanedModifiedTask,
        startDate: resolvedIso,
        destinationDate: destinationInput,
        destinationTime: destinationTimeInput || DEFAULT_DESTINATION_TIME,
        status: 'IN_PROGRESS',
        createdAt: Date.now()
      });
      updatedNotes.push(nextNote);
    }

    commitBoardData({
      ...boardData,
      notes: updatedNotes
    });
    if (nextNote) {
      scheduleReminderIfEnabled(nextNote);
    }
    setActionModal({ type: 'closed' });
  };

  const handleSaveContinuation = (e: React.FormEvent) => {
    e.preventDefault();
    if (actionModal.type !== 'continue_domain') return;
    const cleanedTask = taskInput.trim();
    if (!cleanedTask) {
      setFormError('Write your next or modified commitment.');
      return;
    }
    const destErr = validateDestinationDateTime();
    if (destErr) {
      setFormError(destErr);
      return;
    }
    const emailErr = validateEmailField();
    if (emailErr) {
      setFormError(emailErr);
      return;
    }

    sound.playUnlockChime();
    const sameDomainCount = boardData.notes.filter(
      (n) => n.domainNumber === actionModal.domainNumber
    ).length;

    const nextNote = buildNoteWithOptionalReminder({
      id: createNoteId(),
      domainNumber: actionModal.domainNumber,
      attemptNumber: sameDomainCount + 1,
      task: cleanedTask,
      startDate: getTodayIso(),
      destinationDate: destinationInput,
      destinationTime: destinationTimeInput || DEFAULT_DESTINATION_TIME,
      status: 'IN_PROGRESS',
      createdAt: Date.now()
    });

    commitBoardData({
      ...boardData,
      notes: [...boardData.notes, nextNote]
    });
    scheduleReminderIfEnabled(nextNote);
    setActionModal({ type: 'closed' });
  };

  return (
    <div className="space-y-7 animate-subtle-fade">
      {/* Sector 1 Board Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight text-[#FFFFFF]">
            {t('Sector 1 Notice Board')}
          </h2>
          <p className="text-xs sm:text-sm text-[#A3A3A3] tabular-nums">
            {threads.length === 1
              ? tf('{count} domain', { count: threads.length })
              : tf('{count} domains', { count: threads.length })}
            <span aria-hidden="true" className="mx-2">·</span>
            {tf('{count} in progress', { count: activeCount })}
            <span aria-hidden="true" className="mx-2">·</span>
            {t('Saved privately on this device')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            id="sector1-guide-btn"
            onClick={openGuideModal}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-white/15 bg-[#0D0D0D] hover:bg-[#141414] hover:border-white/30 text-xs sm:text-sm font-semibold text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>{t('Guide')}</span>
          </button>

          <button
            type="button"
            id="sector1-new-domain-btn"
            onClick={openNewDomainModal}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] text-xs sm:text-sm font-display font-bold transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t('New Domain')}</span>
          </button>
        </div>
      </div>

      {/* Live Notice Board Area */}
      {threads.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-white/20 bg-[#0D0D0D] px-6 py-12 sm:py-16 text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-2xl border border-white/15 bg-[#141414] flex items-center justify-center">
            <span className="font-mono text-sm font-bold text-[#FFFFFF]">#1</span>
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-lg font-display font-bold text-[#FFFFFF]">
              {t('Your Sector 1 Board Is Clear')}
            </h3>
            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              {t(
                'Pin your first sticky note with a real destination date. Every habit gets its own permanent domain number and history.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={openNewDomainModal}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] text-sm font-display font-bold transition-all active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t('Add Domain #1')}</span>
            </button>
            <button
              type="button"
              onClick={openGuideModal}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 bg-[#141414] hover:border-white/30 text-sm font-semibold text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>{t('How Sector 1 Works')}</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          {threads.map((thread) => {
            const hasHistory = thread.notes.length > 1;
            const latest = thread.latestNote;

            return (
              <section
                key={thread.domainNumber}
                aria-label={`Domain #${thread.domainNumber}`}
                className="rounded-2xl border border-white/15 bg-[#0D0D0D] p-5 space-y-4"
              >
                {/* Domain Thread Header */}
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-sm font-bold tabular-nums text-[#FFFFFF]">
                      {tf('Domain #{n}', { n: thread.domainNumber })}
                    </span>
                    {hasHistory && (
                      <span className="text-xs font-mono text-[#A3A3A3] tabular-nums">
                        · {tf('{count} sticky notes', { count: thread.notes.length })}
                      </span>
                    )}
                  </div>

                  {latest.status !== 'IN_PROGRESS' && (
                    <button
                      type="button"
                      onClick={() => openContinueDomainModal(thread.domainNumber, latest)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-lg border border-white/25 bg-[#141414] hover:bg-white/[0.1] text-xs font-semibold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {latest.status === 'FAILED'
                          ? t('Add Modified Task')
                          : t('Continue Domain')}
                      </span>
                    </button>
                  )}
                </div>

                {/* Stacked Sticky Notes Inside This Domain Thread */}
                <div className="space-y-3">
                  {thread.notes.map((note) => {
                    const isCurrent = note.status === 'IN_PROGRESS';
                    const isWon = note.status === 'I_WON';
                    const isFailed = note.status === 'FAILED';

                    return (
                      <article
                        key={note.id}
                        className={`rounded-xl border p-4 space-y-3 transition-colors ${
                          isCurrent
                            ? 'bg-[#141414] border-white/30'
                            : 'bg-[#080808] border-white/10 opacity-90'
                        }`}
                      >
                        {/* Top Metadata Row */}
                        <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                          <span className="text-[#A3A3A3]">
                            #{note.domainNumber}
                            {thread.notes.length > 1
                              ? ` · ${tf('Attempt {n}', { n: note.attemptNumber })}`
                              : ''}
                          </span>

                          <span
                            className={`inline-flex items-center gap-1.5 font-semibold tracking-wide ${
                              isCurrent || isWon ? 'text-[#FFFFFF]' : 'text-[#A3A3A3]'
                            }`}
                          >
                            {isCurrent && <Clock className="w-3.5 h-3.5 shrink-0" />}
                            {isWon && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            {isFailed && <XCircle className="w-3.5 h-3.5 shrink-0" />}
                            <span>
                              {isCurrent ? t('IN PROGRESS') : isWon ? t('I WON') : t('FAILED')}
                            </span>
                          </span>
                        </div>

                        {/* Sticky Note Task Text */}
                        <p
                          className={`text-[15px] leading-relaxed font-medium ${
                            isFailed
                              ? 'text-[#A3A3A3] line-through decoration-white/30'
                              : 'text-[#FFFFFF]'
                          }`}
                        >
                          {t(note.task)}
                        </p>

                        {/* Honest Root-Cause Note */}
                        {isFailed && note.rootCause && (
                          <p className="text-xs text-[#A3A3A3] border-t border-white/10 pt-2.5 leading-relaxed">
                            <span className="text-[#FFFFFF] font-medium mr-1.5">
                              {t('Root cause:')}
                            </span>
                            {t(note.rootCause)}
                          </p>
                        )}

                        {/* Dates & Email Check-In Line */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#A3A3A3] pt-1 border-t border-white/10">
                          <span>
                            {t('Started:')} {formatStickyDate(note.startDate)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t('Destination:')} {formatStickyDate(note.destinationDate)} •{' '}
                            {note.destinationTime || DEFAULT_DESTINATION_TIME}
                          </span>
                          {note.resolvedDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {isWon ? t('Won:') : t('Marked:')}{' '}
                                {formatStickyDate(note.resolvedDate)}
                              </span>
                            </>
                          )}
                          {isCurrent && note.reminderId && note.reminderEmail && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-[#FFFFFF]/80">
                                <Mail className="w-3 h-3 shrink-0" />
                                <span>{t('Check-in email set')}</span>
                              </span>
                            </>
                          )}
                        </div>

                        {/* Action Buttons (Only on active IN PROGRESS sticky note) */}
                        {isCurrent && (
                          <div className="grid grid-cols-2 gap-2.5 pt-1">
                            <button
                              type="button"
                              onClick={() => openWinModal(note)}
                              className="min-h-[42px] px-3 py-2 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] text-xs sm:text-sm font-display font-bold transition-all active:scale-[0.98] cursor-pointer inline-flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>{t('I WON')}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openFailModal(note)}
                              className="min-h-[42px] px-3 py-2 rounded-xl border border-white/25 bg-[#0D0D0D] hover:bg-white/[0.08] text-[#FFFFFF] text-xs sm:text-sm font-display font-bold transition-all active:scale-[0.98] cursor-pointer inline-flex items-center justify-center gap-1.5"
                            >
                              <XCircle className="w-4 h-4 shrink-0" />
                              <span>{t('FAILED')}</span>
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          FIRST-TIME / ON-DEMAND SECTOR 1 ONBOARDING POPUP MODAL
         ===================================================================== */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sector1-guide-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-subtle-fade"
        >
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-white/20 bg-[#0D0D0D] p-6 sm:p-7 space-y-6">
            {guideStep === 'ask' ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-mono tracking-wider uppercase text-[#A3A3A3]">
                      {t('Sector 1 · Quick Check')}
                    </p>
                    <h2
                      id="sector1-guide-modal-title"
                      className="text-xl sm:text-2xl font-display font-extrabold text-[#FFFFFF] leading-snug text-balance"
                    >
                      {t('Do you know how to build and use your Sector 1?')}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={closeGuideAndEnterBoard}
                    aria-label="Close"
                    className="w-9 h-9 rounded-lg border border-white/15 bg-[#141414] hover:border-white/30 flex items-center justify-center text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-[#A3A3A3] leading-relaxed">
                  {t(
                    'Everything on your board stays 100% private on this device. Choose below to jump straight in or read a 30-second simple walkthrough.'
                  )}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    id="sector1-guide-yes-btn"
                    onClick={closeGuideAndEnterBoard}
                    className="min-h-[48px] px-4 py-3 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] font-display font-bold text-sm transition-all active:scale-[0.98] cursor-pointer"
                  >
                    {t('Yes, I know')}
                  </button>
                  <button
                    type="button"
                    id="sector1-guide-no-btn"
                    onClick={() => {
                      sound.playClick();
                      setGuideStep('explain');
                    }}
                    className="min-h-[48px] px-4 py-3 rounded-xl border border-white/25 bg-[#141414] hover:bg-white/[0.08] text-[#FFFFFF] font-display font-bold text-sm transition-all active:scale-[0.98] cursor-pointer"
                  >
                    {t('No, explain simply')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-mono tracking-wider uppercase text-[#A3A3A3]">
                      {t('Sector 1 · Simple Guide')}
                    </p>
                    <h2
                      id="sector1-guide-modal-title"
                      className="text-xl font-display font-extrabold text-[#FFFFFF]"
                    >
                      {t('How Your Notice Board Works')}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={closeGuideAndEnterBoard}
                    aria-label="Close guide"
                    className="w-9 h-9 rounded-lg border border-white/15 bg-[#141414] hover:border-white/30 flex items-center justify-center text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  {GUIDE_CARDS.map((card) => (
                    <div
                      key={card.number}
                      className="rounded-xl border border-white/15 bg-[#141414] p-4 flex items-start gap-3.5"
                    >
                      <span className="text-xs font-mono font-bold tabular-nums text-[#A3A3A3] pt-0.5 shrink-0">
                        {card.number}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-sm font-display font-bold text-[#FFFFFF]">
                          {t(card.title)}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#A3A3A3] leading-relaxed">
                          {t(card.body)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  id="sector1-guide-open-board-btn"
                  onClick={closeGuideAndEnterBoard}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] font-display font-bold text-sm transition-all active:scale-[0.98] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>{t('Got it, Open My Sector 1 Board')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          ADD NEW DOMAIN / I WON / FAILED / CONTINUE DOMAIN MODAL
         ===================================================================== */}
      {actionModal.type !== 'closed' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-subtle-fade"
        >
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-white/20 bg-[#0D0D0D] p-6 sm:p-7 space-y-5">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono tabular-nums text-[#A3A3A3]">
                  {actionModal.type === 'new_domain' &&
                    `${tf('Domain #{n}', { n: boardData.nextDomainNumber })} · ${t('Started:')} ${formatStickyDate(todayIso)}`}
                  {actionModal.type === 'win' &&
                    `${tf('Domain #{n}', { n: actionModal.note.domainNumber })} · ${t('Mark I WON')}`}
                  {actionModal.type === 'fail' &&
                    `${tf('Domain #{n}', { n: actionModal.note.domainNumber })} · ${t('Mark FAILED (Never Deleted)')}`}
                  {actionModal.type === 'continue_domain' &&
                    `${tf('Domain #{n}', { n: actionModal.domainNumber })} · ${t('Started:')} ${formatStickyDate(todayIso)}`}
                </p>
                <h2 className="text-xl font-display font-extrabold text-[#FFFFFF]">
                  {actionModal.type === 'new_domain' && t('Pin a New Domain Sticky Note')}
                  {actionModal.type === 'win' && t('I WON — Continue This Domain')}
                  {actionModal.type === 'fail' && t('FAILED — Modify Under Same Domain')}
                  {actionModal.type === 'continue_domain' &&
                    tf('Continue Domain #{n}', { n: actionModal.domainNumber })}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeActionModal}
                aria-label="Close"
                className="w-9 h-9 rounded-lg border border-white/15 bg-[#141414] hover:border-white/30 flex items-center justify-center text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Context Summary for Win/Fail */}
            {(actionModal.type === 'win' || actionModal.type === 'fail') && (
              <div className="rounded-xl border border-white/15 bg-[#141414] p-3.5 space-y-1">
                <p className="text-xs font-mono text-[#A3A3A3]">
                  {tf('Original Sticky Note (#{n})', { n: actionModal.note.domainNumber })}
                </p>
                <p className="text-sm text-[#FFFFFF] leading-snug">
                  {t(actionModal.note.task)}
                </p>
              </div>
            )}

            {/* Form Body */}
            <form
              onSubmit={(e) => {
                if (actionModal.type === 'new_domain') {
                  handleSaveNewDomain(e);
                } else if (actionModal.type === 'continue_domain') {
                  handleSaveContinuation(e);
                } else if (actionModal.type === 'win') {
                  e.preventDefault();
                  handleConfirmWin(true);
                } else if (actionModal.type === 'fail') {
                  e.preventDefault();
                  handleConfirmFail(true);
                }
              }}
              className="space-y-4"
            >
              {/* Optional Root-Cause Field on FAILED */}
              {actionModal.type === 'fail' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="sector1-root-cause"
                    className="block text-xs font-semibold text-[#A3A3A3]"
                  >
                    {t('Honest Root Cause (optional — kept on the FAILED sticky note)')}
                  </label>
                  <input
                    id="sector1-root-cause"
                    type="text"
                    value={rootCauseInput}
                    onChange={(e) => setRootCauseInput(e.target.value)}
                    placeholder={t('e.g., Phone was next to my pillow at 11 PM')}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#000000] text-sm text-[#FFFFFF] placeholder:text-[#737373] focus:outline-none focus:border-white/50"
                  />
                </div>
              )}

              {/* Task / Commitment Textarea */}
              <div className="space-y-1.5">
                <label
                  htmlFor="sector1-task-input"
                  className="block text-xs font-semibold text-[#A3A3A3]"
                >
                  {actionModal.type === 'new_domain' && t('Habit, Commitment, or Challenge')}
                  {actionModal.type === 'win' &&
                    tf('Next Commitment for Domain #{n}', { n: actionModal.note.domainNumber })}
                  {actionModal.type === 'fail' &&
                    tf('Modified Method / Task (Stays Under Domain #{n})', {
                      n: actionModal.note.domainNumber
                    })}
                  {actionModal.type === 'continue_domain' &&
                    tf('Next / Modified Task for Domain #{n}', { n: actionModal.domainNumber })}
                </label>
                <textarea
                  id="sector1-task-input"
                  rows={3}
                  value={taskInput}
                  onChange={(e) => {
                    setTaskInput(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={
                    actionModal.type === 'fail'
                      ? t(
                          'e.g., Charge phone in the hallway before 9:45 PM instead of relying on willpower'
                        )
                      : t('e.g., Keep phone outside bedroom after 10:00 PM every night')
                  }
                  className="w-full px-3.5 py-3 rounded-xl border border-white/15 bg-[#000000] text-sm text-[#FFFFFF] placeholder:text-[#737373] focus:outline-none focus:border-white/50 resize-none leading-relaxed"
                />
              </div>

              {/* Destination Date & Time Pickers + Quick Presets */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="sector1-destination-date"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3A3A3]"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{t('Destination Date & Time')}</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    {QUICK_DAY_OFFSETS.map((preset) => (
                      <button
                        key={preset.days}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setDestinationInput(getOffsetDateIso(preset.days));
                          if (preset.days === 0) {
                            setDestinationTimeInput(getSuggestedTodayTime());
                          }
                          if (formError) setFormError(null);
                        }}
                        className="px-2 py-1 rounded-md border border-white/15 bg-[#141414] hover:border-white/35 text-[11px] font-mono text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                      >
                        {preset.days === 0 ? t('Today') : preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_144px] gap-2.5">
                  <input
                    id="sector1-destination-date"
                    type="date"
                    min={todayIso}
                    value={destinationInput}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setDestinationInput(nextDate);
                      if (
                        nextDate === todayIso &&
                        !isDestinationInFuture(nextDate, destinationTimeInput)
                      ) {
                        setDestinationTimeInput(getSuggestedTodayTime());
                      }
                      if (formError) setFormError(null);
                    }}
                    aria-label="Destination date"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#000000] text-sm font-mono text-[#FFFFFF] focus:outline-none focus:border-white/50 [color-scheme:dark]"
                  />

                  <input
                    id="sector1-destination-time"
                    type="time"
                    value={destinationTimeInput}
                    onChange={(e) => {
                      setDestinationTimeInput(e.target.value || DEFAULT_DESTINATION_TIME);
                      if (formError) setFormError(null);
                    }}
                    aria-label="Destination time"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#000000] text-sm font-mono text-[#FFFFFF] focus:outline-none focus:border-white/50 [color-scheme:dark]"
                  />
                </div>
              </div>

              {/* Destination-Date Email Check-In Toggle + Prefilled Editable Email */}
              <div className="rounded-xl border border-white/15 bg-[#141414] p-4 space-y-3">
                <label className="flex items-start justify-between gap-3 cursor-pointer">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Mail className="w-4 h-4 text-[#FFFFFF] mt-0.5 shrink-0" />
                    <div className="space-y-0.5">
                      <span className="block text-xs sm:text-sm font-semibold text-[#FFFFFF] leading-snug">
                        {t('Email me on Destination Date ("Did you WIN or FAIL?")')}
                      </span>
                      <span className="block text-[11px] text-[#A3A3A3]">
                        {t('Deleted from server automatically once sent or if you finish early.')}
                      </span>
                    </div>
                  </div>
                  <input
                    id="sector1-email-reminder-toggle"
                    type="checkbox"
                    checked={emailReminderEnabled}
                    onChange={(e) => {
                      sound.playClick();
                      setEmailReminderEnabled(e.target.checked);
                      if (formError) setFormError(null);
                    }}
                    className="mt-0.5 h-4 w-4 accent-white rounded cursor-pointer shrink-0"
                  />
                </label>

                {emailReminderEnabled && (
                  <input
                    id="sector1-reminder-email-input"
                    type="email"
                    value={reminderEmailInput}
                    onChange={(e) => {
                      setReminderEmailInput(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="your.email@gmail.com"
                    aria-label="Destination-date check-in email address"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-white/15 bg-[#000000] text-sm text-[#FFFFFF] placeholder:text-[#737373] focus:outline-none focus:border-white/50"
                  />
                )}
              </div>

              {formError && (
                <p className="text-xs font-medium text-[#FFFFFF] border border-white/25 bg-[#141414] rounded-xl px-3.5 py-2.5">
                  {t(formError)}
                </p>
              )}

              {/* Submit Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                {actionModal.type === 'win' && (
                  <button
                    type="button"
                    onClick={() => handleConfirmWin(false)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl border border-white/20 bg-[#141414] hover:bg-white/[0.08] text-xs sm:text-sm font-semibold text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                  >
                    {t('Mark I WON Only')}
                  </button>
                )}

                {actionModal.type === 'fail' && (
                  <button
                    type="button"
                    onClick={() => handleConfirmFail(false)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl border border-white/20 bg-[#141414] hover:bg-white/[0.08] text-xs sm:text-sm font-semibold text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                  >
                    {t('Mark FAILED Only')}
                  </button>
                )}

                {(actionModal.type === 'new_domain' || actionModal.type === 'continue_domain') && (
                  <button
                    type="button"
                    onClick={closeActionModal}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 bg-[#141414] hover:bg-white/[0.08] text-xs sm:text-sm font-semibold text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                  >
                    {t('Cancel')}
                  </button>
                )}

                <button
                  type="submit"
                  id="sector1-modal-submit-btn"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-neutral-200 text-[#000000] font-display font-bold text-xs sm:text-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  {actionModal.type === 'new_domain' && t('Save to Board')}
                  {actionModal.type === 'win' && t('Mark I WON & Continue')}
                  {actionModal.type === 'fail' && t('Mark FAILED & Pin Modified Task')}
                  {actionModal.type === 'continue_domain' && t('Pin to Domain')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
