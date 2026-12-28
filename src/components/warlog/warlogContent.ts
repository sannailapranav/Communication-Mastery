import { api } from '../../services/api';

export type WarlogSectionId = 'sector1' | 'sector2' | 'warlog';

export interface Sector1GuideContent {
  eyebrow: string;
  title: string;
  whatItIsHeading: string;
  whatItIsBody: string;
  stepsHeading: string;
  steps: Array<{
    number: string;
    title: string;
    body: string;
    highlightLabel: string;
    highlightDetail: string;
  }>;
  stickyExamplesHeading: string;
  stickyExamples: Array<{
    domain: string;
    task: string;
    destination: string;
  }>;
  fiveQuestionsHeading: string;
  fiveQuestionsIntro: string;
  fiveQuestions: string[];
  corePrincipleLabel: string;
  corePrincipleQuote: string;
}

export interface Sector2GuideContent {
  eyebrow: string;
  title: string;
  whatItIsHeading: string;
  whatItIsBody: string;
  formatHeading: string;
  formatParts: Array<{
    number: string;
    title: string;
    body: string;
  }>;
  examplesHeading: string;
  examples: Array<{
    source: string;
    principle: string;
    application: string;
  }>;
  coreRuleLabel: string;
  coreRuleQuote: string;
}

export interface WarlogTruthContent {
  eyebrow: string;
  title: string;
  isNotHeading: string;
  isNotBody: string;
  isHeading: string;
  isBody: string;
  entriesHeading: string;
  entries: Array<{
    number: string;
    title: string;
    sample: string;
    takeaway: string;
  }>;
  rulesHeading: string;
  rulesIntro: string;
  rules: Array<{
    number: string;
    title: string;
    body: string;
  }>;
}

export interface WarlogChromeCopy {
  pageTitle: string;
  pageSubtitle: string;
  tabSector1: string;
  tabSector2: string;
  tabWarlog: string;
  ctaHeading: string;
  ctaBody: string;
  ctaButton: string;
}

export const DEFAULT_WARLOG_CHROME: WarlogChromeCopy = {
  pageTitle: 'WARLOG & Sectors',
  pageSubtitle: 'A simple, self-run system to turn daily intentions into real, lasting change.',
  tabSector1: 'Sector 1 (Action Board)',
  tabSector2: 'Sector 2 (Wisdom Book)',
  tabWarlog: 'WARLOG (Truth Mirror)',
  ctaHeading: 'Ready to build your first board?',
  ctaBody: 'Sākshi will help you pick 3 simple Sector 1 sticky-note tasks with clear destinations and start your WARLOG today.',
  ctaButton: 'Set Up My Sector 1 & WARLOG With Sākshi'
};

