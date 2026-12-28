import { getCoreFrameworkForLevel } from './lessonCardBuilder';

export type LessonExerciseType =
  | 'quick_spot'
  | 'fill_blank'
  | 'fix_reactive'
  | 'build_reply'
  | 'word_bridge'
  | 'final_boss';

export interface ChoiceOption {
  id: string;
  text: string;
  isBest: boolean;
  feedback: string;
}

export interface QuickSpotExercise {
  type: 'quick_spot';
  stepNumber: 1;
  label: string;
  situation: string;
  prompt: string;
  options: [ChoiceOption, ChoiceOption];
}

export interface FillBlankExercise {
  type: 'fill_blank' | 'word_bridge';
  stepNumber: 2 | 5;
  label: string;
  situation: string;
  prompt: string;
  /** Segments around blanks. If length is 3, there are 2 blanks between segments[0]-[1] and [1]-[2]. */
  segments: string[];
  /** Exact expected words in order of blanks */
  answers: string[];
  /** 4 shuffled word chips to tap */
  wordBank: { id: string; word: string }[];
  successFeedback: string;
  retryFeedback: string;
}

export interface FixReactiveExercise {
  type: 'fix_reactive';
  stepNumber: 3;
  label: string;
  situation: string;
  reactiveQuote: string;
  prompt: string;
  options: [ChoiceOption, ChoiceOption, ChoiceOption];
}

export interface BuildReplyExercise {
  type: 'build_reply';
  stepNumber: 4;
  label: string;
  situation: string;
  prompt: string;
  /** Ordered tiles forming the calm 1-line reply */
  correctTiles: string[];
  /** Deterministically shuffled tiles */
  shuffledTiles: { id: string; text: string }[];
  successFeedback: string;
  retryFeedback: string;
}

export interface FinalBossExercise {
  type: 'final_boss';
  stepNumber: 6;
  label: string;
  situation: string;
  prompt: string;
  options: [ChoiceOption, ChoiceOption, ChoiceOption];
}

export type LessonExercise =
  | QuickSpotExercise
  | FillBlankExercise
  | FixReactiveExercise
  | BuildReplyExercise
  | FinalBossExercise;

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = (seed * 9301 + 49297) % 233280;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function ensureDifferentOrder<T>(shuffled: T[], original: T[]): T[] {
  const same = shuffled.every((item, idx) => item === original[idx]);
  if (!same || shuffled.length < 2) return shuffled;
  return [...shuffled.slice(1), shuffled[0]];
}

function rotate3<T>(items: [T, T, T], offset: number): [T, T, T] {
  const o = ((offset % 3) + 3) % 3;
  return [items[o], items[(o + 1) % 3], items[(o + 2) % 3]];
}

// ============================================================================
// BANK 1: QUICK SPOT (2-Option Tap — 100% Daily Human & Psychological Life)
// Indexed 0..9 to align directly with the 10 core frameworks + extras for variety
// ============================================================================
interface RawQuickSpot {
  situation: string;
  calm: { text: string; feedback: string };
  reactive: { text: string; feedback: string };
}

