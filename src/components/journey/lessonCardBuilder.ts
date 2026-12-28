export interface CoreFramework {
  id: number;
  name: string;
  /** Super simple 2-line idea anyone aged 6 to 60 can grasp immediately */
  ideaLines: [string, string];
  /** 3 tiny visual steps */
  steps: [string, string, string];
  /** 1 relatable daily Reactive vs. Calm example */
  example: {
    situation: string;
    reactive: string;
    calm: string;
  };
}

export interface LearnCardData {
  levelNumber: number;
  framework: CoreFramework;
}

/**
 * 10 core everyday psychological & human communication frameworks.
 * Written in warm, crystal-clear everyday words for ages 6 to 60.
 */
export const CORE_FRAMEWORKS: CoreFramework[] = [
  {
    id: 1,
    name: 'Pause & Observe',
    ideaLines: [
      'When anger or hurt hits, take one slow breath before you speak.',
      'A two-second pause lets your calm self answer instead of your temper.'
    ],
    steps: [
      'Notice the heat rising',
      'Take one slow breath',
      'Speak one calm line'
    ],
    example: {
      situation: 'Someone snaps at you after a tiring day.',
      reactive: 'Don’t talk to me like that! You’re always in a bad mood!',
      calm: 'You sound really stressed. Let’s take a breath and talk in a minute.'
    }
  },
  {
    id: 2,
    name: 'I-Statement Instead of Blame',
    ideaLines: [
      'Start with how you feel and what you need instead of pointing fingers.',
      'People listen when they feel safe—they fight back when they feel attacked.'
    ],
    steps: [
      'Say “I feel…”',
      'Name what happened',
      'Ask for one clear need'
    ],
    example: {
      situation: 'A friend cancels plans again at the last minute.',
      reactive: 'You never care about my time—you always flake on me!',
      calm: 'I feel disappointed when plans cancel late. Next time, please tell me earlier.'
    }
  },
  {
    id: 3,
    name: 'Calm Boundary',
    ideaLines: [
      'You can say no clearly without feeling guilty or getting angry.',
      'A good boundary is short, kind, and steady—no long excuses needed.'
    ],
    steps: [
      'Stay kind and steady',
      'Say your clear no',
      'Keep it brief'
    ],
    example: {
      situation: 'Someone asks for a big favor when you are exhausted.',
      reactive: 'Why does everyone keep dumping stuff on me?! Leave me alone!',
      calm: 'I care about you, but I’m out of energy tonight so I can’t help.'
    }
  },
  {
    id: 4,
    name: 'Feelings Before Fixes',
    ideaLines: [
      'When someone is upset, hear their feelings first before giving advice.',
      'Feeling understood calms the heart faster than any quick solution.'
    ],
    steps: [
      'Listen without interrupting',
      'Name their feeling',
      'Ask if they want ideas'
    ],
    example: {
      situation: 'A close friend is upset after a rough argument at home.',
      reactive: 'You’re overthinking it—just stop caring and move on.',
      calm: 'That sounds really heavy. Do you want me to just listen right now?'
    }
  },
  {
    id: 5,
    name: 'Empathy Mirror',
    ideaLines: [
      'Say back what the other person means in your own simple words.',
      'When people hear that you truly get them, tension melts away.'
    ],
    steps: [
      'Listen for what matters',
      'Repeat it simply',
      'Check if you got it right'
    ],
    example: {
      situation: 'A family member is frustrated that nobody helped clean up.',
      reactive: 'Relax! I was going to do it later, stop nagging!',
      calm: 'It sounds like you feel stuck doing everything alone. Am I hearing you right?'
    }
  },
  {
    id: 6,
    name: 'Own Your Slip Fast',
    ideaLines: [
      'When you mess up, admit it cleanly right away without making excuses.',
      'A quick, honest sorry builds far more trust than trying to look perfect.'
    ],
    steps: [
      'Skip the excuses',
      'Say what you missed',
      'Share how you’ll fix it'
    ],
    example: {
      situation: 'You forgot an important promise you made to your sister.',
      reactive: 'Well you didn’t remind me, and I had a million things going on!',
      calm: 'I’m sorry—I completely forgot. Let me make it up to you this evening.'
    }
  },
  {
    id: 7,
    name: 'Curiosity Over Criticism',
    ideaLines: [
      'When someone does something that bothers you, ask a calm question first.',
      'Curiosity uncovers the real story—judging only starts a fight.'
    ],
    steps: [
      'Drop the assumption',
      'Ask “What happened?”',
      'Listen with an open mind'
    ],
    example: {
      situation: 'Your friend is quiet and short with you all afternoon.',
      reactive: 'Why are you being so rude to me? What’s your problem?',
      calm: 'Hey, you seem a little quiet today—is everything okay?'
    }
  },
  {
    id: 8,
    name: 'Speak Directly, Not Sarcastically',
    ideaLines: [
      'Ask plainly for what you want instead of dropping cold hints or jokes that sting.',
      'Clear, gentle words get real connection—sarcasm only builds walls.'
    ],
    steps: [
      'Drop the hidden jab',
      'Say what you actually want',
      'Keep your tone warm'
    ],
    example: {
      situation: 'Your friend keeps scrolling on their phone while you talk.',
      reactive: 'Wow, clearly your phone is way more interesting than me.',
      calm: 'This really matters to me—could we put phones away for a few minutes?'
    }
  },
  {
    id: 9,
    name: 'Steady Under Criticism',
    ideaLines: [
      'When someone criticizes you, stay grounded—don’t attack back or shrink away.',
      'Take what is useful, leave the sting behind, and keep your dignity.'
    ],
    steps: [
      'Keep your posture calm',
      'Hear the useful part',
      'Reply without ego'
    ],
    example: {
      situation: 'A relative makes a sharp comment about your life choices.',
      reactive: 'Mind your own business! At least I’m not stuck like you!',
      calm: 'I hear your worry, and I’m really happy with the path I’m taking.'
    }
  },
  {
    id: 10,
    name: 'Repair After Tension',
    ideaLines: [
      'Every relationship has rough moments—what matters is how calmly you reset.',
      'Taking the first warm step back shows strength, not weakness.'
    ],
    steps: [
      'Own your sharp tone',
      'Show you still care',
      'Invite a calm reset'
    ],
    example: {
      situation: 'You lost your patience during a morning disagreement at home.',
      reactive: 'Act like nothing happened and stay cold for the rest of the day.',
      calm: 'I didn’t like how sharp I sounded earlier. You matter to me—can we reset?'
    }
  }
];

/**
 * Maps every level (1..75) cleanly onto one of the 10 core everyday psychological frameworks.
 */
export function getCoreFrameworkForLevel(levelNumber: number): CoreFramework {
  const safeIdx = Math.max(0, levelNumber - 1) % CORE_FRAMEWORKS.length;
  return CORE_FRAMEWORKS[safeIdx];
}

/**
 * Builds Card 0 — Learn the Technique for any level.
 */
export function buildLearnCardData(levelNumber: number): LearnCardData {
  return {
    levelNumber,
    framework: getCoreFrameworkForLevel(levelNumber)
  };
}