export const DEFAULT_SECTOR1_CONTENT: Sector1GuideContent = {
  eyebrow: 'Sector 1 · Physical Action Board',
  title: 'How to Build & Run Your Transformation Board',
  whatItIsHeading: 'What Sector 1 Is',
  whatItIsBody:
    'Sector 1 is a physical wall, notice board, or clear door space covered with real sticky notes. Instead of keeping vague wishes hidden inside your head, you turn each goal into a visible daily command you can see, test, and update every single day.',
  stepsHeading: 'Step-by-Step Build Guide',
  steps: [
    {
      number: '01',
      title: 'Number Your Domains (1, 2, 3...)',
      body: 'Group your sticky notes by clear life domains so your board stays calm and organized. Always write the start date on every single sticky note.',
      highlightLabel: 'Example Domains',
      highlightDetail: '1. Focus & Screen Time · 2. Calm Speech · 3. Daily Discipline'
    },
    {
      number: '02',
      title: 'Set a Clear Destination',
      body: 'Never write vague wishes like "be better" or "study more." Give every sticky note one concrete, measurable target and a clear end date.',
      highlightLabel: 'Clear Target',
      highlightDetail: '"No phone in bed before 10:30 PM for 14 days (End: 25 Dec)"'
    },
    {
      number: '03',
      title: 'Victory Continuation Rule (I WON)',
      body: 'Winning once does not mean permanent change. When you hit your destination, write I WON boldly on the note—and immediately put up the next destination so momentum never fades.',
      highlightLabel: 'Mark & Continue',
      highlightDetail: 'Write "I WON" → Move to the next level target right away.'
    },
    {
      number: '04',
      title: 'Honest Failure & Root-Cause Protocol (FAILED)',
      body: 'Never hide a missed target, peel it off quietly, or make excuses. Mark FAILED clearly, examine the real root cause (emptiness, boredom, environment, tired hours), improve your method, and try again.',
      highlightLabel: 'Upgrade the Method',
      highlightDetail: 'Mark "FAILED" → Run the 5 Investigation Questions → Fix the environment.'
    }
  ],
  stickyExamplesHeading: 'Sample Sector 1 Sticky Notes',
  stickyExamples: [
    {
      domain: '1 · Focus & Screen Time',
      task: 'Keep phone outside bedroom after 10:00 PM',
      destination: 'Target: 10 straight nights · Start: Today'
    },
    {
      domain: '2 · Calm Speech',
      task: 'Pause 5 seconds before replying when irritated',
      destination: 'Target: 7 calm days · Start: Today'
    },
    {
      domain: '3 · Daily Discipline',
      task: 'Finish 30 minutes of focused reading before checking messages',
      destination: 'Target: 14 days · Start: Today'
    }
  ],
  fiveQuestionsHeading: 'The 5 Investigation Questions (When You Mark FAILED)',
  fiveQuestionsIntro: 'Answer these five honest questions in your WARLOG before writing your next sticky note:',
  fiveQuestions: [
    'What went well?',
    'What went wrong?',
    'Why did it go wrong?',
    'What should I change?',
    'When will I try again?'
  ],
  corePrincipleLabel: 'Core Principle',
  corePrincipleQuote:
    'Never feel ashamed of failing—repeated failure simply means you need a better method, not more blind willpower.'
};

export const DEFAULT_SECTOR2_CONTENT: Sector2GuideContent = {
  eyebrow: 'Sector 2 · Pocket Wisdom Book',
  title: 'Your Pocket Wisdom Notebook',
  whatItIsHeading: 'What Sector 2 Is',
  whatItIsBody:
    'Sector 2 is a small pocket notebook you carry or keep close by to capture practical lessons from books, real-life observations, and everyday conversations. Instead of letting good insights vanish by tomorrow, you anchor each lesson directly to a real moment in your life.',
  formatHeading: 'The 2-Part Pocket Entry Format',
  formatParts: [
    {
      number: '01',
      title: 'The Principle Learned',
      body: 'Write the core lesson in 1–2 simple, plain sentences—no textbook copying, just the truth in your own everyday words.'
    },
    {
      number: '02',
      title: 'Exact Situation Where I Will Apply It',
      body: 'Name the real place, person, or trigger where you will actually use this lesson today or this week.'
    }
  ],
  examplesHeading: 'Everyday Sector 2 Examples',
  examples: [
    {
      source: 'Life Observation',
      principle: 'When someone snaps at me, responding fast makes the fire bigger. A 5-second pause protects my peace.',
      application: 'Tonight at dinner, if anyone criticizes me unfairly, I will take one slow breath before answering.'
    },
    {
      source: 'Book Lesson',
      principle: 'Environment beats willpower—what sits right in front of my eyes decides what I do first.',
      application: 'Place my notebook on my desk and charge my phone in the hallway before going to sleep.'
    }
  ],
  coreRuleLabel: 'The Golden Rule of Sector 2',
  coreRuleQuote: 'Knowledge collected without real-life action is useless.'
};

