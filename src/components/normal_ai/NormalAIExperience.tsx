import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  MessageSquare,
  Plus,
  Compass,
  Send,
  Mic,
  MicOff,
  Trash2,
  Menu,
  X,
  Volume2,
  VolumeX,
  ChevronRight,
  LogOut,
  Languages,
  BookOpen,
  Code,
  Heart,
  HelpCircle,
  Copy,
  Check,
  Square,
  Pencil,
  Loader2,
  RefreshCw,
  MoreVertical,
  Image as ImageIcon,
  FileText,
  Paperclip,
  Brain,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NormalAiConversation, NormalAiMessage, ChatAttachment } from '../../types';
import { api } from '../../services/api';
import { mentorVoice } from '../../services/mentorVoice';

interface NormalAIExperienceProps {
  onOpenCommunicationMastery: () => void;
  initialAutoSendPrompt?: string | null;
  onInitialAutoSendConsumed?: () => void;
}

const STARTER_PROMPTS = [
  {
    icon: HelpCircle,
    label: 'Situation Diagnosis',
    text: 'My colleague said "You never listen to my ideas" in a group meeting. How should I respond without escalating?'
  },
  {
    icon: BookOpen,
    label: 'Framework Practice',
    text: 'Can you teach me how to structure an impromptu project status update using the PREP framework?'
  },
  {
    icon: Heart,
    label: 'Assumption Testing',
    text: 'My teammate ignored my message on Slack, so they obviously don’t respect my input. How do I address this?'
  },
  {
    icon: Code,
    label: 'Interview Communication',
    text: 'How should I explain a major project failure in a behavioral interview using the STAR method?'
  }
];

// Parse and strip <FOLLOWUPS>[...]</FOLLOWUPS> cleanly during and after streaming so raw tags never flash
function parseSakshiFollowUps(
  rawContent: string,
  isStreaming: boolean
): { visibleText: string; followUps: string[] } {
  if (!rawContent) {
    return { visibleText: '', followUps: [] };
  }

  let followUps: string[] = [];
  let visibleText = rawContent;

  const fullTagRegex = /```(?:json|xml|html)?\s*<FOLLOWUPS>([\s\S]*?)<\/FOLLOWUPS>\s*```|<FOLLOWUPS>([\s\S]*?)<\/FOLLOWUPS>/i;
  const fullMatch = rawContent.match(fullTagRegex);

  if (fullMatch) {
    const inner = (fullMatch[1] ?? fullMatch[2] ?? '').trim();
    try {
      const parsed = JSON.parse(inner);
      if (Array.isArray(parsed)) {
        followUps = parsed
          .filter((item): item is string => typeof item === 'string')
          .map(item => item.trim())
          .filter(Boolean);
      }
    } catch {
      // Fallback extraction for minor JSON formatting hiccups
      const quoted = Array.from(inner.matchAll(/"([^"\\]*(?:\\.[^"\\]*)*)"/g))
        .map(m => m[1].replace(/\\"/g, '"').trim())
        .filter(Boolean);
      if (quoted.length > 0) {
        followUps = quoted;
      }
    }

    // Deduplicate and cap at exactly 2 chips
    followUps = Array.from(new Set(followUps)).slice(0, 2);
    visibleText = rawContent.replace(
      /\s*(?:```(?:json|xml|html)?\s*)?<FOLLOWUPS>[\s\S]*?<\/FOLLOWUPS>(?:\s*```)?\s*/gi,
      ''
    );
  } else {
    // Strip an in-progress <FOLLOWUPS... block (before </FOLLOWUPS> finishes streaming)
    const openIdx = rawContent.search(/(?:```(?:json|xml|html)?\s*)?<FOLLOWUPS\b/i);
    if (openIdx !== -1) {
      visibleText = rawContent.slice(0, openIdx);
    } else if (isStreaming) {
      // Hide any partial tail prefix of "<FOLLOWUPS>" while streaming chunks arrive
      visibleText = rawContent.replace(
        /\s*<(?:F(?:O(?:L(?:L(?:O(?:W(?:U(?:P(?:S(?:>)?)?)?)?)?)?)?)?)?)?$/i,
        ''
      );
    }
  }

  return {
    visibleText: visibleText.trimEnd(),
    followUps
  };
}

interface SakshiGroundingSource {
  title: string;
  uri: string;
}

interface SakshiUserMemory {
  ongoingChallenges: string[];
  activeDomains: string[];
  emotionalPatterns: string[];
  communicationStyle: string[];
  updatedAt: string;
}

type SakshiMemoryCategory =
  | 'ongoingChallenges'
  | 'activeDomains'
  | 'emotionalPatterns'
  | 'communicationStyle';

const EMPTY_SAKSHI_MEMORY: SakshiUserMemory = {
  ongoingChallenges: [],
  activeDomains: [],
  emotionalPatterns: [],
  communicationStyle: [],
  updatedAt: ''
};

function getSakshiAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('comm_mastery_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

function getLocalIsoDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function stripMarkdownPlain(text: string): string {
  return (text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#+\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractActionableTakeaway(replyText: string, maxLen = 170): string {
  const lines = (replyText || '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  // Prefer an explicit step, action, or practice line when present
  const actionLine = lines.find(l =>
    /^(?:step\s*1|1\.|[-•*]\s*(?:action|practice|try|start|next|today|domain|task))/i.test(l)
  );
  const candidate = stripMarkdownPlain(actionLine || lines.find(l => l.length > 24) || lines[0] || replyText);
  if (candidate.length <= maxLen) return candidate;
  const cut = candidate.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

function readLocalActiveSector1Domains(userId?: string | null): string[] {
  try {
    const scope = userId || 'guest';
    const raw = localStorage.getItem(`infirien_transformation_sector1_v1_${scope}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.notes)) return [];
    return parsed.notes
      .filter((n: any) => n && n.status === 'IN_PROGRESS' && typeof n.task === 'string' && n.task.trim())
      .map((n: any) => n.task.trim().slice(0, 120))
      .slice(0, 6);
  } catch {
    return [];
  }
}

function saveTakeawayToSector1(replyText: string, userId?: string | null): string {
  const scope = userId || 'guest';
  const key = `infirien_transformation_sector1_v1_${scope}`;
  const defaultTimeKey = `infirien_transformation_default_time_v1_${scope}`;

  let store: { nextDomainNumber: number; notes: any[] } = { nextDomainNumber: 1, notes: [] };
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.notes)) {
        store = {
          nextDomainNumber:
            typeof parsed.nextDomainNumber === 'number' && parsed.nextDomainNumber >= 1
              ? parsed.nextDomainNumber
              : parsed.notes.length + 1,
          notes: parsed.notes
        };
      }
    }
  } catch {
    // ignore malformed storage and start fresh
  }

  let destinationTime = '21:00';
  try {
    const savedTime = localStorage.getItem(defaultTimeKey);
    if (savedTime && /^\d{2}:\d{2}$/.test(savedTime)) {
      destinationTime = savedTime;
    }
  } catch {}

  const task = extractActionableTakeaway(replyText, 160);
  const note = {
    id: `s1_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    domainNumber: store.nextDomainNumber,
    attemptNumber: 1,
    task,
    startDate: getLocalIsoDate(0),
    destinationDate: getLocalIsoDate(7),
    destinationTime,
    status: 'IN_PROGRESS',
    createdAt: Date.now()
  };

  store.notes = [note, ...store.notes];
  store.nextDomainNumber += 1;
  localStorage.setItem(key, JSON.stringify(store));
  return task;
}

function saveTakeawayToSector2(replyText: string, userId?: string | null): void {
  const scope = userId || 'guest';
  const key = `infirien_transformation_sector2_v1_${scope}`;
  let existing: any[] = [];
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) existing = parsed;
    }
  } catch {}

  const summary = extractActionableTakeaway(replyText, 220);
  const entry = {
    id: `s2_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    source: 'Sākṣi Reflection',
    principle: summary,
    application: stripMarkdownPlain(replyText).slice(0, 420),
    date: getLocalIsoDate(0),
    createdAt: Date.now()
  };

  localStorage.setItem(key, JSON.stringify([entry, ...existing]));
}

function saveTakeawayToWarlog(replyText: string, userQuestion: string, userId?: string | null): void {
  const scope = userId || 'guest';
  const key = `infirien_transformation_warlog_v1_${scope}`;
  let existing: any[] = [];
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) existing = parsed;
    }
  } catch {}

  const takeaway = extractActionableTakeaway(replyText, 200);
  const title = userQuestion.trim()
    ? userQuestion.trim().slice(0, 90)
    : 'Sākṣi Witness Reflection';
  const record = {
    id: `wl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    date: getLocalIsoDate(0),
    title,
    entry: stripMarkdownPlain(replyText).slice(0, 600),
    takeaway,
    source: 'Sākṣi',
    createdAt: Date.now()
  };

  localStorage.setItem(key, JSON.stringify([record, ...existing]));
}

// Helper to format inline markdown spans (bold, italic, inline code) safely even with partial streaming chunks
function renderFormattedInlineText(text: string): React.ReactNode {
  if (!text) return null;

  // Split by inline code first: `code`
  const codeParts = text.split(/(`[^`]+`)/g);
  return codeParts.map((part, pIdx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={pIdx}
          className="px-1.5 py-0.5 rounded-md bg-zinc-100 text-zinc-900 font-mono text-[11px] sm:text-xs font-semibold border border-zinc-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Split by bold (**bold** or __bold__)
    const boldParts = part.split(/(\*\*[^*]+\*\*|__[^_]+__)/g);
    return (
      <React.Fragment key={pIdx}>
        {boldParts.map((bPart, bIdx) => {
          if (
            (bPart.startsWith('**') && bPart.endsWith('**') && bPart.length >= 4) ||
            (bPart.startsWith('__') && bPart.endsWith('__') && bPart.length >= 4)
          ) {
            const inner = bPart.slice(2, -2);
            return (
              <strong key={bIdx} className="font-semibold text-zinc-950">
                {inner}
              </strong>
            );
          }

          // Split by italic (*italic* or _italic_)
          const italicParts = bPart.split(/(\*[^*]+\*|_[^_]+_)/g);
          return (
            <React.Fragment key={bIdx}>
              {italicParts.map((iPart, iIdx) => {
                if (
                  (iPart.startsWith('*') && iPart.endsWith('*') && iPart.length >= 2) ||
                  (iPart.startsWith('_') && iPart.endsWith('_') && iPart.length >= 2)
                ) {
                  return (
                    <em key={iIdx} className="italic text-zinc-800">
                      {iPart.slice(1, -1)}
                    </em>
                  );
                }
                return iPart;
              })}
            </React.Fragment>
          );
        })}
      </React.Fragment>
    );
  });
}