const QUICK_SPOT_BANK: RawQuickSpot[] = [
  // 1. Pause & Observe
  {
    situation: 'Your younger sibling accidentally spills juice on your clean notebook.',
    calm: {
      text: 'Take a quick breath—let’s grab a towel fast so we can save the pages.',
      feedback: 'Calm and steady! Pausing stopped anger from turning an accident into tears.'
    },
    reactive: {
      text: 'Are you kidding me?! You ruin everything you touch!',
      feedback: 'Almost—yelling over an accident hurts far longer than the spill.'
    }
  },
  // 2. I-Statement Instead of Blame
  {
    situation: 'Your friend interrupts you three times while you are sharing exciting news.',
    calm: {
      text: 'I feel a bit cut off—can I finish my story first, then I want to hear yours?',
      feedback: 'Clear I-statement! You spoke up for yourself without attacking them.'
    },
    reactive: {
      text: 'You never let anyone else talk—you only care about yourself!',
      feedback: 'Almost—starting with "You never" makes people fight back instead of listen.'
    }
  },
  // 3. Calm Boundary
  {
    situation: 'A relative pushes you to eat more or stay longer when you really need to head home.',
    calm: {
      text: 'Thank you so much for hosting—I’m full and ready to rest now, see you soon!',
      feedback: 'Warm and firm. A kind boundary needs zero guilt or argument.'
    },
    reactive: {
      text: 'Stop forcing me every single time I visit, it drives me crazy!',
      feedback: 'Almost—you can hold your limit warmly without snapping.'
    }
  },
  // 4. Feelings Before Fixes
  {
    situation: 'A friend calls you upset because they had a terrible day and feel overwhelmed.',
    calm: {
      text: 'That sounds exhausting. Take your time—I’m right here listening.',
      feedback: 'Warm presence! Hearing their feelings first helps them breathe again.'
    },
    reactive: {
      text: 'Stop crying about it—here are five things you should have done differently.',
      feedback: 'Almost—jumping straight into advice can make an upset person feel unheard.'
    }
  },
  // 5. Empathy Mirror
  {
    situation: 'Your parent sounds stressed and says, "Nobody ever notices how much I do around this house."',
    calm: {
      text: 'It sounds like you’re feeling worn out and unappreciated today. Let me help with dinner.',
      feedback: 'Beautiful empathy mirror—naming what they really feel lowers tension fast.'
    },
    reactive: {
      text: 'That’s not true! I took out the trash two days ago!',
      feedback: 'Almost—arguing back misses the hurt underneath their words.'
    }
  },
  // 6. Own Your Slip Fast
  {
    situation: 'You accidentally forget your close friend’s birthday until the evening.',
    calm: {
      text: 'I’m so sorry I’m late saying this—happy birthday! You mean a lot to me, let’s celebrate soon.',
      feedback: 'Honest and warm. Owning a slip cleanly keeps friendships strong.'
    },
    reactive: {
      text: 'Wait, my phone calendar glitched and today was crazy, so it’s not really my fault.',
      feedback: 'Almost—making excuses makes your friend feel less cared for.'
    }
  },
  // 7. Curiosity Over Criticism
  {
    situation: 'Your friend reads your text and doesn’t reply for the whole day.',
    calm: {
      text: 'Hope your day is going okay—text me whenever you get a free moment.',
      feedback: 'Grounded and kind—you stayed curious instead of assuming anger.'
    },
    reactive: {
      text: 'Oh cool, thanks for ignoring me all day. Guess we’re done talking.',
      feedback: 'Almost—jumping to hurt assumptions creates conflict out of thin air.'
    }
  },
  // 8. Speak Directly, Not Sarcastically
  {
    situation: 'Someone at home leaves their loud video playing right next to you while you try to rest.',
    calm: {
      text: 'Hey, I’ve got a headache—could you use headphones or lower the volume a bit?',
      feedback: 'Direct and gentle. Asking plainly works much better than loud sighs.'
    },
    reactive: {
      text: 'Wow, thanks for sharing your video with the entire neighborhood!',
      feedback: 'Almost—sarcasm stings and makes people defensive instead of helpful.'
    }
  },
  // 9. Steady Under Criticism
  {
    situation: 'An aunt teases you at dinner about still being quiet or not having everything figured out yet.',
    calm: {
      text: 'I hear you’re curious—I like taking my time and I’m happy with how I’m growing.',
      feedback: 'Unshakeable calm! You held your dignity without firing back.'
    },
    reactive: {
      text: 'Why are you always judging me when your own life isn’t perfect?!',
      feedback: 'Almost—fighting back turns a small jab into a painful family standoff.'
    }
  },
  // 10. Repair After Tension
  {
    situation: 'You snapped at your mom in the morning because you woke up stressed and tired.',
    calm: {
      text: 'I’m sorry I snapped earlier—I was stressed, and you didn’t deserve that tone.',
      feedback: 'True emotional maturity! Repairing fast heals small bruises before they grow.'
    },
    reactive: {
      text: 'Act totally normal and hope she forgets about how harsh you sounded.',
      feedback: 'Almost—brushing past a sharp moment leaves quiet hurt behind.'
    }
  }
];

// ============================================================================
// BANK 2: FILL THE MISSING WORD (Tap Word Bank — Exercise 2)
// ============================================================================
interface RawFillBlank {
  situation: string;
  segments: string[];
  answers: string[];
  distractors: string[];
  successFeedback: string;
  retryFeedback: string;
}