export const DEFAULT_WARLOG_CONTENT: WarlogTruthContent = {
  eyebrow: 'WARLOG · The Truth Mirror',
  title: 'What WARLOG Is, What to Write & The 10 Rules',
  isNotHeading: 'What WARLOG Is NOT',
  isNotBody:
    'WARLOG is NOT a mundane daily routine diary ("I woke up at 7, ate breakfast, went to class or work, watched TV"). Routine lists hide how your mind actually operates.',
  isHeading: 'What WARLOG Actually Is',
  isBody:
    'WARLOG is an honest evidence log of your real decisions, emotional triggers, irrational excuses caught in real time, and repeating behavioral patterns. It is a clear mirror where you observe yourself without flattery or self-hate.',
  entriesHeading: '3 Clear Examples of What to Record',
  entries: [
    {
      number: '01',
      title: 'Catching an Excuse',
      sample: '"I told myself I was too tired to read for 20 minutes, yet I scrolled videos for 45 minutes straight. Truth: I was avoiding mild boredom, not genuinely exhausted."',
      takeaway: 'Name the excuse clearly the moment you catch it.'
    },
    {
      number: '02',
      title: 'Observing an Emotional Trigger',
      sample: '"When my friend interrupted me twice, my chest felt hot and I wanted to make a sarcastic remark. I noticed the urge, stayed quiet for 4 seconds, and finished calmly."',
      takeaway: 'Record the exact feeling and urge as data, not a command.'
    },
    {
      number: '03',
      title: 'Examining a Failure Root Cause',
      sample: '"Marked Sector 1 #1 FAILED. Root cause: phone was beside my pillow when I felt lonely at 11 PM. Fix: plug charger in the living room from tomorrow."',
      takeaway: 'Trace every failure to its real trigger and update Sector 1.'
    }
  ],
  rulesHeading: 'The 10 Rules of WARLOG',
  rulesIntro: 'Keep these ten principles steady every time you open your notebook:',
  rules: [
    {
      number: '01',
      title: 'Absolute Honesty',
      body: 'Never lie to your WARLOG or disguise failures.'
    },
    {
      number: '02',
      title: "Observe, Don't Judge",
      body: 'A failure is the result of an action, not your identity.'
    },
    {
      number: '03',
      title: 'No Excuses',
      body: 'Understand reasons without using them to justify inaction.'
    },
    {
      number: '04',
      title: 'Record Reality, Not Imagination',
      body: 'Write what actually happened, not assumptions.'
    },
    {
      number: '05',
      title: 'Every Failure Must Be Examined',
      body: 'Investigate repeated patterns and update Sector 1 rules.'
    },
    {
      number: '06',
      title: 'No Forced Victories',
      body: 'Never fake achievements just to feel productive.'
    },
    {
      number: '07',
      title: 'Emotions Are Observations, Not Commands',
      body: 'Notice anger, fear, or urges without obeying them.'
    },
    {
      number: '08',
      title: 'Never Write to Impress',
      body: 'WARLOG must never become a place where ego hides.'
    },
    {
      number: '09',
      title: "Don't Confuse Thinking With Action",
      body: 'Realizing a flaw is not the same as changing it.'
    },
    {
      number: '10',
      title: 'End With Clarity, Not Motivation',
      body: 'Finish with what needs correction, not empty quotes.'
    }
  ]
};

export interface TranslatedWarlogSection {
  section: WarlogSectionId;
  languageLabel: string;
  chrome: WarlogChromeCopy;
  sector1?: Sector1GuideContent;
  sector2?: Sector2GuideContent;
  warlog?: WarlogTruthContent;
}

const STORAGE_KEY = 'infirien_warlog_translations_v1';
const REQUEST_TIMEOUT_MS = 18000;
const memoryCache = new Map<string, TranslatedWarlogSection>();
let hydrated = false;