// Progressive Markdown Renderer Component that handles streaming chunks smoothly
const StreamingMarkdownRenderer: React.FC<{
  content: string;
  isStreaming?: boolean;
}> = React.memo(({ content, isStreaming }) => {
  const [copiedBlockIdx, setCopiedBlockIdx] = useState<number | null>(null);

  const handleCopyCode = (codeText: string, idx: number) => {
    navigator.clipboard.writeText(codeText);
    setCopiedBlockIdx(idx);
    setTimeout(() => setCopiedBlockIdx(null), 2000);
  };

  // Parse raw text into blocks (paragraphs, headers, code blocks, lists, blockquotes)
  const blocks = useMemo(() => {
    if (!content) return [];

    const result: Array<{
      type: 'header' | 'code' | 'list' | 'blockquote' | 'paragraph' | 'diagnosis_heading';
      content: string;
      level?: number;
      language?: string;
      items?: string[];
      listType?: 'ordered' | 'unordered';
    }> = [];

    // Split by code blocks first
    const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;

    const parseNonCodeLines = (textChunk: string) => {
      if (!textChunk.trim()) return;
      const lines = textChunk.split('\n');
      let currentList: { type: 'ordered' | 'unordered'; items: string[] } | null = null;
      let currentParagraph: string[] = [];

      const flushParagraph = () => {
        if (currentParagraph.length > 0) {
          const joined = currentParagraph.join('\n').trim();
          if (joined) {
            result.push({ type: 'paragraph', content: joined });
          }
          currentParagraph = [];
        }
      };

      const flushList = () => {
        if (currentList && currentList.items.length > 0) {
          result.push({
            type: 'list',
            content: '',
            listType: currentList.type,
            items: currentList.items
          });
          currentList = null;
        }
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (!trimmed) {
          flushParagraph();
          flushList();
          continue;
        }

        // Check for diagnosis headers (e.g. "What worked:", "What could improve:", "Why:", "A stronger approach:")
        const diagnosisMatch = trimmed.match(/^(\*{0,2})(What worked|What could improve|Why|A stronger approach|Example response|Key principle|Observation|Dynamic analysis)(\*{0,2}):\s*(.*)$/i);
        if (diagnosisMatch) {
          flushParagraph();
          flushList();
          result.push({
            type: 'diagnosis_heading',
            content: `${diagnosisMatch[2]}: ${diagnosisMatch[4] || ''}`.trim()
          });
          continue;
        }

        // Check for Markdown headers: #, ##, ###
        const headerMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
        if (headerMatch) {
          flushParagraph();
          flushList();
          result.push({
            type: 'header',
            level: headerMatch[1].length,
            content: headerMatch[2]
          });
          continue;
        }

        // Check for Blockquote: >
        if (trimmed.startsWith('>')) {
          flushParagraph();
          flushList();
          result.push({
            type: 'blockquote',
            content: trimmed.replace(/^>\s?/, '')
          });
          continue;
        }

        // Check for Unordered List: -, *, •
        const unorderedMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (unorderedMatch) {
          flushParagraph();
          if (!currentList || currentList.type !== 'unordered') {
            flushList();
            currentList = { type: 'unordered', items: [] };
          }
          currentList.items.push(unorderedMatch[1]);
          continue;
        }

        // Check for Ordered List: 1., 2., etc.
        const orderedMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
        if (orderedMatch) {
          flushParagraph();
          if (!currentList || currentList.type !== 'ordered') {
            flushList();
            currentList = { type: 'ordered', items: [] };
          }
          currentList.items.push(orderedMatch[2]);
          continue;
        }

        // If it's continuing a previous list item with indentation
        if (currentList && (line.startsWith('   ') || line.startsWith('\t'))) {
          currentList.items[currentList.items.length - 1] += ' ' + trimmed;
          continue;
        }

        // Regular line -> accumulate in paragraph
        flushList();
        currentParagraph.push(line);
      }

      flushParagraph();
      flushList();
    };

    while ((match = codeBlockRegex.exec(content)) !== null) {
      const preceding = content.slice(lastIndex, match.index);
      parseNonCodeLines(preceding);

      result.push({
        type: 'code',
        language: match[1] || 'plaintext',
        content: match[2].trimEnd()
      });
      lastIndex = match.index + match[0].length;
    }

    const remaining = content.slice(lastIndex);
    // Check if remaining has an unfinished code block during streaming
    const unclosedCodeMatch = remaining.match(/```([a-zA-Z0-9_-]*)\n?([\s\S]*)$/);
    if (unclosedCodeMatch && isStreaming) {
      const preceding = remaining.slice(0, unclosedCodeMatch.index);
      parseNonCodeLines(preceding);
      result.push({
        type: 'code',
        language: unclosedCodeMatch[1] || 'plaintext',
        content: unclosedCodeMatch[2]
      });
    } else {
      parseNonCodeLines(remaining);
    }

    return result;
  }, [content, isStreaming]);

  if (!content) return null;

  return (
    <div className="space-y-3 leading-relaxed text-zinc-800 break-words">
      {blocks.map((block, idx) => {
        if (block.type === 'diagnosis_heading') {
          const parts = block.content.split(':');
          const title = parts[0];
          const rest = parts.slice(1).join(':').trim();
          const isWorked = /worked/i.test(title);
          const isImprove = /improve/i.test(title);
          const isWhy = /why/i.test(title);
          const isStronger = /stronger/i.test(title);

          return (
            <div key={idx} className="pt-1.5 first:pt-0">
              <div className="flex items-center gap-1.5 font-display font-bold text-xs uppercase tracking-wider mb-1">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    isWorked
                      ? 'bg-emerald-500'
                      : isImprove
                      ? 'bg-amber-500'
                      : isWhy
                      ? 'bg-blue-500'
                      : isStronger
                      ? 'bg-purple-500'
                      : 'bg-zinc-700'
                  }`}
                />
                <span className="text-zinc-900">{title}:</span>
              </div>
              {rest && <p className="text-xs sm:text-sm text-zinc-800">{renderFormattedInlineText(rest)}</p>}
            </div>
          );
        }

        if (block.type === 'header') {
          const levelClass =
            block.level === 1
              ? 'text-base sm:text-lg font-display font-bold text-zinc-950 mt-3 mb-1.5'
              : block.level === 2
              ? 'text-sm sm:text-base font-display font-bold text-zinc-900 mt-2.5 mb-1'
              : 'text-xs sm:text-sm font-display font-semibold text-zinc-900 mt-2 mb-1';
          return (
            <div key={idx} className={levelClass}>
              {renderFormattedInlineText(block.content)}
            </div>
          );
        }

        if (block.type === 'code') {
          const isCopied = copiedBlockIdx === idx;
          return (
            <div
              key={idx}
              className="my-2.5 rounded-xl border border-zinc-200 bg-zinc-900 text-zinc-100 overflow-hidden shadow-2xs font-mono text-xs"
            >
              <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-950 border-b border-zinc-800 text-[11px] text-zinc-400">
                <span className="uppercase font-semibold tracking-wider text-[10px]">{block.language || 'Code'}</span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(block.content, idx)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer text-[10px]"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 overflow-x-auto text-[11px] sm:text-xs leading-relaxed text-zinc-200">
                <code>{block.content}</code>
              </pre>
            </div>
          );
        }

        if (block.type === 'list') {
          if (block.listType === 'ordered') {
            return (
              <ol key={idx} className="space-y-1.5 my-1.5 list-none pl-0">
                {block.items?.map((item, iIdx) => (
                  <li key={iIdx} className="flex items-start gap-2 text-xs sm:text-sm">
                    <span className="shrink-0 w-4 h-4 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-700 text-[10px] font-mono font-bold flex items-center justify-center mt-0.5">
                      {iIdx + 1}
                    </span>
                    <span className="flex-1 text-zinc-800">{renderFormattedInlineText(item)}</span>
                  </li>
                ))}
              </ol>
            );
          }
          return (
            <ul key={idx} className="space-y-1.5 my-1.5 list-none pl-0">
              {block.items?.map((item, iIdx) => (
                <li key={iIdx} className="flex items-start gap-2 text-xs sm:text-sm">
                  <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-zinc-400 mt-2" />
                  <span className="flex-1 text-zinc-800">{renderFormattedInlineText(item)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="pl-3.5 py-1 border-l-2 border-zinc-400 italic text-zinc-700 my-2 text-xs sm:text-sm bg-zinc-50/50 rounded-r-lg"
            >
              {renderFormattedInlineText(block.content)}
            </blockquote>
          );
        }

        // Paragraph
        return (
          <p key={idx} className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap text-zinc-800">
            {renderFormattedInlineText(block.content)}
          </p>
        );
      })}

      {/* Inline streaming cursor indicator */}
      {isStreaming && (
        <span className="inline-block w-1.5 h-3.5 ml-1 bg-zinc-600 animate-pulse align-middle rounded-xs" />
      )}
    </div>
  );
});