const FILL_BLANK_BANK: RawFillBlank[] = [
  // 1. Pause & Observe
  {
    situation: 'A family argument starts getting loud and you feel your heart racing.',
    segments: ['I’m feeling ', ' right now—let’s take a short ', ' before we talk.'],
    answers: ['heated', 'pause'],
    distractors: ['right', 'fight'],
    successFeedback: 'Spot on! Naming your heat and taking a pause keeps everyone safe.',
    retryFeedback: 'Almost—pick the calm words that slow the moment down.'
  },
  // 2. I-Statement Instead of Blame
  {
    situation: 'A friend jokes about something that secretly hurts your feelings.',
    segments: ['I feel ', ' when that gets joked about—could we ', ' off that topic?'],
    answers: ['hurt', 'stay'],
    distractors: ['dumb', 'laugh'],
    successFeedback: 'Honest and clear! Speaking from "I" helps real friends respect your heart.',
    retryFeedback: 'Almost—choose the honest words that share your feeling calmly.'
  },
  // 3. Calm Boundary
  {
    situation: 'A friend invites you out when you badly need quiet rest at home.',
    segments: ['Thanks for asking—I need a ', ' night, so I’ll ', ' this one out.'],
    answers: ['quiet', 'sit'],
    distractors: ['boring', 'storm'],
    successFeedback: 'Clean boundary—warm, clear, and zero guilt.',
    retryFeedback: 'Almost—pick the gentle, clear words to protect your rest.'
  },
  // 4. Feelings Before Fixes
  {
    situation: 'Your sibling is sad after losing a game they practiced hard for.',
    segments: ['That really ', '—I know how hard you ', ' for this.'],
    answers: ['stings', 'worked'],
    distractors: ['failed', 'cried'],
    successFeedback: 'Deep empathy! Recognizing effort and pain comforts far more than pep talks.',
    retryFeedback: 'Almost—tap the warm words that validate how they feel.'
  },
  // 5. Empathy Mirror
  {
    situation: 'Someone close to you is upset that plans changed without checking with them.',
    segments: ['I hear your ', ', and I want you to feel ', ' in our plans.'],
    answers: ['concern', 'included'],
    distractors: ['blame', 'ignored'],
    successFeedback: 'Spot on! Reflecting their real need melts defensiveness away.',
    retryFeedback: 'Almost—swap out any cold word for warm, listening words.'
  },
  // 6. Own Your Slip Fast
  {
    situation: 'You said something thoughtless in a group chat and realized it later.',
    segments: ['I’m ', ' for how that came across—that was on ', '.'],
    answers: ['sorry', 'me'],
    distractors: ['fine', 'you'],
    successFeedback: 'Clean ownership! Simple apologies earn deep respect.',
    retryFeedback: 'Almost—choose the words that take honest responsibility.'
  },
  // 7. Curiosity Over Criticism
  {
    situation: 'A close friend suddenly seems distant after hanging out yesterday.',
    segments: ['You seemed ', ' yesterday—is there anything on your ', '?'],
    answers: ['quiet', 'mind'],
    distractors: ['rude', 'fault'],
    successFeedback: 'Gentle curiosity opens doors that accusations slam shut.',
    retryFeedback: 'Almost—choose the curious, non-judging words.'
  },
  // 8. Speak Directly, Not Sarcastically
  {
    situation: 'You feel lonely and wish your family would eat dinner without screens.',
    segments: ['I’d love to ', ' dinner together with phones ', ' tonight.'],
    answers: ['enjoy', 'away'],
    distractors: ['survive', 'loud'],
    successFeedback: 'Warm and direct—much easier to say yes to than a complaint.',
    retryFeedback: 'Almost—pick the warm words that ask plainly for connection.'
  },
  // 9. Steady Under Criticism
  {
    situation: 'Someone tells you honestly that you have been interrupting them lately.',
    segments: ['Thanks for being ', ' with me—I’ll work on ', ' better.'],
    answers: ['honest', 'listening'],
    distractors: ['harsh', 'arguing'],
    successFeedback: 'Rare maturity! Receiving feedback calmly makes you stronger.',
    retryFeedback: 'Almost—choose the grounded words that welcome honest feedback.'
  },
  // 10. Repair After Tension
  {
    situation: 'You and your brother got into a sharp argument over something small.',
    segments: ['You ', ' more to me than this argument—can we ', '?'],
    answers: ['matter', 'reset'],
    distractors: ['lose', 'shout'],
    successFeedback: 'Beautiful repair! Putting the relationship above winning heals fast.',
    retryFeedback: 'Almost—tap the warm words that invite peace.'
  }
];

// ============================================================================
// BANK 3: FIX THE REACTIVE REPLY (Tap Upgrade — Exercise 3)
// ============================================================================
interface RawFixReactive {
  situation: string;
  reactiveQuote: string;
  best: { text: string; feedback: string };
  defensive: { text: string; feedback: string };
  passive: { text: string; feedback: string };
}