function hydrateCache() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, TranslatedWarlogSection>;
    if (parsed && typeof parsed === 'object') {
      for (const [key, val] of Object.entries(parsed)) {
        if (val && typeof val === 'object' && 'section' in val) {
          memoryCache.set(key, val);
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function persistCache() {
  if (typeof window === 'undefined') return;
  try {
    const out: Record<string, TranslatedWarlogSection> = {};
    memoryCache.forEach((v, k) => {
      out[k] = v;
    });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
  } catch {
    // Ignore quota errors
  }
}

export function buildWarlogTranslationKey(
  section: WarlogSectionId,
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): string {
  return `v1:${section}:${targetLanguage.trim().toLowerCase()}:${scriptPreference}`;
}

export function getCachedWarlogTranslation(key: string): TranslatedWarlogSection | null {
  hydrateCache();
  return memoryCache.get(key) || null;
}

function cleanLine(raw: string, fallback: string): string {
  let cleaned = raw.trim().replace(/^(?:\[\d+\]|\d+[.):])\s*/, '').trim();
  const origQuoted =
    (fallback.startsWith('"') && fallback.endsWith('"')) ||
    (fallback.startsWith('“') && fallback.endsWith('”'));
  if (
    !origQuoted &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith('“') && cleaned.endsWith('”')))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned || fallback;
}

function parseNumberedLines(rawText: string, expectedCount: number): Map<number, string> {
  const result = new Map<number, string>();
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let lastIdx: number | null = null;
  for (const line of lines) {
    if (/^(?:STRICT RULES|Translate EVERY numbered)/i.test(line)) continue;
    const match = line.match(/^(?:\[(\d+)\]|(\d+)[.):])\s*(.*)$/);
    if (match) {
      const idx = parseInt(match[1] || match[2], 10);
      if (idx >= 1 && idx <= expectedCount) {
        result.set(idx, (match[3] || '').trim());
        lastIdx = idx;
        continue;
      }
    }
    if (lastIdx !== null && result.has(lastIdx)) {
      result.set(lastIdx, `${result.get(lastIdx)} ${line}`.trim());
    }
  }
  return result;
}

const DIRECTIVES =
  'Translate EVERY numbered line below into clear, natural, everyday target-language phrasing suitable for ages 6 to 60. STRICT RULES: 1) Keep exact meaning and pronouns accurate. 2) Use clean, complete, typo-free spelling. 3) Keep "WARLOG", "Sector 1", "Sector 2", "I WON", "FAILED", and "Sākshi" recognizable. 4) Output every line starting with its exact [1], [2], [3]... tag on its own line.';

async function translateBatch(
  items: string[],
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): Promise<{ items: string[]; languageLabel: string }> {
  const numbered = items.map((t, i) => `[${i + 1}] ${t}`).join('\n');
  const payload = `${DIRECTIVES}\n${numbered}`;

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await Promise.race([
        api.translateQuestion({ text: payload, targetLanguage, scriptPreference }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Translation timed out')), REQUEST_TIMEOUT_MS)
        )
      ]);
      if (!res?.translated) throw new Error('Empty translation');
      const parsed = parseNumberedLines(res.translated, items.length);
      if (parsed.size < Math.ceil(items.length * 0.5)) {
        throw new Error('Incomplete batch translation');
      }
      return {
        items: items.map((orig, idx) => {
          const val = parsed.get(idx + 1);
          return val ? cleanLine(val, orig) : orig;
        }),
        languageLabel: res.languageLabel || targetLanguage
      };
    } catch (err) {
      lastErr = err;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw lastErr || new Error('Could not translate right now.');
}

async function translateChrome(
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): Promise<{ chrome: WarlogChromeCopy; languageLabel: string }> {
  const raw = [
    DEFAULT_WARLOG_CHROME.pageTitle,
    DEFAULT_WARLOG_CHROME.pageSubtitle,
    DEFAULT_WARLOG_CHROME.tabSector1,
    DEFAULT_WARLOG_CHROME.tabSector2,
    DEFAULT_WARLOG_CHROME.tabWarlog,
    DEFAULT_WARLOG_CHROME.ctaHeading,
    DEFAULT_WARLOG_CHROME.ctaBody,
    DEFAULT_WARLOG_CHROME.ctaButton
  ];
  const res = await translateBatch(raw, targetLanguage, scriptPreference);
  return {
    languageLabel: res.languageLabel,
    chrome: {
      pageTitle: res.items[0],
      pageSubtitle: res.items[1],
      tabSector1: res.items[2],
      tabSector2: res.items[3],
      tabWarlog: res.items[4],
      ctaHeading: res.items[5],
      ctaBody: res.items[6],
      ctaButton: res.items[7]
    }
  };
}