export const NormalAIExperience: React.FC<NormalAIExperienceProps> = ({
  onOpenCommunicationMastery,
  initialAutoSendPrompt,
  onInitialAutoSendConsumed
}) => {
  const { user, logout } = useAuth();
  const [conversations, setConversations] = useState<NormalAiConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<NormalAiMessage[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isConversationLoading, setIsConversationLoading] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isVoiceActive, setIsVoiceActive] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [activeLanguage, setActiveLanguage] = useState<string>('Any Language');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editInputText, setEditInputText] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Chat Tools (Image & Files)
  const [isAddMenuOpen, setIsAddMenuOpen] = useState<boolean>(false);
  const [attachedFiles, setAttachedFiles] = useState<ChatAttachment[]>([]);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState<boolean>(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);

  // Fast In-Memory Conversation Cache mapping conversationId -> messages array
  const conversationCacheRef = useRef<Map<string, NormalAiMessage[]>>(new Map());

  // Refs for tracking active conversation selection and asynchronous sequences
  const selectedConvIdRef = useRef<string | null>(null);
  const activeRequestSeqRef = useRef<number>(0);
  const activeStreamControllerRef = useRef<{ convId: string; controller: AbortController } | null>(null);

  // Scroll management refs
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef<boolean>(true);

  // Voice and touch interaction refs
  const recognitionRef = useRef<any>(null);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressTriggeredRef = useRef<boolean>(false);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);

  // Context menu, rename, and deletion state
  const [contextMenuConv, setContextMenuConv] = useState<{
    id: string;
    title: string;
    x?: number;
    y?: number;
  } | null>(null);
  const [convToDelete, setConvToDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [convToRename, setConvToRename] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [renameInputText, setRenameInputText] = useState<string>('');
  const [isRenaming, setIsRenaming] = useState<boolean>(false);
  const [pressingConvId, setPressingConvId] = useState<string | null>(null);

  // Guard to ensure Sākshi AI opening initializes exactly ONE new chat per session
  const hasInitializedRef = useRef<boolean>(false);
  const autoSentPromptRef = useRef<string | null>(null);
  const memoryRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Flagship Sākṣi features: Cross-session memory, web citations, thumbs feedback, 1-tap Transformation actions
  const [sakshiMemory, setSakshiMemory] = useState<SakshiUserMemory>(EMPTY_SAKSHI_MEMORY);
  const [isMemoryModalOpen, setIsMemoryModalOpen] = useState<boolean>(false);
  const [isMemoryLoading, setIsMemoryLoading] = useState<boolean>(false);
  const [isClearingMemory, setIsClearingMemory] = useState<boolean>(false);
  const [messageRatings, setMessageRatings] = useState<Record<string, 'up' | 'down'>>({});
  const [savedActions, setSavedActions] = useState<
    Record<string, { sector1?: boolean; sector2?: boolean; warlog?: boolean }>
  >({});
  const [groundingSourcesByMsgId, setGroundingSourcesByMsgId] = useState<
    Record<string, SakshiGroundingSource[]>
  >({});

  const totalMemoryCount = useMemo(() => {
    return (
      sakshiMemory.ongoingChallenges.length +
      sakshiMemory.activeDomains.length +
      sakshiMemory.emotionalPatterns.length +
      sakshiMemory.communicationStyle.length
    );
  }, [sakshiMemory]);

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => {
      setToastMessage(prev => (prev === text ? null : prev));
    }, 2200);
  };

  const persistLocalMemoryCache = useCallback(
    (mem: SakshiUserMemory) => {
      try {
        const scope = user?.id || 'guest';
        localStorage.setItem(`sakshi_long_term_memory_v1_${scope}`, JSON.stringify(mem));
      } catch {}
    },
    [user?.id]
  );

  const fetchSakshiMemory = useCallback(async () => {
    try {
      setIsMemoryLoading(true);
      const res = await fetch('/api/sakshi/memory', {
        method: 'GET',
        headers: getSakshiAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.memory) {
          setSakshiMemory(data.memory);
          persistLocalMemoryCache(data.memory);
        }
      }
    } catch {
      // Keep local cache silently on network hiccup
    } finally {
      setIsMemoryLoading(false);
    }
  }, [persistLocalMemoryCache]);

  // Hydrate Sākṣi cross-session memory, sync active Sector 1 domains, and load message ratings
  useEffect(() => {
    const scope = user?.id || 'guest';
    try {
      const cachedMem = localStorage.getItem(`sakshi_long_term_memory_v1_${scope}`);
      if (cachedMem) {
        const parsed = JSON.parse(cachedMem);
        if (parsed && typeof parsed === 'object') {
          setSakshiMemory({
            ongoingChallenges: Array.isArray(parsed.ongoingChallenges) ? parsed.ongoingChallenges : [],
            activeDomains: Array.isArray(parsed.activeDomains) ? parsed.activeDomains : [],
            emotionalPatterns: Array.isArray(parsed.emotionalPatterns) ? parsed.emotionalPatterns : [],
            communicationStyle: Array.isArray(parsed.communicationStyle) ? parsed.communicationStyle : [],
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : ''
          });
        }
      }
      const cachedRatings = localStorage.getItem(`sakshi_msg_ratings_v1_${scope}`);
      if (cachedRatings) {
        const parsedRatings = JSON.parse(cachedRatings);
        if (parsedRatings && typeof parsedRatings === 'object') {
          setMessageRatings(parsedRatings);
        }
      }
    } catch {}

    const syncInitialMemory = async () => {
      const activeDomains = readLocalActiveSector1Domains(user?.id);
      if (activeDomains.length > 0) {
        try {
          const res = await fetch('/api/sakshi/memory/sync', {
            method: 'POST',
            headers: getSakshiAuthHeaders(),
            body: JSON.stringify({ activeDomains })
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.memory) {
              setSakshiMemory(data.memory);
              persistLocalMemoryCache(data.memory);
              return;
            }
          }
        } catch {}
      }
      await fetchSakshiMemory();
    };

    void syncInitialMemory();

    return () => {
      if (memoryRefreshTimerRef.current) {
        clearTimeout(memoryRefreshTimerRef.current);
      }
    };
  }, [user?.id, fetchSakshiMemory, persistLocalMemoryCache]);

  const handleDeleteMemoryItem = async (category: SakshiMemoryCategory, index: number) => {
    try {
      const res = await fetch('/api/sakshi/memory', {
        method: 'DELETE',
        headers: getSakshiAuthHeaders(),
        body: JSON.stringify({ category, index })
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.memory) {
          setSakshiMemory(data.memory);
          persistLocalMemoryCache(data.memory);
        }
        showToast('Memory item removed');
      }
    } catch {
      showToast('Could not update memory right now');
    }
  };

  const handleClearAllMemory = async () => {
    if (isClearingMemory) return;
    setIsClearingMemory(true);
    try {
      const res = await fetch('/api/sakshi/memory', {
        method: 'DELETE',
        headers: getSakshiAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        const cleared = data?.memory || EMPTY_SAKSHI_MEMORY;
        setSakshiMemory(cleared);
        persistLocalMemoryCache(cleared);
        showToast('Sākṣi memory cleared');
      }
    } catch {
      showToast('Could not clear memory right now');
    } finally {
      setIsClearingMemory(false);
    }
  };

  const handleRateMessage = async (msgId: string, rating: 'up' | 'down') => {
    const scope = user?.id || 'guest';
    setMessageRatings(prev => {
      const next = { ...prev, [msgId]: rating };
      try {
        localStorage.setItem(`sakshi_msg_ratings_v1_${scope}`, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (rating === 'up') {
      showToast('Marked as helpful');
    } else {
      showToast('Feedback saved — tap "Regenerate Deeper" for more depth');
    }

    try {
      await fetch('/api/sakshi/feedback', {
        method: 'POST',
        headers: getSakshiAuthHeaders(),
        body: JSON.stringify({
          conversationId: selectedConvIdRef.current || activeConversationId || '',
          messageId: msgId,
          rating
        })
      });
    } catch {}
  };

  const handleSaveToTransformation = async (
    target: 'sector1' | 'sector2' | 'warlog',
    msg: NormalAiMessage,
    msgIndex: number,
    visibleText: string
  ) => {
    if (!visibleText.trim()) return;
    // Find nearest preceding user message as context for WARLOG title
    let precedingQuestion = '';
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i]?.role === 'user' && messages[i]?.content) {
        precedingQuestion = messages[i].content;
        break;
      }
    }

    try {
      if (target === 'sector1') {
        const savedTask = saveTakeawayToSector1(visibleText, user?.id);
        setSavedActions(prev => ({
          ...prev,
          [msg.id]: { ...prev[msg.id], sector1: true }
        }));
        showToast('Added to Transformation Sector 1');
        // Sync new Sector 1 domain into Sākṣi's cross-session memory
        fetch('/api/sakshi/memory/sync', {
          method: 'POST',
          headers: getSakshiAuthHeaders(),
          body: JSON.stringify({ activeDomains: [savedTask] })
        })
          .then(r => (r.ok ? r.json() : null))
          .then(data => {
            if (data?.memory) {
              setSakshiMemory(data.memory);
              persistLocalMemoryCache(data.memory);
            }
          })
          .catch(() => {});
      } else if (target === 'sector2') {
        saveTakeawayToSector2(visibleText, user?.id);
        setSavedActions(prev => ({
          ...prev,
          [msg.id]: { ...prev[msg.id], sector2: true }
        }));
        showToast('Saved reflection to Sector 2');
      } else {
        saveTakeawayToWarlog(visibleText, precedingQuestion, user?.id);
        setSavedActions(prev => ({
          ...prev,
          [msg.id]: { ...prev[msg.id], warlog: true }
        }));
        showToast('Logged directly to WARLOG');
      }
    } catch {
      showToast('Could not save to Transformation storage');
    }
  };

  const handleRegenerateDeeper = (assistantIndex: number) => {
    if (isLoading) return;
    let userMsgIndex = -1;
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i]?.role === 'user') {
        userMsgIndex = i;
        break;
      }
    }
    if (userMsgIndex === -1) return;
    const targetUserMsg = messages[userMsgIndex];
    showToast('Regenerating with deeper psychological & philosophical clarity...');
    void handleSendMessage(targetUserMsg.content, targetUserMsg.id, {
      editMessageIndex: userMsgIndex,
      editAttachments: targetUserMsg.attachments,
      extraContext: { frameworkName: 'SAKSHI_DEEPER_MODE' }
    });
  };

  // Close Add Menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setIsAddMenuOpen(false);
      }
    };
    if (isAddMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isAddMenuOpen]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast('Image size exceeds 15MB limit');
      return;
    }
    setIsUploadingAttachment(true);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const newAtt: ChatAttachment = {
        id: `img-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: file.name,
        type: 'image',
        mimeType: file.type || 'image/jpeg',
        size: file.size,
        dataUrl
      };
      setAttachedFiles(prev => [...prev, newAtt]);
      setIsUploadingAttachment(false);
      setIsAddMenuOpen(false);
      showToast(`Attached image: ${file.name}`);
    };
    reader.onerror = () => {
      setIsUploadingAttachment(false);
      showToast('Failed to read image');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDocumentSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      showToast('File size exceeds 20MB limit');
      return;
    }
    setIsUploadingAttachment(true);
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const newAtt: ChatAttachment = {
          id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          name: file.name,
          type: 'file',
          mimeType: 'application/pdf',
          size: file.size,
          dataUrl
        };
        setAttachedFiles(prev => [...prev, newAtt]);
        setIsUploadingAttachment(false);
        setIsAddMenuOpen(false);
        showToast(`Attached document: ${file.name}`);
      };
      reader.onerror = () => {
        setIsUploadingAttachment(false);
        showToast('Failed to read document');
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const text = reader.result as string;
        const newAtt: ChatAttachment = {
          id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          name: file.name,
          type: 'file',
          mimeType: file.type || 'text/plain',
          size: file.size,
          textSnippet: text
        };
        setAttachedFiles(prev => [...prev, newAtt]);
        setIsUploadingAttachment(false);
        setIsAddMenuOpen(false);
        showToast(`Attached file: ${file.name}`);
      };
      reader.onerror = () => {
        setIsUploadingAttachment(false);
        showToast('Failed to read file');
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const removeAttachment = (attId: string) => {
    setAttachedFiles(prev => prev.filter(a => a.id !== attId));
  };

  // Check scroll position to determine if user is reading near bottom
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    // Consider near bottom if within 140px of bottom
    isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 140;
  }, []);

  // Smooth autoscroll only if near bottom
  const scrollToBottomIfNeeded = useCallback((force = false) => {
    if (messagesEndRef.current && (force || isNearBottomRef.current)) {
      messagesEndRef.current.scrollIntoView({ behavior: force ? 'auto' : 'smooth' });
    }
  }, []);

  // Initial load on mount: Opening Sākshi AI ALWAYS opens a NEW CHAT
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const boot = async () => {
      await initNewChatSession();
      const promptToSend = initialAutoSendPrompt?.trim();
      if (promptToSend && autoSentPromptRef.current !== promptToSend) {
        autoSentPromptRef.current = promptToSend;
        onInitialAutoSendConsumed?.();
        setInputText('');
        handleSendMessage(promptToSend);
      }
    };
    boot();

    return () => {
      if (activeStreamControllerRef.current) {
        activeStreamControllerRef.current.controller.abort();
      }
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  // Scroll to bottom when messages change or loading starts
  useEffect(() => {
    scrollToBottomIfNeeded();
  }, [messages, isLoading, scrollToBottomIfNeeded]);

  const initNewChatSession = async () => {
    // 1. Immediately create and open a brand new chat for this opening
    try {
      const newConv = await api.createConversation('New Chat');
      conversationCacheRef.current.set(newConv.id, []);
      selectedConvIdRef.current = newConv.id;
      setActiveConversationId(newConv.id);
      setMessages([]);
      setIsConversationLoading(false);

      // 2. Load existing conversations in background without auto-opening old chat
      const list = await api.getConversations();
      // Keep new conversation at top, followed by existing history
      setConversations([newConv, ...list.filter(c => c.id !== newConv.id)]);
    } catch (err: any) {
      if (err?.status === 401) return;
      console.warn('Could not initialize new chat session:', err?.message || err);
      // Fallback: local optimistic new chat
      const fallbackId = `conv-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const fallbackConv: NormalAiConversation = {
        id: fallbackId,
        userId: user?.id || 'guest',
        title: 'New Chat',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      conversationCacheRef.current.set(fallbackId, []);
      selectedConvIdRef.current = fallbackId;
      setActiveConversationId(fallbackId);
      setMessages([]);
      setConversations([fallbackConv]);
      setIsConversationLoading(false);
    }
  };

  // Immediate conversation switching with zero flash and silent background sync
  const selectConversation = useCallback((convId: string) => {
    // If selecting active conversation, just close sidebar on mobile
    if (selectedConvIdRef.current === convId && activeConversationId === convId) {
      setIsSidebarOpen(false);
      return;
    }

    const seq = ++activeRequestSeqRef.current;
    selectedConvIdRef.current = convId;
    setActiveConversationId(convId);
    setEditingMessageId(null);
    setIsSidebarOpen(false);

    // 1. Immediate UI update from in-memory cache if available (0ms latency!)
    const cachedMessages = conversationCacheRef.current.get(convId);
    if (cachedMessages !== undefined) {
      setMessages(cachedMessages);
      setIsConversationLoading(false);
      // Ensure scroll is at bottom for selected conversation
      setTimeout(() => scrollToBottomIfNeeded(true), 10);
    } else {
      // First time loading this conversation - minimal loading state
      setMessages([]);
      setIsConversationLoading(true);
    }

    // 2. Silent background synchronization
    api.getConversation(convId)
      .then(data => {
        const serverMessages = data.messages || [];
        // Update cache
        conversationCacheRef.current.set(convId, serverMessages);

        // Guard against stale async responses: only update state if user is STILL on this conversation
        if (seq === activeRequestSeqRef.current && selectedConvIdRef.current === convId) {
          setIsConversationLoading(false);
          setMessages(prev => {
            // If active streaming is occurring in this conversation, keep local in-flight stream state
            if (activeStreamControllerRef.current?.convId === convId && isLoading) {
              return prev;
            }
            return serverMessages;
          });
          setTimeout(() => scrollToBottomIfNeeded(true), 10);
        }
      })
      .catch(err => {
        if (err?.status === 401) return;
        console.warn('Could not sync conversation in background:', err?.message || err);
        if (seq === activeRequestSeqRef.current && selectedConvIdRef.current === convId) {
          setIsConversationLoading(false);
          if (cachedMessages === undefined) {
            showToast('Could not load conversation');
          }
        }
      });
  }, [activeConversationId, isLoading, scrollToBottomIfNeeded]);

  const createNewConversation = async () => {
    // Stop any in-flight stream
    if (activeStreamControllerRef.current) {
      activeStreamControllerRef.current.controller.abort();
      activeStreamControllerRef.current = null;
    }
    setIsLoading(false);
    setInputText('');
    setEditingMessageId(null);
    setIsSidebarOpen(false);

    const seq = ++activeRequestSeqRef.current;
    try {
      const newConv = await api.createConversation('New Chat');
      conversationCacheRef.current.set(newConv.id, []);
      setConversations(prev => [newConv, ...prev.filter(c => c.id !== newConv.id)]);
      selectedConvIdRef.current = newConv.id;
      setActiveConversationId(newConv.id);
      setMessages([]);
      setIsConversationLoading(false);
    } catch (err) {
      console.error('Failed to create conversation:', err);
      showToast('Failed to start new conversation');
    }
  };

  const handleConfirmRenameConversation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!convToRename) return;
    const targetId = convToRename.id;
    const cleanTitle = renameInputText.trim();
    if (!cleanTitle) return;

    // Optimistically update conversation title in state immediately
    setConversations(prev =>
      prev.map(c => (c.id === targetId ? { ...c, title: cleanTitle } : c))
    );
    setConvToRename(null);
    setIsRenaming(true);

    try {
      const updated = await api.renameConversation(targetId, cleanTitle);
      setConversations(prev =>
        prev.map(c => (c.id === targetId ? { ...c, title: updated.title } : c))
      );
      showToast('Conversation renamed');
    } catch (err) {
      console.error('Failed to rename conversation:', err);
      showToast('Failed to rename conversation');
      // Revert from server on failure
      try {
        const freshList = await api.getConversations();
        setConversations(freshList);
      } catch (_) {}
    } finally {
      setIsRenaming(false);
    }
  };

  const handleConfirmDeleteConversation = async () => {
    if (!convToDelete) return;
    const convId = convToDelete.id;
    const isDeletingActive = selectedConvIdRef.current === convId;

    setConvToDelete(null);
    setContextMenuConv(null);

    // If active conversation is being deleted, abort stream immediately
    if (isDeletingActive) {
      if (activeStreamControllerRef.current) {
        activeStreamControllerRef.current.controller.abort();
        activeStreamControllerRef.current = null;
      }
      setIsLoading(false);
      setMessages([]);
    }

    // Delete from cache immediately
    conversationCacheRef.current.delete(convId);

    try {
      await api.deleteConversation(convId);
      const remaining = conversations.filter(c => c.id !== convId);
      setConversations(remaining);

      if (isDeletingActive) {
        if (remaining.length > 0) {
          selectConversation(remaining[0].id);
        } else {
          await createNewConversation();
        }
      }
      showToast('Conversation deleted');
    } catch (err) {
      console.error('Failed to delete conversation:', err);
      showToast('Failed to delete conversation');
      try {
        const freshList = await api.getConversations();
        setConversations(freshList);
      } catch (_) {}
    }
  };

  const handleTouchStartConv = (conv: NormalAiConversation, e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    isLongPressTriggeredRef.current = false;
    setPressingConvId(conv.id);

    longPressTimerRef.current = setTimeout(() => {
      isLongPressTriggeredRef.current = true;
      setPressingConvId(null);
      if (navigator.vibrate) {
        try { navigator.vibrate(40); } catch (_) {}
      }
      setContextMenuConv({
        id: conv.id,
        title: conv.title || 'New Conversation'
      });
    }, 550);
  };

  const handleTouchMoveConv = (e: React.TouchEvent) => {
    if (!touchStartPosRef.current) return;
    const touch = e.touches[0];
    const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
    const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);
    if (dx > 10 || dy > 10) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      setPressingConvId(null);
    }
  };

  const handleTouchEndConv = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setPressingConvId(null);
  };

  const handleContextMenuConv = (e: React.MouseEvent, conv: NormalAiConversation) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenuConv({
      id: conv.id,
      title: conv.title || 'New Conversation',
      x: e.clientX,
      y: e.clientY
    });
  };

  const handleStartEdit = (msg: NormalAiMessage, index?: number) => {
    if (isLoading) return;
    const editKey = msg.id || (index !== undefined ? `idx-${index}` : '');
    if (!editKey) return;
    setEditingMessageId(editKey);
    setEditInputText(msg.content || '');
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditInputText('');
  };

  const handleSaveEdit = (msg: NormalAiMessage, msgIndex: number) => {
    const trimmed = editInputText.trim();
    if (!trimmed || isLoading) return;
    setEditingMessageId(null);
    setEditInputText('');
    void handleSendMessage(trimmed, msg.id, {
      editMessageIndex: msgIndex,
      editAttachments: msg.attachments
    });
  };

  // Real Token-by-Token Streaming Message Sender
  const handleSendMessage = async (
    customText?: string,
    editMessageId?: string,
    editMeta?: { editMessageIndex?: number; editAttachments?: ChatAttachment[]; extraContext?: any }
  ) => {
    const isEditSubmit = editMessageId !== undefined || editMeta?.editMessageIndex !== undefined;
    const rawText = customText !== undefined ? customText : inputText;
    const textToSend = isEditSubmit ? rawText.trim() : rawText;
    const attachmentsToSend = isEditSubmit
      ? [...(editMeta?.editAttachments || [])]
      : [...attachedFiles];

    if ((!textToSend.trim() && attachmentsToSend.length === 0) || isLoading) return;

    if (customText === undefined) {
      setInputText('');
      setAttachedFiles([]);
    }

    if (isEditSubmit) {
      setEditingMessageId(null);
      setEditInputText('');
    }

    let targetConvId = selectedConvIdRef.current || activeConversationId;
    if (!targetConvId) {
      const newConv = await api.createConversation();
      conversationCacheRef.current.set(newConv.id, []);
      setConversations(prev => [newConv, ...prev]);
      targetConvId = newConv.id;
      selectedConvIdRef.current = targetConvId;
      setActiveConversationId(targetConvId);
    }

    // Resolve current conversation messages reliably (never let an empty cache array shadow active state)
    const cachedList = conversationCacheRef.current.get(targetConvId);
    let baseMessages: NormalAiMessage[] =
      cachedList && cachedList.length > 0
        ? cachedList
        : selectedConvIdRef.current === targetConvId
        ? messages
        : [];

    // If editing an existing user message, truncate that message and all subsequent messages
    if (isEditSubmit) {
      let targetIdx = editMessageId ? baseMessages.findIndex(m => m.id === editMessageId) : -1;
      if (
        targetIdx === -1 &&
        editMeta?.editMessageIndex !== undefined &&
        editMeta.editMessageIndex >= 0 &&
        editMeta.editMessageIndex < baseMessages.length
      ) {
        targetIdx = editMeta.editMessageIndex;
      }
      if (targetIdx !== -1) {
        baseMessages = baseMessages.slice(0, targetIdx);
        conversationCacheRef.current.set(targetConvId, baseMessages);
        if (selectedConvIdRef.current === targetConvId) {
          setMessages(baseMessages);
        }
      }
    }

    // 1. Optimistic User Message
    const tempUserMsgId = `temp-u-${Date.now()}`;
    const tempUserMsg: NormalAiMessage = {
      id: tempUserMsgId,
      conversationId: targetConvId,
      role: 'user',
      content: textToSend || (attachmentsToSend.length > 0 ? `[Shared ${attachmentsToSend.map(a => a.name).join(', ')}]` : ''),
      attachments: attachmentsToSend.length > 0 ? attachmentsToSend : undefined,
      createdAt: new Date().toISOString()
    };

    // 2. Empty Assistant Message created immediately
    const tempAssistantMsgId = `temp-a-${Date.now()}`;
    const tempAssistantMsg: NormalAiMessage = {
      id: tempAssistantMsgId,
      conversationId: targetConvId,
      role: 'model',
      content: '',
      createdAt: new Date().toISOString()
    };

    // Append to cache & state immediately
    const updatedWithOptimistic = [...baseMessages, tempUserMsg, tempAssistantMsg];
    conversationCacheRef.current.set(targetConvId, updatedWithOptimistic);

    if (selectedConvIdRef.current === targetConvId) {
      setMessages(updatedWithOptimistic);
      // Force auto-scroll when user sends a message
      isNearBottomRef.current = true;
      setTimeout(() => scrollToBottomIfNeeded(true), 10);
    }

    setIsLoading(true);
    setEditingMessageId(null);

    const controller = new AbortController();
    activeStreamControllerRef.current = { convId: targetConvId, controller };

    let accumulatedAssistantText = '';
    const currentConvId = targetConvId;
    const t0UserSent = Date.now();
    let t5FirstDeltaTime: number | null = null;

    try {
      await api.streamNormalAIMessage(
        currentConvId,
        {
          message: textToSend || 'Please review the attached content.',
          editMessageId,
          attachments: attachmentsToSend.length > 0 ? attachmentsToSend : undefined,
          ...(editMeta?.extraContext ? { context: editMeta.extraContext } : {})
        },
        {
          onStart: (data) => {
            if (controller.signal.aborted) return;
            // Update cache
            const cached = conversationCacheRef.current.get(currentConvId) || [];
            let updated = cached;
            if (data.removedMessageIds && data.removedMessageIds.length > 0) {
              updated = updated.filter(m => !data.removedMessageIds!.includes(m.id));
            }
            updated = updated.map(m => (m.id === tempUserMsgId ? data.userMessage : m));
            conversationCacheRef.current.set(currentConvId, updated);

            // Update displayed messages only if this conversation is active
            if (selectedConvIdRef.current === currentConvId) {
              setMessages(updated);
            }
          },
          onDelta: (chunkText: string) => {
            if (controller.signal.aborted) return;
            if (t5FirstDeltaTime === null) {
              t5FirstDeltaTime = Date.now();
            }
            accumulatedAssistantText += chunkText;

            // Update in-memory cache for target conversation
            const cached = conversationCacheRef.current.get(currentConvId) || [];
            const updated = cached.map(m =>
              m.id === tempAssistantMsgId
                ? { ...m, content: accumulatedAssistantText }
                : m
            );
            conversationCacheRef.current.set(currentConvId, updated);

            // Update state ONLY if user is currently looking at this conversation
            if (selectedConvIdRef.current === currentConvId) {
              setMessages(updated);
              scrollToBottomIfNeeded();
            }
          },
          onDone: (data) => {
            if (controller.signal.aborted) return;
            const t7ResponseDisplayed = Date.now();
            const serverTiming = (data as any)?.timing;
            if (serverTiming) {
              const T0 = serverTiming.T0 || t0UserSent;
              const T1 = serverTiming.T1;
              const T2 = serverTiming.T2;
              const T3 = serverTiming.T3;
              const T4 = serverTiming.T4;
              const T5 = t5FirstDeltaTime || t7ResponseDisplayed;
              const T6 = serverTiming.T6;
              const T7 = t7ResponseDisplayed;

              const ttft = (T3 && T2) ? (T3 - T2) : undefined;
              const serverLatency = (T4 && T3) ? (T4 - T3) : undefined;
              const clientLatency = (T5 && T4) ? (T5 - T4) : undefined;
              const totalGenTime = (T6 && T2) ? (T6 - T2) : undefined;
              const totalUserVisibleLatency = T5 - T0;

              console.log('[Sākshi AI Diagnostic Timing Breakdown]', {
                modelUsed: serverTiming.modelUsed,
                TTFT_ms: ttft,
                serverStreamingLatency_ms: serverLatency,
                clientStreamingLatency_ms: clientLatency,
                totalGenerationTime_ms: totalGenTime,
                totalUserVisibleLatency_ms: totalUserVisibleLatency,
                timestamps: {
                  T0_userSend: T0,
                  T1_serverRecv: T1,
                  T2_geminiReq: T2,
                  T3_geminiFirstChunk: T3,
                  T4_serverSseWrite: T4,
                  T5_browserFirstChunk: T5,
                  T6_geminiLastChunk: T6,
                  T7_uiComplete: T7
                }
              });
            }

            const cached = conversationCacheRef.current.get(currentConvId) || [];
            const updated = cached.map(m =>
              m.id === tempAssistantMsgId ? data.assistantMessage : m
            );
            conversationCacheRef.current.set(currentConvId, updated);

            if (selectedConvIdRef.current === currentConvId) {
              setMessages(updated);
            }

            if (data.conversation?.title) {
              setConversations(prev =>
                prev.map(c =>
                  c.id === currentConvId ? { ...c, title: data.conversation.title } : c
                )
              );
            }

            if (data.switchedLanguage) {
              setActiveLanguage(data.switchedLanguage);
            }

            const doneSources =
              (data as any)?.groundingSources ||
              (data.assistantMessage as any)?.groundingSources;
            if (Array.isArray(doneSources) && doneSources.length > 0 && data.assistantMessage?.id) {
              setGroundingSourcesByMsgId(prev => ({
                ...prev,
                [data.assistantMessage.id]: doneSources
              }));
            }

            // Refresh cross-session memory shortly after background extraction completes
            if (memoryRefreshTimerRef.current) {
              clearTimeout(memoryRefreshTimerRef.current);
            }
            memoryRefreshTimerRef.current = setTimeout(() => {
              void fetchSakshiMemory();
            }, 2200);

            if (isVoiceActive && data.assistantMessage?.content) {
              const { visibleText } = parseSakshiFollowUps(data.assistantMessage.content, false);
              if (visibleText) {
                mentorVoice.speakNatural(visibleText);
              }
            }
          },
          onError: (err) => {
            if (controller.signal.aborted || (err as any)?.name === 'AbortError') return;
            // If text was already received, preserve it
            if (accumulatedAssistantText.trim()) {
              const cached = conversationCacheRef.current.get(currentConvId) || [];
              const updated = cached.map(m =>
                m.id === tempAssistantMsgId
                  ? { ...m, content: accumulatedAssistantText }
                  : m
              );
              conversationCacheRef.current.set(currentConvId, updated);

              if (selectedConvIdRef.current === currentConvId) {
                setMessages(updated);
              }
            }
          }
        },
        controller.signal
      );
    } catch (err: any) {
      const isAborted =
        controller.signal.aborted ||
        err?.name === 'AbortError' ||
        (typeof err?.message === 'string' && err.message.toLowerCase().includes('abort'));

      if (isAborted) {
        // User clicked Stop or switched conversation
        const cached = conversationCacheRef.current.get(currentConvId) || [];
        const updated = !accumulatedAssistantText.trim()
          ? cached.filter(m => m.id !== tempAssistantMsgId)
          : cached.map(m =>
              m.id === tempAssistantMsgId
                ? { ...m, content: accumulatedAssistantText }
                : m
            );
        conversationCacheRef.current.set(currentConvId, updated);

        if (selectedConvIdRef.current === currentConvId) {
          setMessages(updated);
        }
        return;
      }

      const userFriendlyMsg = (err?.message && !err.message.includes('HTTP error') && !err.message.includes('status:') && !err.message.includes('fetch'))
        ? err.message
        : 'I had trouble connecting for a moment. Please ask again or check your network.';

      const cached = conversationCacheRef.current.get(currentConvId) || [];
      const updated = cached.map(m =>
        m.id === tempAssistantMsgId
          ? { ...m, content: accumulatedAssistantText || userFriendlyMsg }
          : m
      );
      conversationCacheRef.current.set(currentConvId, updated);

      if (selectedConvIdRef.current === currentConvId) {
        setMessages(updated);
      }
      showToast('Could not reach Sākshi. Please try again.');
    } finally {
      if (activeStreamControllerRef.current?.controller === controller) {
        activeStreamControllerRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const handleStopGeneration = () => {
    if (activeStreamControllerRef.current) {
      activeStreamControllerRef.current.controller.abort();
      activeStreamControllerRef.current = null;
    }
    setIsLoading(false);
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    showToast('Copied to clipboard!');
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const toggleSpeechRecognition = () => {
    if (isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please type your message.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang =
        activeLanguage.includes('Telugu')
          ? 'te-IN'
          : activeLanguage.includes('Hindi')
          ? 'hi-IN'
          : 'en-US';

      recognition.onstart = () => setIsRecording(true);
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((res: any) => res[0].transcript)
          .join('');
        setInputText(transcript);
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsRecording(false);
    }
  };

  const activeConv = conversations.find(c => c.id === activeConversationId);

  return (
    <div className="flex h-screen w-full bg-[#f8f9fa] text-zinc-900 antialiased overflow-hidden font-sans">
      {/* SIDEBAR NAVIGATION */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 sm:w-80 bg-zinc-50 border-r border-zinc-200 flex flex-col justify-between transition-transform duration-300 md:static md:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Header & New Conversation */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-zinc-900 flex items-center justify-center text-white font-display font-bold text-xs shadow-xs">
                S
              </div>
              <div>
                <h1 className="text-sm font-display font-bold text-zinc-900">
                  Sākshi
                </h1>
                <p className="text-[10px] text-zinc-500 font-mono">Conversational AI Mentor</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200 md:hidden"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* New Conversation Button */}
          <button
            type="button"
            onClick={createNewConversation}
            className="w-full py-2.5 px-3.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-200/80 transition-all font-medium text-xs flex items-center justify-center gap-2 shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4 text-zinc-600" />
            <span>New Conversation</span>
          </button>
        </div>

        {/* Conversations History List */}
        <div className="flex-1 overflow-y-auto px-3 py-1 space-y-1">
          <div className="px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            Recent Conversations
          </div>
          {conversations.map(conv => {
            const isActive = conv.id === activeConversationId;
            const isPressing = pressingConvId === conv.id;
            const isMenuOpen = contextMenuConv?.id === conv.id;
            return (
              <div
                key={conv.id}
                onClick={() => {
                  if (!isLongPressTriggeredRef.current) {
                    selectConversation(conv.id);
                  }
                }}
                onContextMenu={e => handleContextMenuConv(e, conv)}
                onTouchStart={e => handleTouchStartConv(conv, e)}
                onTouchMove={handleTouchMoveConv}
                onTouchEnd={handleTouchEndConv}
                onTouchCancel={handleTouchEndConv}
                className={`group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer select-none transition-all duration-150 active:scale-[0.98] ${
                  isPressing
                    ? 'scale-[0.97] bg-zinc-200/90 ring-1 ring-zinc-300'
                    : isMenuOpen
                    ? 'bg-zinc-100 ring-1 ring-zinc-300'
                    : isActive
                    ? 'bg-white text-zinc-950 font-semibold shadow-2xs border border-zinc-200'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
                title="Click to open · Long-press or right-click for options"
              >
                <div className="flex items-center gap-2.5 truncate flex-1 min-w-0">
                  <MessageSquare
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      isActive ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-600'
                    }`}
                  />
                  <span className="truncate">{conv.title || 'New Chat'}</span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0 ml-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      setContextMenuConv({
                        id: conv.id,
                        title: conv.title || 'New Chat',
                        x: Math.max(10, rect.left - 130),
                        y: rect.bottom + 4
                      });
                    }}
                    className="p-1 rounded-md text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/80 transition-all cursor-pointer opacity-70 group-hover:opacity-100 focus:opacity-100"
                    title="Conversation options (Rename / Delete)"
                    aria-label="Conversation options"
                  >
                    <MoreVertical className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dedicated Communication Mastery World Portal */}
        <div className="p-3 border-t border-zinc-200 space-y-2 bg-white">
          <button
            type="button"
            onClick={onOpenCommunicationMastery}
            className="w-full text-left p-3 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 transition-all group cursor-pointer shadow-2xs"
          >
            <div className="flex items-center justify-between mb-0.5">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-zinc-800" />
                <span className="text-xs font-display font-bold text-zinc-900">
                  Infirien
                </span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <p className="text-[11px] text-zinc-500 leading-tight">
              Pause. See Clearly. Respond. · 75 Levels
            </p>
          </button>

          {/* User Account Bar */}
          <div className="pt-1 flex items-center justify-between text-xs text-zinc-600 px-1">
            <div className="flex items-center gap-2 truncate">
              <div className="w-6 h-6 rounded-md bg-zinc-200 text-zinc-800 text-[10px] font-bold flex items-center justify-center">
                {user?.displayName?.[0]?.toUpperCase() || 'U'}
              </div>
              <span className="truncate text-zinc-800 font-medium text-xs">
                {user?.displayName || 'Learner'}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="p-1.5 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONVERSATIONAL CHAT AREA */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-white relative">
        {/* Top Header */}
        <header className="h-14 px-4 sm:px-6 border-b border-zinc-200 bg-white/95 backdrop-blur-xs flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 md:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-sm font-display font-bold text-zinc-900 truncate max-w-[200px] sm:max-w-md">
                {activeConv?.title || 'New Conversation'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language status chip */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-[11px] text-zinc-700 font-medium">
              <Languages className="w-3 h-3 text-zinc-500" />
              <span>{activeLanguage}</span>
            </div>

            {/* Sākṣi Cross-Session Memory button */}
            <button
              type="button"
              onClick={() => {
                setIsMemoryModalOpen(true);
                void fetchSakshiMemory();
              }}
              className="px-2.5 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 hover:text-zinc-950 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-medium"
              title="View or clear what Sākṣi remembers across conversations"
            >
              <Brain className="w-3.5 h-3.5 text-zinc-600" />
              <span className="hidden sm:inline">Memory</span>
              {totalMemoryCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-zinc-900 text-white text-[10px] font-mono leading-tight">
                  {totalMemoryCount}
                </span>
              )}
            </button>

            {/* Voice toggle */}
            <button
              type="button"
              onClick={() => {
                if (isVoiceActive) {
                  mentorVoice.stop();
                }
                setIsVoiceActive(prev => !prev);
              }}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isVoiceActive
                  ? 'bg-zinc-900 border-zinc-900 text-white'
                  : 'bg-white border-zinc-200 text-zinc-600 hover:text-zinc-900'
              }`}
              title={isVoiceActive ? 'Voice output enabled' : 'Voice output muted'}
            >
              {isVoiceActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Direct Infirien Journey button in header */}
            <button
              type="button"
              onClick={onOpenCommunicationMastery}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-display font-medium text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Infirien</span>
            </button>
          </div>
        </header>

        {/* Message Stream Container */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-5 bg-[#f8f9fa]"
        >
          {isConversationLoading ? (
            /* Sleek Minimal Skeleton for First-Time Conversation Load */
            <div className="max-w-3xl mx-auto space-y-4 py-4 animate-pulse">
              <div className="flex justify-end">
                <div className="w-1/2 h-10 bg-zinc-200/70 rounded-2xl rounded-br-xs" />
              </div>
              <div className="flex justify-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-zinc-200 shrink-0 mt-1" />
                <div className="w-3/4 h-24 bg-zinc-200/70 rounded-2xl rounded-bl-xs" />
              </div>
            </div>
          ) : messages.length === 0 ? (
            /* Empty State / Welcome Screen */
            <div className="max-w-2xl mx-auto h-full flex flex-col justify-center items-center text-center space-y-6 py-8 animate-subtle-fade">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 text-white flex items-center justify-center shadow-xs">
                <MessageSquare className="w-6 h-6" />
              </div>

              <div className="space-y-2 max-w-lg">
                <h2 className="text-xl sm:text-2xl font-display font-bold text-zinc-900 tracking-tight">
                  I am Sākshi, your Infirien communication mentor
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  From the calm perspective of a witness, I help you think clearly, structure your thoughts, and navigate real-life conversations with dignity and maturity.
                </p>
                <p className="text-[11px] text-zinc-500 italic">
                  Write naturally in any language or script — English, Telugu, Tenglish, Hindi, Hinglish, or any other — and I will respond in the exact same language and script.
                </p>
              </div>

              {/* Starter Suggestions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full pt-2">
                {STARTER_PROMPTS.map((prompt, idx) => {
                  const Icon = prompt.icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(prompt.text)}
                      className="p-3.5 rounded-2xl bg-white hover:bg-zinc-50 border border-zinc-200 text-left transition-all group flex flex-col justify-between gap-2 shadow-2xs cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-zinc-500 group-hover:text-zinc-800" />
                        <span className="text-[11px] font-mono font-semibold text-zinc-500 uppercase tracking-wider">
                          {prompt.label}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-800 font-medium leading-snug">
                        "{prompt.text}"
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Active Conversation Messages */
            <div className="max-w-3xl mx-auto space-y-4">
              {messages.map((msg, index) => {
                const isUser = msg.role === 'user';
                const editKey = msg.id || `idx-${index}`;
                const isCopied = copiedMessageId === msg.id;
                const isEditing = isUser && editingMessageId === editKey;
                const isLatestMessage = index === messages.length - 1;
                const isThisMessageStreaming = !isUser && isLoading && isLatestMessage;
                const parsedAssistant = isUser
                  ? null
                  : parseSakshiFollowUps(msg.content, isThisMessageStreaming);
                const assistantVisibleText = parsedAssistant?.visibleText || '';
                const followUpChips =
                  !isUser && isLatestMessage && !isThisMessageStreaming && !isLoading
                    ? parsedAssistant?.followUps || []
                    : [];
                const msgGroundingSources: SakshiGroundingSource[] =
                  !isUser
                    ? groundingSourcesByMsgId[msg.id] ||
                      ((msg as any).groundingSources as SakshiGroundingSource[] | undefined) ||
                      []
                    : [];
                const msgRating = !isUser ? messageRatings[msg.id] : undefined;
                const msgSaved = !isUser ? savedActions[msg.id] || {} : {};

                return (
                  <div
                    key={msg.id || index}
                    className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-slate-100 text-white dark:text-slate-950 flex items-center justify-center shrink-0 mt-1 shadow-2xs text-[10px] font-bold font-mono">
                        AI
                      </div>
                    )}

                    <div
                      className={`flex flex-col ${
                        isUser ? 'items-end' : 'items-start'
                      } ${isEditing ? 'w-full sm:w-auto sm:min-w-[360px]' : ''} max-w-[88%] sm:max-w-[80%]`}
                    >
                      <div
                        className={`group relative w-full rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-2xs transition-all ${
                          isUser
                            ? 'bg-zinc-900 text-white font-medium rounded-br-xs'
                            : 'bg-white border border-zinc-200 text-zinc-900 rounded-bl-xs'
                        }`}
                      >
                        {/* USER BUBBLE: INLINE EDIT MODE OR REGULAR VIEW */}
                        {isUser ? (
                          isEditing ? (
                            <form
                              onSubmit={e => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleSaveEdit(msg, index);
                              }}
                              onClick={e => e.stopPropagation()}
                              onMouseDown={e => e.stopPropagation()}
                              className="w-full space-y-2.5"
                            >
                              <div className="text-[11px] font-medium text-zinc-300 flex items-center gap-1.5">
                                <Pencil className="w-3 h-3 text-zinc-400" />
                                <span>Edit your prompt</span>
                              </div>
                              <textarea
                                value={editInputText}
                                onChange={e => setEditInputText(e.target.value)}
                                onFocus={e => {
                                  const len = e.currentTarget.value.length;
                                  e.currentTarget.setSelectionRange(len, len);
                                }}
                                onKeyDown={e => {
                                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleSaveEdit(msg, index);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleCancelEdit();
                                  }
                                }}
                                rows={Math.min(6, Math.max(2, editInputText.split('\n').length))}
                                className="w-full px-3 py-2 text-xs sm:text-sm bg-zinc-800 text-white rounded-xl border border-zinc-700 focus:outline-hidden focus:ring-2 focus:ring-zinc-400 resize-none font-sans"
                                autoFocus
                              />
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-0.5">
                                <span className="text-zinc-400 text-[10px]">
                                  Enter to submit · Esc to cancel
                                </span>
                                <div className="flex items-center gap-1.5 ml-auto">
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleCancelEdit();
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer text-xs"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={!editInputText.trim() || isLoading}
                                    className="px-3 py-1 rounded-lg bg-white text-zinc-950 dark:bg-slate-100 dark:text-slate-950 font-medium hover:bg-zinc-200 dark:hover:bg-white transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-40 text-xs shadow-xs"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>Submit</span>
                                  </button>
                                </div>
                              </div>
                            </form>
                          ) : (
                            <>
                              {/* Attachments rendering */}
                              {msg.attachments && msg.attachments.length > 0 && (
                                <div className="mb-2 flex flex-wrap gap-2">
                                  {msg.attachments.map(att => (
                                    <div key={att.id} className="rounded-xl overflow-hidden border border-zinc-700/80 bg-zinc-800/80 p-1.5">
                                      {att.type === 'image' && att.dataUrl ? (
                                        <div className="space-y-1">
                                          <img
                                            src={att.dataUrl}
                                            alt={att.name}
                                            className="max-h-48 max-w-full rounded-lg object-cover"
                                          />
                                          <p className="text-[10px] text-zinc-400 truncate max-w-[200px] px-1">{att.name}</p>
                                        </div>
                                      ) : (
                                        <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-zinc-200">
                                          <FileText className="w-4 h-4 text-zinc-400 shrink-0" />
                                          <div className="min-w-0 max-w-[180px]">
                                            <p className="text-xs font-medium truncate">{att.name}</p>
                                            <p className="text-[10px] text-zinc-400">
                                              {att.size ? `${(att.size / 1024).toFixed(1)} KB` : 'Document'}
                                            </p>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}

                              <div className="whitespace-pre-wrap">{msg.content}</div>

                              {/* User Bubble Hover/Tap Action Bar (Edit, Copy) */}
                              <div className="pt-2 mt-1.5 border-t border-zinc-800/90 flex items-center justify-end gap-1 text-[11px] text-zinc-400 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(msg, index)}
                                  disabled={isLoading}
                                  className="px-1.5 py-0.5 rounded hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer flex items-center gap-1 disabled:opacity-40"
                                  title="Edit message"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span className="text-[10px]">Edit</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleCopyMessage(msg.id, msg.content)}
                                  className="px-1.5 py-0.5 rounded hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer flex items-center gap-1"
                                  title="Copy text"
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-400" />
                                      <span className="text-[10px] text-emerald-400 font-medium">Copied!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span className="text-[10px]">Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </>
                          )
                        ) : (
                          /* AI BUBBLE CONTENT & ACTIONS */
                          <>
                            {/* Empty content state while connecting */}
                            {!assistantVisibleText && isLoading && isLatestMessage ? (
                              <div className="flex items-center gap-2 py-1 text-zinc-500 text-xs">
                                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" />
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce"
                                  style={{ animationDelay: '150ms' }}
                                />
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce"
                                  style={{ animationDelay: '300ms' }}
                                />
                                <span className="ml-1 text-[11px] font-mono text-zinc-500">
                                  Connecting to Sākshi...
                                </span>
                              </div>
                            ) : (
                              /* Progressive Real Streaming Markdown Content */
                              <StreamingMarkdownRenderer
                                content={assistantVisibleText}
                                isStreaming={isThisMessageStreaming}
                              />
                            )}

                            {/* Grounded Web Sources (subtle, calm citations when live search grounding was used) */}
                            {!isThisMessageStreaming && msgGroundingSources.length > 0 && (
                              <div className="mt-3 pt-2 border-t border-zinc-100/90 flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mr-0.5">
                                  Sources
                                </span>
                                {msgGroundingSources.map((src, sIdx) => (
                                  <a
                                    key={`${msg.id}-src-${sIdx}`}
                                    href={src.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/80 text-[10px] text-zinc-600 hover:text-zinc-950 transition-colors max-w-[180px]"
                                    title={src.title}
                                  >
                                    <span className="truncate">{src.title}</span>
                                    <ExternalLink className="w-2.5 h-2.5 shrink-0 text-zinc-400" />
                                  </a>
                                ))}
                              </div>
                            )}

                            {/* AI Bubble Action Bar (Listen, Copy, Thumbs Up/Down, Regenerate Deeper & 1-Tap Transformation Actions) */}
                            {assistantVisibleText && (
                              <div className="pt-2 mt-2 border-t border-zinc-100 space-y-2 text-[10px] text-zinc-400">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-mono text-zinc-400">Sākshi</span>
                                  <div className="flex flex-wrap items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => mentorVoice.speakNatural(assistantVisibleText)}
                                      className="p-1 rounded hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                                      title="Listen via natural voice"
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleCopyMessage(msg.id, assistantVisibleText)}
                                      className="px-1.5 py-0.5 rounded hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer flex items-center gap-1"
                                      title="Copy text"
                                    >
                                      {isCopied ? (
                                        <>
                                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                                          <span className="text-[10px] text-emerald-600 font-medium">Copied!</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3.5 h-3.5" />
                                          <span className="text-[10px]">Copy</span>
                                        </>
                                      )}
                                    </button>

                                    {!isThisMessageStreaming && (
                                      <>
                                        <span className="w-px h-3 bg-zinc-200 mx-0.5" />
                                        <button
                                          type="button"
                                          onClick={() => handleRateMessage(msg.id, 'up')}
                                          className={`p-1 rounded transition-colors cursor-pointer ${
                                            msgRating === 'up'
                                              ? 'text-emerald-600 bg-emerald-50'
                                              : 'hover:text-zinc-900 hover:bg-zinc-100'
                                          }`}
                                          title="Helpful response"
                                          aria-label="Thumbs up"
                                        >
                                          <ThumbsUp className="w-3.5 h-3.5" />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleRateMessage(msg.id, 'down')}
                                          className={`p-1 rounded transition-colors cursor-pointer ${
                                            msgRating === 'down'
                                              ? 'text-rose-600 bg-rose-50'
                                              : 'hover:text-zinc-900 hover:bg-zinc-100'
                                          }`}
                                          title="Needs deeper clarity"
                                          aria-label="Thumbs down"
                                        >
                                          <ThumbsDown className="w-3.5 h-3.5" />
                                        </button>

                                        {msgRating === 'down' && !isLoading && (
                                          <button
                                            type="button"
                                            onClick={() => handleRegenerateDeeper(index)}
                                            className="ml-1 px-2 py-0.5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-[10px] font-medium flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                            title="Regenerate this response with deeper psychological & philosophical analysis"
                                          >
                                            <Sparkles className="w-3 h-3" />
                                            <span>Regenerate Deeper</span>
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </div>

                                {/* Subtle 1-Tap Transformation Actions */}
                                {!isThisMessageStreaming && (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSaveToTransformation('sector1', msg, index, assistantVisibleText)
                                      }
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                                        msgSaved.sector1
                                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                          : 'bg-zinc-50 hover:bg-zinc-100 border-zinc-200/80 text-zinc-600 hover:text-zinc-950'
                                      }`}
                                      title="Save takeaway directly into Transformation Sector 1"
                                    >
                                      {msgSaved.sector1 ? (
                                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                                      ) : (
                                        <Plus className="w-2.5 h-2.5" />
                                      )}
                                      <span>Sector 1</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSaveToTransformation('sector2', msg, index, assistantVisibleText)
                                      }
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                                        msgSaved.sector2
                                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                          : 'bg-zinc-50 hover:bg-zinc-100 border-zinc-200/80 text-zinc-600 hover:text-zinc-950'
                                      }`}
                                      title="Save principle directly into Transformation Sector 2"
                                    >
                                      {msgSaved.sector2 ? (
                                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                                      ) : (
                                        <Plus className="w-2.5 h-2.5" />
                                      )}
                                      <span>Sector 2</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSaveToTransformation('warlog', msg, index, assistantVisibleText)
                                      }
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                                        msgSaved.warlog
                                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                          : 'bg-zinc-50 hover:bg-zinc-100 border-zinc-200/80 text-zinc-600 hover:text-zinc-950'
                                      }`}
                                      title="Log this reflection directly into WARLOG"
                                    >
                                      {msgSaved.warlog ? (
                                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                                      ) : (
                                        <Plus className="w-2.5 h-2.5" />
                                      )}
                                      <span>WARLOG</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {/* 2 Contextual Clickable Follow-Up Chips below Sākṣi's latest response */}
                      {followUpChips.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 w-full animate-subtle-fade">
                          {followUpChips.map((suggestion, chipIdx) => (
                            <button
                              key={`${msg.id}-followup-${chipIdx}`}
                              type="button"
                              onClick={() => handleSendMessage(suggestion)}
                              className="group inline-flex items-center gap-1.5 max-w-full px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium text-left leading-snug bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200/90 hover:border-zinc-300 dark:bg-slate-800/85 dark:hover:bg-slate-700/90 dark:text-slate-200 dark:hover:text-white dark:border-slate-700/80 dark:hover:border-slate-500 shadow-2xs transition-all active:scale-[0.98] cursor-pointer"
                            >
                              <span className="truncate sm:whitespace-normal">{suggestion}</span>
                              <ChevronRight className="w-3 h-3 shrink-0 text-zinc-400 group-hover:text-zinc-700 dark:text-slate-400 dark:group-hover:text-white transition-transform group-hover:translate-x-0.5" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Bottom Message Input Box */}
        <div className="p-4 sm:p-5 border-t border-zinc-200 bg-white shrink-0">
          <div className="max-w-3xl mx-auto space-y-2">
            {/* Hidden file input triggers */}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.json,.csv,.doc,.docx"
              onChange={handleDocumentSelect}
              className="hidden"
            />

            {/* Attachments Tray */}
            {attachedFiles.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 px-1">
                {attachedFiles.map(att => (
                  <div
                    key={att.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-zinc-100 border border-zinc-200 text-xs text-zinc-800 max-w-xs animate-in fade-in"
                  >
                    {att.type === 'image' && att.dataUrl ? (
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        className="w-4 h-4 rounded object-cover"
                      />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                    )}
                    <span className="truncate max-w-[140px] font-medium">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(att.id)}
                      className="text-zinc-400 hover:text-zinc-700 p-0.5 rounded transition-colors cursor-pointer"
                      title="Remove attachment"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={e => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="relative flex items-end gap-2 bg-zinc-50 border border-zinc-300 rounded-2xl p-2 focus-within:border-zinc-900 focus-within:ring-1 focus-within:ring-zinc-900 transition-all shadow-2xs"
            >
              {/* + Add Button & Popover Menu */}
              <div className="relative shrink-0 pb-1 pl-1" ref={addMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsAddMenuOpen(prev => !prev)}
                  className={`p-2 rounded-xl transition-all cursor-pointer flex items-center justify-center ${
                    isAddMenuOpen
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/80 bg-zinc-200/50'
                  }`}
                  title="Attach Image or Files"
                  aria-label="Attach Image or Files"
                >
                  <Plus className={`w-4 h-4 transition-transform duration-200 ${isAddMenuOpen ? 'rotate-45' : ''}`} />
                </button>

                {/* Clean, Compact, Communication-Focused Tool Menu */}
                {isAddMenuOpen && (
                  <div className="absolute bottom-full mb-2.5 left-0 z-40 bg-white rounded-2xl border border-zinc-200 shadow-xl p-1.5 min-w-[240px] space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-400 border-b border-zinc-100">
                      Attach Context
                    </div>

                    {/* 1. Image */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddMenuOpen(false);
                        imageInputRef.current?.click();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-zinc-50 text-left transition-colors cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-zinc-900">Image</p>
                        <p className="text-[10px] text-zinc-400">Conversation screenshots & context</p>
                      </div>
                    </button>

                    {/* 2. Files */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-zinc-50 text-left transition-colors cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-zinc-900">Files</p>
                        <p className="text-[10px] text-zinc-400">Drafts, notes & text documents</p>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              <textarea
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Share a situation, message, or question with Sākshi..."
                rows={1}
                className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none resize-none max-h-32 min-h-[40px]"
              />

              <div className="flex items-center gap-1.5 shrink-0 pb-1 pr-1">
                <button
                  type="button"
                  onClick={toggleSpeechRecognition}
                  className={`p-2 rounded-xl transition-all cursor-pointer ${
                    isRecording
                      ? 'bg-rose-600 text-white animate-pulse shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200'
                  }`}
                  title={isRecording ? 'Listening... click to stop' : 'Speak to input'}
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type={isLoading ? 'button' : 'submit'}
                  onClick={isLoading ? handleStopGeneration : undefined}
                  disabled={!isLoading && !inputText.trim() && attachedFiles.length === 0}
                  className={`p-2 rounded-xl transition-all shadow-xs cursor-pointer flex items-center justify-center ${
                    isLoading
                      ? 'bg-zinc-900 text-white hover:bg-zinc-800 active:scale-95 ring-2 ring-zinc-400'
                      : 'bg-zinc-900 text-white hover:bg-zinc-800 active:scale-95 disabled:opacity-30 disabled:pointer-events-none'
                  }`}
                  title={isLoading ? 'Stop generation' : 'Send message (Enter)'}
                  aria-label={isLoading ? 'Stop generation' : 'Send message'}
                >
                  {isLoading ? (
                    <Square className="w-3.5 h-3.5 fill-current text-white" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </form>

            <div className="flex items-center justify-between text-[10px] text-zinc-400 px-2 pt-1">
              <span>Press Enter to send · Shift+Enter for newline</span>
              <span>Tap + to attach an image or file</span>
            </div>
          </div>
        </div>
      </main>

      {/* Context Menu / Bottom Sheet for Conversation Actions */}
      {contextMenuConv && (
        <div
          className="fixed inset-0 z-50 bg-black/30 sm:bg-transparent backdrop-blur-2xs sm:backdrop-blur-none flex sm:block items-end sm:items-stretch"
          onClick={() => setContextMenuConv(null)}
        >
          {/* Mobile Bottom Sheet (slides up from bottom on mobile) */}
          <div
            className="sm:hidden w-full bg-white rounded-t-3xl p-5 border-t border-zinc-200 shadow-2xl space-y-3 animate-slide-up"
            onClick={e => e.stopPropagation()}
          >
            {/* Sheet Handle */}
            <div className="w-10 h-1 bg-zinc-300 rounded-full mx-auto mb-2" />

            <div className="flex items-center gap-3 px-1 pb-2 border-b border-zinc-100">
              <div className="w-9 h-9 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-600 shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-zinc-900 truncate">
                  {contextMenuConv.title}
                </p>
                <p className="text-[11px] text-zinc-400">Conversation options</p>
              </div>
            </div>

            {/* Mobile Rename Button */}
            <button
              type="button"
              onClick={() => {
                const target = contextMenuConv;
                setContextMenuConv(null);
                setConvToRename({ id: target.id, title: target.title });
                setRenameInputText(target.title || 'New Chat');
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-zinc-50 hover:bg-zinc-100 active:bg-zinc-200 text-zinc-900 font-medium text-xs transition-colors cursor-pointer border border-zinc-200"
            >
              <div className="w-8 h-8 rounded-xl bg-zinc-200 flex items-center justify-center shrink-0">
                <Pencil className="w-4 h-4 text-zinc-700" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold text-zinc-900">Rename Chat</p>
                <p className="text-[10px] text-zinc-500">Change conversation title</p>
              </div>
            </button>

            {/* Mobile Delete Button */}
            <button
              type="button"
              onClick={() => {
                const target = contextMenuConv;
                setContextMenuConv(null);
                setConvToDelete({ id: target.id, title: target.title });
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-rose-50/70 hover:bg-rose-100/80 active:bg-rose-100 text-rose-600 font-medium text-xs transition-colors cursor-pointer border border-rose-100"
            >
              <div className="w-8 h-8 rounded-xl bg-rose-100/90 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold text-rose-600">Delete Chat</p>
                <p className="text-[10px] text-rose-500/80">Permanently delete this conversation thread</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setContextMenuConv(null)}
              className="w-full py-2.5 rounded-xl bg-zinc-100 text-zinc-700 font-medium text-xs text-center cursor-pointer hover:bg-zinc-200 transition-colors"
            >
              Cancel
            </button>
          </div>

          {/* Desktop Floating Context Popup Menu */}
          <div
            className="hidden sm:block fixed z-50 bg-white rounded-xl shadow-xl border border-zinc-200 py-1.5 min-w-[190px] animate-scale-in"
            style={{
              left: Math.min(contextMenuConv.x ?? 180, window.innerWidth - 210),
              top: Math.min(contextMenuConv.y ?? 200, window.innerHeight - 120)
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="px-3 py-1 text-[10px] font-mono text-zinc-400 border-b border-zinc-100 truncate max-w-[180px]">
              {contextMenuConv.title}
            </div>
            <button
              type="button"
              onClick={() => {
                const target = contextMenuConv;
                setContextMenuConv(null);
                setConvToRename({ id: target.id, title: target.title });
                setRenameInputText(target.title || 'New Chat');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer text-left"
            >
              <Pencil className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
              <span>Rename</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const target = contextMenuConv;
                setContextMenuConv(null);
                setConvToDelete({ id: target.id, title: target.title });
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>Delete Chat</span>
            </button>
          </div>
        </div>
      )}

      {/* Rename Conversation Modal */}
      {convToRename && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isRenaming && setConvToRename(null)}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-zinc-200 space-y-4 animate-scale-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-zinc-900">
              <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0">
                <Pencil className="w-5 h-5 text-zinc-700" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-display font-bold text-zinc-950">
                  Rename conversation
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Enter a new title for this conversation
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmRenameConversation} className="space-y-4">
              <input
                type="text"
                value={renameInputText}
                onChange={e => setRenameInputText(e.target.value)}
                maxLength={100}
                placeholder="Conversation name"
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-zinc-50 border border-zinc-300 rounded-xl text-zinc-900 focus:outline-hidden focus:ring-2 focus:ring-zinc-900 focus:bg-white transition-all"
                autoFocus
                onFocus={e => e.currentTarget.select()}
                disabled={isRenaming}
              />

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConvToRename(null)}
                  disabled={isRenaming}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRenaming || !renameInputText.trim() || renameInputText.trim() === convToRename.title}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-white transition-colors cursor-pointer shadow-xs disabled:opacity-40 flex items-center gap-1.5"
                >
                  {isRenaming ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Conversation Confirmation Modal */}
      {convToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConvToDelete(null)}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-zinc-200 space-y-4 animate-scale-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-display font-bold text-zinc-950">
                  Delete conversation?
                </h3>
                <p className="text-xs text-zinc-500 truncate max-w-[200px]">
                  "{convToDelete.title}"
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Delete this conversation? This cannot be undone. All messages in this thread will be permanently removed.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConvToDelete(null)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteConversation}
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shadow-xs"
              >
                Delete Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sākṣi Cross-Session Memory Modal */}
      {isMemoryModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsMemoryModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-zinc-200 overflow-hidden animate-scale-in flex flex-col max-h-[82vh]"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-zinc-900 text-white flex items-center justify-center shrink-0">
                  <Brain className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-display font-bold text-zinc-950">
                    Sākṣi Memory
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Context Sākṣi remembers across conversations to guide you personally
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMemoryModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer"
                aria-label="Close memory modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {isMemoryLoading && totalMemoryCount === 0 ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-zinc-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading memory...</span>
                </div>
              ) : totalMemoryCount === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs font-medium text-zinc-700">
                    No saved memories yet
                  </p>
                  <p className="text-[11px] text-zinc-500 max-w-sm mx-auto leading-relaxed">
                    As you talk with Sākṣi or add Sector 1 domains, Sākṣi gently remembers your ongoing challenges, active domains, emotional patterns, and preferred style across new chats.
                  </p>
                </div>
              ) : (
                (
                  [
                    {
                      key: 'ongoingChallenges' as SakshiMemoryCategory,
                      label: 'Ongoing Personal Challenges',
                      items: sakshiMemory.ongoingChallenges
                    },
                    {
                      key: 'activeDomains' as SakshiMemoryCategory,
                      label: 'Active Sector 1 Domains',
                      items: sakshiMemory.activeDomains
                    },
                    {
                      key: 'emotionalPatterns' as SakshiMemoryCategory,
                      label: 'Recurring Emotional Patterns',
                      items: sakshiMemory.emotionalPatterns
                    },
                    {
                      key: 'communicationStyle' as SakshiMemoryCategory,
                      label: 'Preferred Communication Style',
                      items: sakshiMemory.communicationStyle
                    }
                  ]
                ).map(section =>
                  section.items.length > 0 ? (
                    <div key={section.key} className="space-y-1.5">
                      <h4 className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-400">
                        {section.label}
                      </h4>
                      <ul className="space-y-1.5">
                        {section.items.map((item, idx) => (
                          <li
                            key={`${section.key}-${idx}`}
                            className="flex items-start justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200/80 text-xs text-zinc-800 leading-snug"
                          >
                            <span>{item}</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteMemoryItem(section.key, idx)}
                              className="p-0.5 rounded text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
                              title="Remove this memory"
                              aria-label="Remove memory item"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null
                )
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-zinc-100 bg-zinc-50/70 flex items-center justify-between gap-2">
              {totalMemoryCount > 0 ? (
                <button
                  type="button"
                  onClick={handleClearAllMemory}
                  disabled={isClearingMemory}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isClearingMemory ? 'Clearing...' : 'Clear All Memory'}</span>
                </button>
              ) : (
                <span className="text-[11px] text-zinc-400">Private to your account</span>
              )}
              <button
                type="button"
                onClick={() => setIsMemoryModalOpen(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-white transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 right-6 z-50 px-3.5 py-2 rounded-xl bg-zinc-900 text-white text-xs font-medium shadow-lg flex items-center gap-2 border border-zinc-700 animate-slide-up">
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default NormalAIExperience;