const FIX_REACTIVE_BANK: RawFixReactive[] = [
  {
    situation: 'You feel unheard during an emotional talk with someone close.',
    reactiveQuote: 'You never listen to me!',
    best: {
      text: 'I feel unheard right now—can I finish what I’m saying before you reply?',
      feedback: 'Huge upgrade! Naming your feeling invites listening instead of a fight.'
    },
    defensive: {
      text: 'Why do you always talk over me every single time?',
      feedback: 'Almost—"always" still sounds like an attack and puts them on guard.'
    },
    passive: {
      text: 'Forget it, it doesn’t even matter what I think anyway.',
      feedback: 'Almost—shutting down hides your feelings instead of speaking calmly.'
    }
  },
  {
    situation: 'Your friend is 30 minutes late again without sending a text.',
    reactiveQuote: 'You have zero respect for my time!',
    best: {
      text: 'I waited 30 minutes and wasn’t sure where you were. Next time, please text me if you’re running late.',
      feedback: 'Direct, honest, and calm—you shared the impact and the simple fix.'
    },
    defensive: {
      text: 'You’re literally always late to everything, it’s unbelievable.',
      feedback: 'Almost—try describing today’s moment instead of labeling them.'
    },
    passive: {
      text: 'Oh no worries! Haha I totally love waiting alone for half an hour.',
      feedback: 'Almost—sarcasm hides real frustration and still stings.'
    }
  },
  {
    situation: 'A family member gives advice you did not ask for.',
    reactiveQuote: 'Stop controlling my life! You think I can’t do anything!',
    best: {
      text: 'I know you care about me. I’d like to try it my way first and see how it goes.',
      feedback: 'Steady and respectful—you received their care while keeping your freedom.'
    },
    defensive: {
      text: 'Why don’t you focus on fixing your own mistakes instead of mine?',
      feedback: 'Almost—firing back turns advice into a painful argument.'
    },
    passive: {
      text: 'Fine, whatever you say, I’ll just do it your way.',
      feedback: 'Almost—giving in silently builds hidden resentment.'
    }
  },
  {
    situation: 'Your sibling borrows your favorite jacket or headphones without asking.',
    reactiveQuote: 'Stop stealing my stuff, you’re so selfish!',
    best: {
      text: 'Please ask me before borrowing my things—it helps me know where everything is.',
      feedback: 'Clear boundary! Focuses on the habit instead of insulting the person.'
    },
    defensive: {
      text: 'You always take whatever you want and never care about anyone else!',
      feedback: 'Almost—calling names makes them defend themselves instead of respecting your boundary.'
    },
    passive: {
      text: 'Whatever, take everything I own, I don’t even care anymore.',
      feedback: 'Almost—giving up leaves the boundary blurry for next time.'
    }
  },
  {
    situation: 'Your friend keeps checking their phone while you share something personal.',
    reactiveQuote: 'Wow, clearly your phone is way more interesting than me.',
    best: {
      text: 'This is a bit personal for me—could we put phones away for a few minutes?',
      feedback: 'Warm and direct—asking plainly for presence works far better than sarcasm.'
    },
    defensive: {
      text: 'Why did we even meet up if you’re just going to stare at a screen?',
      feedback: 'Almost—a sharp question triggers defensiveness instead of closeness.'
    },
    passive: {
      text: 'Anyway, never mind, it’s not a big deal.',
      feedback: 'Almost—your story matters; a gentle ask invites real attention.'
    }
  },
  {
    situation: 'Someone misunderstands what you meant and gets upset.',
    reactiveQuote: 'That’s not what I said—stop twisting my words!',
    best: {
      text: 'I don’t think I said that clearly—let me explain what I really meant.',
      feedback: 'Graceful clarity! Taking a little responsibility clears hurt feelings fast.'
    },
    defensive: {
      text: 'You always look for a reason to get offended by everything!',
      feedback: 'Almost—blaming their reaction turns a small mix-up into a big fight.'
    },
    passive: {
      text: 'Never mind, I’ll just stop talking completely.',
      feedback: 'Almost—staying calm for one extra sentence clears up the confusion.'
    }
  },
  {
    situation: 'You feel overloaded by chores while everyone else relaxes.',
    reactiveQuote: 'Nobody in this house lifts a finger unless I yell!',
    best: {
      text: 'I’m feeling tired doing the cleanup alone—could you handle the dishes while I wipe the table?',
      feedback: 'Clear and collaborative! Asking specifically gets help much faster than yelling.'
    },
    defensive: {
      text: 'Must be nice sitting on the couch while I act like the servant here.',
      feedback: 'Almost—sarcasm brings guilt and tension instead of teamwork.'
    },
    passive: {
      text: 'Stay silent, slam cabinets loudly, and wait for someone to notice.',
      feedback: 'Almost—silent anger hurts you most; a clear calm request works wonders.'
    }
  },
  {
    situation: 'A close friend forgets to invite you to a small hangout.',
    reactiveQuote: 'Guess I’m not good enough to be invited anymore!',
    best: {
      text: 'Hey, I felt a little left out seeing the photos—I’d love to hang out together soon.',
      feedback: 'Brave and honest! Sharing vulnerability calmly brings true friends closer.'
    },
    defensive: {
      text: 'Thanks for showing me who my real friends are.',
      feedback: 'Almost—cutting remarks push away people who may have simply made a mistake.'
    },
    passive: {
      text: 'Ghost them for two weeks without saying why.',
      feedback: 'Almost—pulling away silently leaves both of you guessing.'
    }
  },
  {
    situation: 'Someone criticizes how you handled a family plan.',
    reactiveQuote: 'Well, if you’re so smart, you plan everything next time!',
    best: {
      text: 'I did my best with the time we had—tell me what you’d love to do differently next time.',
      feedback: 'Composed and open! Calm confidence takes all the sting out of criticism.'
    },
    defensive: {
      text: 'You never appreciate anything anyone does for you!',
      feedback: 'Almost—turning defensive escalates a minor critique into an argument.'
    },
    passive: {
      text: 'Sorry, I always mess everything up.',
      feedback: 'Almost—don’t tear yourself down; you can hear feedback with dignity.'
    }
  },
  {
    situation: 'A friend tries to pull you into gossiping about someone else.',
    reactiveQuote: 'Stop being so fake and talking behind people’s backs!',
    best: {
      text: 'I’d rather not talk about them while they’re not here—how have you been doing lately?',
      feedback: 'Classy boundary! Calm integrity without lecturing or shaming.'
    },
    defensive: {
      text: 'You always spread drama about everyone, it’s gross.',
      feedback: 'Almost—shaming them starts a fight when a simple calm shift works better.'
    },
    passive: {
      text: 'Laugh along awkwardly even though it makes you uncomfortable.',
      feedback: 'Almost—one gentle redirect protects your values effortlessly.'
    }
  }
];

// ============================================================================
// BANK 4: BUILD THE CALM REPLY (Duolingo Word-Tile Arrange — Exercise 4)
// ============================================================================
interface RawBuildReply {
  situation: string;
  tiles: string[];
  successFeedback: string;
  retryFeedback: string;
}