export async function translateWarlogSection(
  cacheKey: string,
  section: WarlogSectionId,
  targetLanguage: string,
  scriptPreference: 'romanized' | 'native'
): Promise<TranslatedWarlogSection> {
  const cached = getCachedWarlogTranslation(cacheKey);
  if (cached) return cached;

  if (section === 'sector1') {
    const c = DEFAULT_SECTOR1_CONTENT;
    const batchA = [
      c.eyebrow,
      c.title,
      c.whatItIsHeading,
      c.whatItIsBody,
      c.stepsHeading,
      c.steps[0].title,
      c.steps[0].body,
      c.steps[0].highlightLabel,
      c.steps[0].highlightDetail,
      c.steps[1].title,
      c.steps[1].body,
      c.steps[1].highlightLabel,
      c.steps[1].highlightDetail
    ];
    const batchB = [
      c.steps[2].title,
      c.steps[2].body,
      c.steps[2].highlightLabel,
      c.steps[2].highlightDetail,
      c.steps[3].title,
      c.steps[3].body,
      c.steps[3].highlightLabel,
      c.steps[3].highlightDetail,
      c.stickyExamplesHeading,
      c.stickyExamples[0].domain,
      c.stickyExamples[0].task,
      c.stickyExamples[0].destination
    ];
    const batchC = [
      c.stickyExamples[1].domain,
      c.stickyExamples[1].task,
      c.stickyExamples[1].destination,
      c.stickyExamples[2].domain,
      c.stickyExamples[2].task,
      c.stickyExamples[2].destination,
      c.fiveQuestionsHeading,
      c.fiveQuestionsIntro,
      ...c.fiveQuestions,
      c.corePrincipleLabel,
      c.corePrincipleQuote
    ];

    const [chromeRes, resA, resB, resC] = await Promise.all([
      translateChrome(targetLanguage, scriptPreference),
      translateBatch(batchA, targetLanguage, scriptPreference),
      translateBatch(batchB, targetLanguage, scriptPreference),
      translateBatch(batchC, targetLanguage, scriptPreference)
    ]);

    const data: TranslatedWarlogSection = {
      section: 'sector1',
      languageLabel: chromeRes.languageLabel,
      chrome: chromeRes.chrome,
      sector1: {
        eyebrow: resA.items[0],
        title: resA.items[1],
        whatItIsHeading: resA.items[2],
        whatItIsBody: resA.items[3],
        stepsHeading: resA.items[4],
        steps: [
          {
            number: '01',
            title: resA.items[5],
            body: resA.items[6],
            highlightLabel: resA.items[7],
            highlightDetail: resA.items[8]
          },
          {
            number: '02',
            title: resA.items[9],
            body: resA.items[10],
            highlightLabel: resA.items[11],
            highlightDetail: resA.items[12]
          },
          {
            number: '03',
            title: resB.items[0],
            body: resB.items[1],
            highlightLabel: resB.items[2],
            highlightDetail: resB.items[3]
          },
          {
            number: '04',
            title: resB.items[4],
            body: resB.items[5],
            highlightLabel: resB.items[6],
            highlightDetail: resB.items[7]
          }
        ],
        stickyExamplesHeading: resB.items[8],
        stickyExamples: [
          {
            domain: resB.items[9],
            task: resB.items[10],
            destination: resB.items[11]
          },
          {
            domain: resC.items[0],
            task: resC.items[1],
            destination: resC.items[2]
          },
          {
            domain: resC.items[3],
            task: resC.items[4],
            destination: resC.items[5]
          }
        ],
        fiveQuestionsHeading: resC.items[6],
        fiveQuestionsIntro: resC.items[7],
        fiveQuestions: resC.items.slice(8, 13),
        corePrincipleLabel: resC.items[13],
        corePrincipleQuote: resC.items[14]
      }
    };

    hydrateCache();
    memoryCache.set(cacheKey, data);
    persistCache();
    return data;
  }

  if (section === 'sector2') {
    const c = DEFAULT_SECTOR2_CONTENT;
    const batchA = [
      c.eyebrow,
      c.title,
      c.whatItIsHeading,
      c.whatItIsBody,
      c.formatHeading,
      c.formatParts[0].title,
      c.formatParts[0].body,
      c.formatParts[1].title,
      c.formatParts[1].body
    ];
    const batchB = [
      c.examplesHeading,
      c.examples[0].source,
      c.examples[0].principle,
      c.examples[0].application,
      c.examples[1].source,
      c.examples[1].principle,
      c.examples[1].application,
      c.coreRuleLabel,
      c.coreRuleQuote
    ];

    const [chromeRes, resA, resB] = await Promise.all([
      translateChrome(targetLanguage, scriptPreference),
      translateBatch(batchA, targetLanguage, scriptPreference),
      translateBatch(batchB, targetLanguage, scriptPreference)
    ]);

    const data: TranslatedWarlogSection = {
      section: 'sector2',
      languageLabel: chromeRes.languageLabel,
      chrome: chromeRes.chrome,
      sector2: {
        eyebrow: resA.items[0],
        title: resA.items[1],
        whatItIsHeading: resA.items[2],
        whatItIsBody: resA.items[3],
        formatHeading: resA.items[4],
        formatParts: [
          { number: '01', title: resA.items[5], body: resA.items[6] },
          { number: '02', title: resA.items[7], body: resA.items[8] }
        ],
        examplesHeading: resB.items[0],
        examples: [
          {
            source: resB.items[1],
            principle: resB.items[2],
            application: resB.items[3]
          },
          {
            source: resB.items[4],
            principle: resB.items[5],
            application: resB.items[6]
          }
        ],
        coreRuleLabel: resB.items[7],
        coreRuleQuote: resB.items[8]
      }
    };

    hydrateCache();
    memoryCache.set(cacheKey, data);
    persistCache();
    return data;
  }

  // Section 3: WARLOG (Truth Mirror)
  const c = DEFAULT_WARLOG_CONTENT;
  const batchA = [
    c.eyebrow,
    c.title,
    c.isNotHeading,
    c.isNotBody,
    c.isHeading,
    c.isBody,
    c.entriesHeading,
    c.entries[0].title,
    c.entries[0].sample,
    c.entries[0].takeaway
  ];
  const batchB = [
    c.entries[1].title,
    c.entries[1].sample,
    c.entries[1].takeaway,
    c.entries[2].title,
    c.entries[2].sample,
    c.entries[2].takeaway,
    c.rulesHeading,
    c.rulesIntro
  ];
  const batchRules1 = c.rules.slice(0, 5).flatMap((r) => [r.title, r.body]);
  const batchRules2 = c.rules.slice(5, 10).flatMap((r) => [r.title, r.body]);

  const [chromeRes, resA, resB, resR1, resR2] = await Promise.all([
    translateChrome(targetLanguage, scriptPreference),
    translateBatch(batchA, targetLanguage, scriptPreference),
    translateBatch(batchB, targetLanguage, scriptPreference),
    translateBatch(batchRules1, targetLanguage, scriptPreference),
    translateBatch(batchRules2, targetLanguage, scriptPreference)
  ]);

  const translatedRules = [
    ...Array.from({ length: 5 }, (_, i) => ({
      number: c.rules[i].number,
      title: resR1.items[i * 2],
      body: resR1.items[i * 2 + 1]
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      number: c.rules[i + 5].number,
      title: resR2.items[i * 2],
      body: resR2.items[i * 2 + 1]
    }))
  ];

  const data: TranslatedWarlogSection = {
    section: 'warlog',
    languageLabel: chromeRes.languageLabel,
    chrome: chromeRes.chrome,
    warlog: {
      eyebrow: resA.items[0],
      title: resA.items[1],
      isNotHeading: resA.items[2],
      isNotBody: resA.items[3],
      isHeading: resA.items[4],
      isBody: resA.items[5],
      entriesHeading: resA.items[6],
      entries: [
        {
          number: '01',
          title: resA.items[7],
          sample: resA.items[8],
          takeaway: resA.items[9]
        },
        {
          number: '02',
          title: resB.items[0],
          sample: resB.items[1],
          takeaway: resB.items[2]
        },
        {
          number: '03',
          title: resB.items[3],
          sample: resB.items[4],
          takeaway: resB.items[5]
        }
      ],
      rulesHeading: resB.items[6],
      rulesIntro: resB.items[7],
      rules: translatedRules
    }
  };

  hydrateCache();
  memoryCache.set(cacheKey, data);
  persistCache();
  return data;
}