const BUILD_REPLY_BANK: RawBuildReply[] = [
  {
    situation: 'A talk is getting heated and you want a short calm break.',
    tiles: ['I care', 'about you—', 'let’s take', 'ten minutes', 'and talk', 'calmly.'],
    successFeedback: 'Masterful self-control! Pausing protects the people you love.',
    retryFeedback: 'Almost—lead with care, then suggest the short pause.'
  },
  {
    situation: 'You need to say no to a weekend hangout because you are drained.',
    tiles: ['I love', 'seeing you,', 'but I need', 'to rest', 'this weekend.'],
    successFeedback: 'Graceful boundary—kind, brief, and completely clear.',
    retryFeedback: 'Almost—start with warmth, then state your need for rest.'
  },
  {
    situation: 'A friend opens up about a mistake they feel embarrassed about.',
    tiles: ['Thank you', 'for telling', 'me—', 'we’ll figure', 'this out', 'together.'],
    successFeedback: 'Warm and steady—zero judgment, pure safety.',
    retryFeedback: 'Almost—thank them for trusting you first, then offer support.'
  },
  {
    situation: 'You want to share your feelings without blaming your friend.',
    tiles: ['I felt', 'a little', 'hurt,', 'and I wanted', 'to tell', 'you calmly.'],
    successFeedback: 'Clean I-statement! Gentle honesty builds deeper trust.',
    retryFeedback: 'Almost—start with "I felt" and end with telling them calmly.'
  },
  {
    situation: 'Someone is venting and you want to check how to support them.',
    tiles: ['Do you', 'want me', 'to just', 'listen,', 'or share', 'ideas?'],
    successFeedback: 'Gold-standard empathy! Asking first makes people feel deeply respected.',
    retryFeedback: 'Almost—ask if they want listening first, or ideas.'
  },
  {
    situation: 'You snapped earlier and want to repair with someone you love.',
    tiles: ['I’m sorry', 'for my', 'sharp tone—', 'can we', 'start fresh?'],
    successFeedback: 'True strength! Owning your tone heals tension right away.',
    retryFeedback: 'Almost—start with the apology, then ask to start fresh.'
  },
  {
    situation: 'Someone pushes you for an instant answer when you need space.',
    tiles: ['Give me', 'a little', 'time to', 'think,', 'and I’ll', 'tell you.'],
    successFeedback: 'Calm poise! You never have to rush a decision under pressure.',
    retryFeedback: 'Almost—ask for time to think first, then promise your reply.'
  },
  {
    situation: 'You want to mirror back what an upset family member means.',
    tiles: ['It sounds', 'like you', 'feel tired', 'and need', 'more help.'],
    successFeedback: 'Spot-on empathy mirror—simple, warm, and accurate.',
    retryFeedback: 'Almost—start with "It sounds like" and reflect their feeling.'
  },
  {
    situation: 'Someone disagrees with your choice and you want to stay calm.',
    tiles: ['I hear', 'your view,', 'and I’m', 'happy with', 'my choice.'],
    successFeedback: 'Steady dignity—respectful without giving away your peace.',
    retryFeedback: 'Almost—acknowledge their view first, then stand calmly by yours.'
  },
  {
    situation: 'You forgot a promise and want to own it without excuses.',
    tiles: ['I forgot', 'my promise—', 'I’m sorry,', 'and I’ll', 'do it now.'],
    successFeedback: 'Clean ownership! Short, honest, and trustworthy.',
    retryFeedback: 'Almost—admit what you forgot first, apologize, then state the fix.'
  }
];

// ============================================================================
// BANK 5: MISSING WORD BRIDGE (Daily Empathy & Boundaries — Exercise 5)
// ============================================================================
const WORD_BRIDGE_BANK: RawFillBlank[] = [
  {
    situation: 'At family dinner: a relative brings up an argument nobody wants to have.',
    segments: ['I ', ' your view, and I’d love to ', ' dinner peacefully tonight.'],
    answers: ['hear', 'enjoy'],
    distractors: ['hate', 'ruin'],
    successFeedback: 'Graceful peace-keeping—warm without getting pulled into a fight.',
    retryFeedback: 'Almost—pick the words that keep the table calm and kind.'
  },
  {
    situation: 'With a friend: they vent after a really tough week.',
    segments: ['Do you want me to just ', ', or help you ', ' options?'],
    answers: ['listen', 'explore'],
    distractors: ['lecture', 'judge'],
    successFeedback: 'Gold-standard empathy! Asking how to help avoids unwanted advice.',
    retryFeedback: 'Almost—pick the two supportive, non-judgmental actions.'
  },
  {
    situation: 'At home: chores have piled up and you want teamwork without yelling.',
    segments: ['Could we ', ' a quick plan so the room stays ', ' for both of us?'],
    answers: ['make', 'tidy'],
    distractors: ['fight', 'messy'],
    successFeedback: 'Team mindset! "We" language invites cooperation fast.',
    retryFeedback: 'Almost—choose the friendly teamwork words.'
  },
  {
    situation: 'With a close friend: you want to decline an expensive outing honestly.',
    segments: ['I’m ', ' money right now, so I’ll sit this ', '—have a great time!'],
    answers: ['saving', 'out'],
    distractors: ['hiding', 'mad'],
    successFeedback: 'Honest and upbeat—true friends respect clear, simple limits.',
    retryFeedback: 'Almost—choose the honest, warm words without tension.'
  },
  {
    situation: 'With someone you love: you want to reset after a tense morning.',
    segments: ['I didn’t like how ', ' I sounded earlier—can we ', '?'],
    answers: ['sharp', 'reset'],
    distractors: ['right', 'argue'],
    successFeedback: 'High emotional maturity—owning your tone opens the door to peace.',
    retryFeedback: 'Almost—choose the humble words that invite a fresh start.'
  },
  {
    situation: 'With a sibling: you need quiet space to calm down after getting upset.',
    segments: ['I need ten ', ' alone to cool down—then I’m ', ' to talk.'],
    answers: ['minutes', 'ready'],
    distractors: ['days', 'angry'],
    successFeedback: 'Healthy space! Telling people when you’ll return keeps trust strong.',
    retryFeedback: 'Almost—pick the words that ask for brief space and promise return.'
  },
  {
    situation: 'With a friend: you want to thank them for really showing up for you.',
    segments: ['Having you ', ' today meant a lot—thank you for ', '.'],
    answers: ['here', 'caring'],
    distractors: ['quiet', 'leaving'],
    successFeedback: 'Warm appreciation deepens every relationship.',
    retryFeedback: 'Almost—tap the words that express real gratitude.'
  },
  {
    situation: 'When someone criticizes you unfairly in front of others.',
    segments: ['Let’s talk about this ', '—I want to hear you ', '.'],
    answers: ['privately', 'calmly'],
    distractors: ['loudly', 'never'],
    successFeedback: 'High poise! Moving heat out of public view protects everyone’s dignity.',
    retryFeedback: 'Almost—choose the calm, respectful words.'
  },
  {
    situation: 'When a child or younger cousin feels scared to try something new.',
    segments: ['It’s okay to feel ', '—we can take one ', ' step together.'],
    answers: ['nervous', 'small'],
    distractors: ['silly', 'giant'],
    successFeedback: 'Gentle encouragement builds real courage at any age.',
    retryFeedback: 'Almost—pick the comforting, steady words.'
  },
  {
    situation: 'In a family group chat: two people start misunderstanding each other.',
    segments: ['Text can sound ', '—let’s hop on a quick ', ' so we hear each other clearly.'],
    answers: ['cold', 'call'],
    distractors: ['funny', 'fight'],
    successFeedback: 'Smart move! Hearing a warm voice clears up text tension in seconds.',
    retryFeedback: 'Almost—pick the words that bring warmth and clarity back.'
  }
];

// ============================================================================
// BANK 6: FINAL BOSS CHOICE (3-Option Relatable Daily Life — Exercise 6)
// ============================================================================
interface RawFinalBoss {
  situation: string;
  best: { text: string; feedback: string };
  subtleTrap: { text: string; feedback: string };
  avoidant: { text: string; feedback: string };
}

const FINAL_BOSS_BANK: RawFinalBoss[] = [
  {
    situation: 'A close friend stops texting for a week, then messages: "Hey, sorry I disappeared, life got heavy."',
    best: {
      text: 'No stress at all—glad you’re okay. Want to catch up when you have energy?',
      feedback: 'Warm witness maturity—grace without keeping score.'
    },
    subtleTrap: {
      text: 'Yeah I noticed… takes five seconds to send a text, you know.',
      feedback: 'Almost—that subtle guilt-trip puts distance right back between you.'
    },
    avoidant: {
      text: 'Cool.',
      feedback: 'Almost—a cold one-word reply leaves quiet hurt hanging.'
    }
  },
  {
    situation: 'At a family gathering, a relative makes a teasing comment about your choices in front of everyone.',
    best: {
      text: 'I hear you’re curious—I’m genuinely happy with the path I’m building right now.',
      feedback: 'Unshakeable dignity! Calm, warm, and ends the teasing instantly.'
    },
    subtleTrap: {
      text: 'Well at least I’m trying new things instead of staying stuck like some people.',
      feedback: 'Almost—firing back turns a small jab into a family standoff.'
    },
    avoidant: {
      text: 'Laugh awkwardly, look down, and leave the room feeling small.',
      feedback: 'Almost—you deserve to hold your ground gently without shrinking.'
    }
  },
  {
    situation: 'You hear from someone else that a friend made an unfair remark about you.',
    best: {
      text: 'Hey—I heard something was on your mind about me. I’d love to hear it directly so we can clear it up.',
      feedback: 'Grounded courage! Calm directness stops gossip and protects trust.'
    },
    subtleTrap: {
      text: 'Oh, talking behind my back? Say it to my face right now!',
      feedback: 'Almost—matching heat with heat turns it into a spectacle.'
    },
    avoidant: {
      text: 'Pretend nothing happened, then secretly complain about them to other friends.',
      feedback: 'Almost—venting to others keeps hurt spinning in circles.'
    }
  },
  {
    situation: 'A friend borrows money and hasn’t mentioned paying it back a month later.',
    best: {
      text: 'Hey—quick check-in on the money from last month. Does sending it this week work for you?',
      feedback: 'Clear, light, and respectful—handles an awkward moment with ease.'
    },
    subtleTrap: {
      text: 'Must be nice going out to eat when you still owe me money.',
      feedback: 'Almost—indirect digs hurt the friendship more than a direct calm ask.'
    },
    avoidant: {
      text: 'Never bring it up, but quietly stop hanging out with them.',
      feedback: 'Almost—one calm check-in clears the air cleanly.'
    }
  },
  {
    situation: 'Someone close tells you honestly that you sometimes sound rushed when they share feelings.',
    best: {
      text: 'Thanks for telling me directly—I want you to feel heard, so I’ll slow down and listen better.',
      feedback: 'Rare maturity! Receiving feedback calmly is a relationship superpower.'
    },
    subtleTrap: {
      text: 'Well I’m just trying to be helpful quickly—you’re being too sensitive.',
      feedback: 'Almost—defending yourself dismisses how they actually feel.'
    },
    avoidant: {
      text: 'I’m sorry, I’m terrible at talking, I’ll just stay quiet from now on.',
      feedback: 'Almost—no need to tear yourself down; just take the loving tweak.'
    }
  },
  {
    situation: 'Two family members start arguing loudly in the living room and ask you to pick a side.',
    best: {
      text: 'I love you both, so I won’t take sides—let’s lower our voices and hear one person at a time.',
      feedback: 'True witness poise! Steady care without adding fuel to the fire.'
    },
    subtleTrap: {
      text: 'Honestly, you’re both acting childish right now—grow up!',
      feedback: 'Almost—scolding people in anger usually makes them louder.'
    },
    avoidant: {
      text: 'Quickly agree with whoever is shouting loudest just to make it stop.',
      feedback: 'Almost—calm fairness earns much deeper respect than giving in.'
    }
  },
  {
    situation: 'A friend keeps pressuring you to break a promise you made to your parents or yourself.',
    best: {
      text: 'I want to hang out, just not that way—let’s do something else we’ll both feel good about.',
      feedback: 'Strong boundary with warmth—zero preachy tone, full self-respect.'
    },
    subtleTrap: {
      text: 'You’re such a bad influence—why do you always make terrible choices?',
      feedback: 'Almost—you can hold your values firmly without shaming your friend.'
    },
    avoidant: {
      text: 'Give in quietly and feel guilty about it for the rest of the week.',
      feedback: 'Almost—protecting your self-respect feels far better than giving in.'
    }
  },
  {
    situation: 'Your plans fall apart at the last minute and you feel deeply disappointed.',
    best: {
      text: 'I’m genuinely bummed this fell through—give me a few minutes to feel it, then let’s find a plan B.',
      feedback: 'Honest and resilient—you honored your feelings without exploding.'
    },
    subtleTrap: {
      text: 'Great, the entire day is completely ruined! Everything always goes wrong!',
      feedback: 'Almost—letting frustration take the wheel steals the rest of your day.'
    },
    avoidant: {
      text: 'Snap "I’m fine!" while stomping around the room.',
      feedback: 'Almost—simply naming disappointment calmly lets it pass much faster.'
    }
  },
  {
    situation: 'You realize mid-argument that the other person actually has a good point.',
    best: {
      text: 'Wait—you’re right about that part. I was caught up defending myself, thanks for saying it.',
      feedback: 'Extraordinary strength! Choosing truth over ego turns fights into trust.'
    },
    subtleTrap: {
      text: 'Keep arguing louder anyway because you don’t want to look wrong.',
      feedback: 'Almost—winning an argument at the cost of honesty never feels good.'
    },
    avoidant: {
      text: 'Change the subject quickly and pretend you never disagreed.',
      feedback: 'Almost—simply saying "you’re right" melts tension immediately.'
    }
  },
  {
    situation: 'A friend shares exciting good news right when you are feeling stressed about your own life.',
    best: {
      text: 'I’m genuinely happy for you—tell me everything about how it happened!',
      feedback: 'Big-hearted poise! Celebrating others cleanly brings real warmth back to you.'
    },
    subtleTrap: {
      text: 'Must be nice—some of us actually have hard weeks, you know.',
      feedback: 'Almost—turning their joy into a comparison leaves both of you heavy.'
    },
    avoidant: {
      text: 'Give a dry "nice" and immediately talk about your own bad day.',
      feedback: 'Almost—pausing one minute to celebrate them first strengthens your bond.'
    }
  }
];

/**
 * Builds 6 100% static, tap-only exercises for any level (1..75),
 * grounded in relatable daily human & psychological moments (family, friends, anger, boundaries, criticism).
 */
export function buildLessonExercises(levelNumber: number): LessonExercise[] {
  const framework = getCoreFrameworkForLevel(levelNumber);
  const fIdx = framework.id - 1; // 0..9 aligned with the 10 core frameworks
  const cycle = Math.floor(Math.max(0, levelNumber - 1) / 10); // 0, 1, 2... for fresh rotation on later levels
  const seed = levelNumber * 19 + framework.id * 37;

  // Exercise 1 — Quick Spot (directly aligned to the level's core framework on cycle 0, rotated cleanly after)
  const rawSpot = QUICK_SPOT_BANK[(fIdx + cycle * 3) % QUICK_SPOT_BANK.length];
  const spotCalm: ChoiceOption = {
    id: 'calm',
    text: rawSpot.calm.text,
    isBest: true,
    feedback: rawSpot.calm.feedback
  };
  const spotReactive: ChoiceOption = {
    id: 'reactive',
    text: rawSpot.reactive.text,
    isBest: false,
    feedback: rawSpot.reactive.feedback
  };
  const spotOptions: [ChoiceOption, ChoiceOption] =
    levelNumber % 2 === 0 ? [spotCalm, spotReactive] : [spotReactive, spotCalm];

  const ex1: QuickSpotExercise = {
    type: 'quick_spot',
    stepNumber: 1,
    label: 'Quick Spot',
    situation: rawSpot.situation,
    prompt: 'Which response is calm & mature?',
    options: spotOptions
  };

  // Exercise 2 — Fill the Missing Word (directly aligned to the level's core framework on cycle 0)
  const rawFill = FILL_BLANK_BANK[(fIdx + cycle * 2) % FILL_BLANK_BANK.length];
  const fillChipsRaw = [
    ...rawFill.answers.map((word, i) => ({ id: `a-${i}`, word })),
    ...rawFill.distractors.map((word, i) => ({ id: `d-${i}`, word }))
  ];
  const ex2: FillBlankExercise = {
    type: 'fill_blank',
    stepNumber: 2,
    label: 'Fill the Blank',
    situation: rawFill.situation,
    prompt: 'Tap the right words to complete the calm reply',
    segments: rawFill.segments,
    answers: rawFill.answers,
    wordBank: deterministicShuffle(fillChipsRaw, seed + 2),
    successFeedback: rawFill.successFeedback,
    retryFeedback: rawFill.retryFeedback
  };

  // Exercise 3 — Fix the Reactive Reply
  const rawFix = FIX_REACTIVE_BANK[(fIdx + cycle * 3 + 1) % FIX_REACTIVE_BANK.length];
  const fixBase: [ChoiceOption, ChoiceOption, ChoiceOption] = [
    { id: 'best', text: rawFix.best.text, isBest: true, feedback: rawFix.best.feedback },
    { id: 'defensive', text: rawFix.defensive.text, isBest: false, feedback: rawFix.defensive.feedback },
    { id: 'passive', text: rawFix.passive.text, isBest: false, feedback: rawFix.passive.feedback }
  ];
  const ex3: FixReactiveExercise = {
    type: 'fix_reactive',
    stepNumber: 3,
    label: 'Upgrade the Reply',
    situation: rawFix.situation,
    reactiveQuote: rawFix.reactiveQuote,
    prompt: 'Tap the calm upgrade',
    options: rotate3(fixBase, levelNumber + 1)
  };

  // Exercise 4 — Build the Calm Reply (Word-Tile Arrange)
  const rawBuild = BUILD_REPLY_BANK[(fIdx + cycle * 2 + 2) % BUILD_REPLY_BANK.length];
  const indexedTiles = rawBuild.tiles.map((text, i) => ({ id: `t-${i}`, text }));
  const shuffledBuild = ensureDifferentOrder(
    deterministicShuffle(indexedTiles, seed + 4),
    indexedTiles
  );
  const ex4: BuildReplyExercise = {
    type: 'build_reply',
    stepNumber: 4,
    label: 'Build the Reply',
    situation: rawBuild.situation,
    prompt: 'Tap the tiles in order to build a calm reply',
    correctTiles: rawBuild.tiles,
    shuffledTiles: shuffledBuild,
    successFeedback: rawBuild.successFeedback,
    retryFeedback: rawBuild.retryFeedback
  };

  // Exercise 5 — Missing Word Bridge (Daily Empathy & Boundaries)
  const rawBridge = WORD_BRIDGE_BANK[(fIdx + cycle * 3 + 4) % WORD_BRIDGE_BANK.length];
  const bridgeChipsRaw = [
    ...rawBridge.answers.map((word, i) => ({ id: `ba-${i}`, word })),
    ...rawBridge.distractors.map((word, i) => ({ id: `bd-${i}`, word }))
  ];
  const ex5: FillBlankExercise = {
    type: 'word_bridge',
    stepNumber: 5,
    label: 'Word Bridge',
    situation: rawBridge.situation,
    prompt: 'Tap the words that show calm empathy or boundaries',
    segments: rawBridge.segments,
    answers: rawBridge.answers,
    wordBank: deterministicShuffle(bridgeChipsRaw, seed + 5),
    successFeedback: rawBridge.successFeedback,
    retryFeedback: rawBridge.retryFeedback
  };

  // Exercise 6 — Final Boss Choice (Daily Human Situation)
  const rawBoss = FINAL_BOSS_BANK[(fIdx + cycle * 2 + 3) % FINAL_BOSS_BANK.length];
  const bossBase: [ChoiceOption, ChoiceOption, ChoiceOption] = [
    { id: 'best', text: rawBoss.best.text, isBest: true, feedback: rawBoss.best.feedback },
    { id: 'subtle', text: rawBoss.subtleTrap.text, isBest: false, feedback: rawBoss.subtleTrap.feedback },
    { id: 'avoidant', text: rawBoss.avoidant.text, isBest: false, feedback: rawBoss.avoidant.feedback }
  ];
  const ex6: FinalBossExercise = {
    type: 'final_boss',
    stepNumber: 6,
    label: 'Final Challenge',
    situation: rawBoss.situation,
    prompt: 'Pick the wisest real-life response',
    options: rotate3(bossBase, levelNumber + 2)
  };

  return [ex1, ex2, ex3, ex4, ex5, ex6];
}
