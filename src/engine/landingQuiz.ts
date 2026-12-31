export interface VernierReading {
  observedMm: number;
  observedCm: number;
  msrCm: number;
  vernierDivision: number;
  vsrCm: number;
  zeroErrorMm: number;
  zeroErrorCm: number;
  adjustmentKind: 'none' | 'subtract' | 'add';
  adjustmentLabel: string;
  adjustmentValueLabel: string;
  trueReadingCm: number;
}

export interface VernierQuickCheck {
  prompt: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  correctExplanation: string;
  wrongExplanation: string;
}

/**
 * Pure Vernier Caliper reading math using integer hundredths of a centimetre
 * to prevent binary floating-point rounding drift.
 */
export function calculateVernierReading(observedMm: number, zeroErrorMm: number): VernierReading {
  const clampedMm = Math.max(0, Math.min(50, Number(observedMm) || 0));
  const observedHundredths = Math.round(clampedMm * 10); // e.g. 24.7 mm -> 247 hundredths of cm (2.47 cm)
  const zeroErrorHundredths = Math.round((Number(zeroErrorMm) || 0) * 10); // e.g. +0.3 mm -> +3 (+0.03 cm)

  const msrTenths = Math.floor(observedHundredths / 10); // 24 -> 2.4 cm
  const vernierDivision = observedHundredths % 10; // 7 -> 0.07 cm

  const observedCm = observedHundredths / 100;
  const msrCm = msrTenths / 10;
  const vsrCm = vernierDivision / 100;
  const zeroErrorCm = zeroErrorHundredths / 100;

  const trueHundredths = Math.max(0, observedHundredths - zeroErrorHundredths);
  const trueReadingCm = trueHundredths / 100;

  let adjustmentKind: 'none' | 'subtract' | 'add' = 'none';
  let adjustmentLabel = 'Zero Error Adjustment';
  let adjustmentValueLabel = 'No correction';

  if (zeroErrorHundredths > 0) {
    adjustmentKind = 'subtract';
    adjustmentLabel = 'Zero Error Adjustment (subtract)';
    adjustmentValueLabel = `−${Math.abs(zeroErrorCm).toFixed(2)} cm`;
  } else if (zeroErrorHundredths < 0) {
    adjustmentKind = 'add';
    adjustmentLabel = 'Zero Error Adjustment (add)';
    adjustmentValueLabel = `+${Math.abs(zeroErrorCm).toFixed(2)} cm`;
  }

  return {
    observedMm: observedHundredths / 10,
    observedCm,
    msrCm,
    vernierDivision,
    vsrCm,
    zeroErrorMm: zeroErrorHundredths / 10,
    zeroErrorCm,
    adjustmentKind,
    adjustmentLabel,
    adjustmentValueLabel,
    trueReadingCm,
  };
}

export function getVernierQuickCheck(zeroErrorMm: number): VernierQuickCheck {
  const zeroErrorHundredths = Math.round((Number(zeroErrorMm) || 0) * 10);
  const absCm = (Math.abs(zeroErrorHundredths) / 100).toFixed(2);

  if (zeroErrorHundredths > 0) {
    return {
      prompt: `Your caliper currently has a positive zero error (+${absCm} cm). To get the true diameter, you must:`,
      options: [
        { id: 'subtract', label: `Subtract ${absCm} cm` },
        { id: 'add', label: `Add ${absCm} cm` },
      ],
      correctId: 'subtract',
      correctExplanation: `Spot on! Positive zero error (+${absCm} cm) means the scale starts ahead of zero, so subtract ${absCm} cm from the observed reading.`,
      wrongExplanation: `Careful — a positive zero error (+${absCm} cm) inflates every reading, so you must subtract it (True = Observed − Zero Error).`,
    };
  }

  if (zeroErrorHundredths < 0) {
    return {
      prompt: `Your caliper currently has a negative zero error (−${absCm} cm). To get the true diameter, you must:`,
      options: [
        { id: 'add', label: `Add ${absCm} cm` },
        { id: 'subtract', label: `Subtract ${absCm} cm` },
      ],
      correctId: 'add',
      correctExplanation: `Correct! Negative zero error (−${absCm} cm) means the jaws close behind zero, so add ${absCm} cm (Observed − (−${absCm}) = Observed + ${absCm}).`,
      wrongExplanation: `Watch the sign — subtracting a negative zero error adds ${absCm} cm back to the observed reading.`,
    };
  }

  return {
    prompt: `Your caliper currently has zero error = 0.00 cm (aligned cleanly at zero). What correction is needed?`,
    options: [
      { id: 'none', label: 'No correction needed' },
      { id: 'subtract', label: 'Subtract 0.01 cm' },
    ],
    correctId: 'none',
    correctExplanation:
      'Exactly right — when the main and vernier zeros align cleanly (0.00 cm), the observed reading is already the true reading.',
    wrongExplanation:
      'No adjustment is needed when zero error is 0.00 cm; only apply a correction when the zero marks are offset.',
  };
}

// ============================================================
// PER-SUBJECT QUIZ SESSION STATE (NEVER SILENTLY WIPES PROGRESS)
// ============================================================

export interface SubjectQuizState {
  answersById: Record<string, string>;
  activeIdx: number;
}

export type QuizProgressStore = Record<string, SubjectQuizState>;

export function getSubjectState(store: QuizProgressStore, subjectKey: string): SubjectQuizState {
  return store[subjectKey] || { answersById: {}, activeIdx: 0 };
}

/**
 * Records an answer by stable question ID for a specific subject set.
 * If the question was already answered, returns the existing store unchanged so
 * returning to an answered question can never double-score or mutate history.
 */
export function recordSubjectAnswer(
  store: QuizProgressStore,
  subjectKey: string,
  questionId: string,
  chosenOption: string
): QuizProgressStore {
  const existing = getSubjectState(store, subjectKey);
  if (existing.answersById[questionId]) {
    return store;
  }
  return {
    ...store,
    [subjectKey]: {
      ...existing,
      answersById: {
        ...existing.answersById,
        [questionId]: chosenOption,
      },
    },
  };
}

export function setSubjectActiveIndex(
  store: QuizProgressStore,
  subjectKey: string,
  nextIdx: number,
  questionCount: number
): QuizProgressStore {
  const existing = getSubjectState(store, subjectKey);
  const clamped = questionCount > 0 ? Math.max(0, Math.min(questionCount - 1, nextIdx)) : 0;
  if (existing.activeIdx === clamped && store[subjectKey]) {
    return store;
  }
  return {
    ...store,
    [subjectKey]: {
      ...existing,
      activeIdx: clamped,
    },
  };
}

export function resetSubjectState(
  store: QuizProgressStore,
  subjectKey: string
): QuizProgressStore {
  return {
    ...store,
    [subjectKey]: {
      answersById: {},
      activeIdx: 0,
    },
  };
}

export function computeQuizScore(
  questions: Array<{ id: string; correctOption: string }>,
  answersById: Record<string, string>
): { answered: number; correct: number; total: number } {
  let answered = 0;
  let correct = 0;
  const seen = new Set<string>();
  for (const q of questions) {
    if (seen.has(q.id)) continue;
    seen.add(q.id);
    const pick = answersById[q.id];
    if (pick) {
      answered += 1;
      if (pick === q.correctOption) {
        correct += 1;
      }
    }
  }
  return { answered, correct, total: seen.size };
}

export function buildOneSentenceFeedback(
  question: {
    correctOption: string;
    plainEnglish?: string;
    commonTrap?: string;
    optionExplanations?: Record<string, string>;
  },
  chosenOption: string
): { isCorrect: boolean; headline: string; summary: string } {
  const isCorrect = chosenOption === question.correctOption;
  const rawExplanation =
    question.optionExplanations?.[chosenOption] ||
    question.plainEnglish ||
    question.commonTrap ||
    '';
  const firstSentence =
    rawExplanation
      .replace(/\s+/g, ' ')
      .trim()
      .split(/(?<=[.!?])\s+/)[0] ||
    (isCorrect
      ? 'You applied the right principle and avoided the common exam distractor.'
      : `Option ${question.correctOption} matches the syllabus principle; open the worked steps below to see why.`);

  return {
    isCorrect,
    headline: isCorrect
      ? `Correct — Option ${question.correctOption}.`
      : `You chose ${chosenOption}. ${question.correctOption} is correct.`,
    summary: firstSentence,
  };
}

export interface PracticeFollowUpCheck {
  prompt: string;
  options: Array<{ id: 'a' | 'b'; label: string }>;
  correctId: 'a' | 'b';
  correctFeedback: string;
  wrongFeedback: string;
}

/**
 * Generates a short, deterministic mastery follow-up check for any answered Mixed Practice item
 * so students immediately test whether they grasped the underlying rule before advancing.
 */
export function buildPracticeFollowUpCheck(question: {
  id: string;
  subject: string;
  stem: string;
  examCue?: string;
  commonTrap?: string;
  correctOption: string;
}): PracticeFollowUpCheck {
  const stemLower = question.stem.toLowerCase();
  const subjectLower = question.subject.toLowerCase();

  if (
    subjectLower.includes('physics') &&
    (stemLower.includes('accelerates') || stemLower.includes('rest') || stemLower.includes('velocity'))
  ) {
    return {
      prompt: 'Quick follow-up: A bus accelerates uniformly from rest to 12 m/s in 6 s. Distance covered?',
      options: [
        { id: 'a', label: '36 m (average speed 6 m/s × 6 s)' },
        { id: 'b', label: '72 m (final speed 12 m/s × 6 s)' },
      ],
      correctId: 'a',
      correctFeedback: 'Locked in — average speed is (0 + 12) ÷ 2 = 6 m/s, so 6 × 6 = 36 m.',
      wrongFeedback: 'Watch out — 72 m uses the final speed for the whole trip. Halve 12 m/s first to get 6 m/s × 6 s = 36 m.',
    };
  }

  if (subjectLower.includes('english')) {
    return {
      prompt: 'Quick follow-up: Which habit protects marks on similar Use of English items?',
      options: [
        { id: 'a', label: 'Match the grammatical rule & context clue before picking' },
        { id: 'b', label: 'Pick the option that sounds longest or most formal' },
      ],
      correctId: 'a',
      correctFeedback: 'Spot on — WAEC & UTME English distractors rely on familiar-sounding phrases that break agreement or meaning.',
      wrongFeedback: 'Careful — examiners often put the trap inside the most formal-sounding option. Check grammar & context first.',
    };
  }

  if (subjectLower.includes('math')) {
    return {
      prompt: 'Quick follow-up: What is the safest way to avoid sign or formula slips on this skill?',
      options: [
        { id: 'a', label: 'Write the governing formula first, then substitute values step by step' },
        { id: 'b', label: 'Combine steps mentally to save time and pick the closest number' },
      ],
      correctId: 'a',
      correctFeedback: 'Correct — writing the base formula first eliminates the top WAEC/JAMB arithmetic distractors.',
      wrongFeedback: 'Mental shortcuts are where examiners place distractors (off by a factor of 2 or sign). Write the formula first.',
    };
  }

  const cueText = question.examCue
    ? question.examCue.replace(/\s+/g, ' ').trim()
    : `Apply the core ${question.subject} principle tested in Option ${question.correctOption}`;

  return {
    prompt: `Quick follow-up: When a similar ${question.subject} question appears in the exam, what should you check first?`,
    options: [
      { id: 'a', label: cueText },
      { id: 'b', label: 'Rely on surface keywords without checking the syllabus rule' },
    ],
    correctId: 'a',
    correctFeedback: 'Well done — keeping that exam cue in mind prevents repeat distractor errors.',
    wrongFeedback: `Not quite — anchor on the rule: ${cueText}`,
  };
}

// ============================================================
// HERO LIVE PHYSICS MOTION EXPERIENCE + SAVED ATTEMPT HANDOFF
// ============================================================

export interface HeroMotionQuestion {
  id: string;
  code: string;
  label: string;
  stem: string;
  options: Record<'A' | 'B' | 'C' | 'D', string>;
  correctOption: 'A' | 'B' | 'C' | 'D';
  shortFeedbackByOption: Record<'A' | 'B' | 'C' | 'D', string>;
  formulaLine: string;
  workedSolution: string;
  danfoAnalogy: string;
  optionAudit: Record<'A' | 'B' | 'C' | 'D', string>;
}

export const HERO_PHYSICS_PRIMARY: HeroMotionQuestion = {
  id: 'hero-physics-motion-01',
  code: '01',
  label: 'PHYSICS / MOTION',
  stem: 'A car accelerates uniformly from rest to 20 m/s in 5 s. How far does it travel?',
  options: {
    A: '4 m',
    B: '50 m',
    C: '100 m',
    D: '10 m',
  },
  correctOption: 'B',
  shortFeedbackByOption: {
    A: 'You divided 20 by 5, which gives acceleration (4 m/s²), not distance. Use average speed × time: 10 m/s × 5 s.',
    B: 'You used average speed instead of final speed. Because the car starts from rest, average speed is (0 + 20) ÷ 2 = 10 m/s.',
    C: 'You used the final speed for all 5 s. The car starts at rest, so its average speed is 10 m/s.',
    D: '10 m/s is the average speed, not the distance. Multiply average speed by the 5 s travel time to get distance.',
  },
  formulaLine: '10 m/s × 5 s = 50 m',
  workedSolution:
    'Initial velocity u = 0 m/s, final velocity v = 20 m/s, time t = 5 s. Under uniform acceleration, s = ((u + v) / 2) × t = ((0 + 20) / 2) × 5 = 10 × 5 = 50 m. Equivalently, a = (20 − 0) / 5 = 4 m/s², so s = ut + ½at² = 0 + ½(4)(25) = 50 m.',
  danfoAnalogy:
    'Think of a danfo pulling out of Ojuelegba bus stop from rest: it does not jump straight to 20 m/s in the first second. It builds up steadily from 0 to 20 m/s, so over those 5 seconds it covers the same ground as cruising steadily at the halfway speed of 10 m/s.',
  optionAudit: {
    A: '4 m confuses distance with acceleration: a = 20 ÷ 5 = 4 m/s².',
    B: 'Correct: s = ((0 + 20) / 2) × 5 = 50 m.',
    C: 'Trap: uses s = v × t = 20 × 5 = 100 m, forgetting the car started from rest.',
    D: 'Trap: stops halfway after computing average speed (10 m/s) without multiplying by 5 s.',
  },
};

export const HERO_PHYSICS_FOLLOWUP: HeroMotionQuestion = {
  id: 'hero-physics-motion-02',
  code: '02',
  label: 'PHYSICS / MOTION · FRESH EXAMPLE',
  stem: 'A bus accelerates uniformly from rest to 12 m/s in 6 s. How far does it travel?',
  options: {
    A: '18 m',
    B: '36 m',
    C: '72 m',
    D: '2 m',
  },
  correctOption: 'B',
  shortFeedbackByOption: {
    A: 'Check your multiplication: average speed is (0 + 12) ÷ 2 = 6 m/s, and 6 m/s × 6 s = 36 m, not 18 m.',
    B: 'You nailed average speed on a fresh problem. Average speed is (0 + 12) ÷ 2 = 6 m/s, so distance is 6 m/s × 6 s = 36 m.',
    C: 'You used the final speed (12 m/s) for the whole 6 s again. Let’s review average speed: from rest to 12 m/s averages 6 m/s.',
    D: '12 ÷ 6 = 2 m/s² is the acceleration. Multiply the average speed (6 m/s) by 6 s to find distance.',
  },
  formulaLine: '6 m/s × 6 s = 36 m',
  workedSolution:
    'Initial velocity u = 0 m/s, final velocity v = 12 m/s, time t = 6 s. Average speed = (0 + 12) / 2 = 6 m/s. Distance s = 6 m/s × 6 s = 36 m.',
  danfoAnalogy:
    'Just like the car leaving a stop, the bus starts at 0 m/s and reaches 12 m/s only at the 6-second mark—so its halfway speed across those 6 seconds is 6 m/s.',
  optionAudit: {
    A: 'Trap: halves the answer twice (36 ÷ 2 = 18 m).',
    B: 'Correct: s = ((0 + 12) / 2) × 6 = 36 m.',
    C: 'Trap: multiplies final speed by time (12 × 6 = 72 m) instead of average speed.',
    D: 'Trap: computes acceleration (12 ÷ 6 = 2 m/s²) instead of distance.',
  },
};

export interface SavedHeroAttempt {
  primaryPick: 'A' | 'B' | 'C' | 'D' | null;
  primaryCorrect: boolean;
  followUpPick: 'A' | 'B' | 'C' | 'D' | null;
  followUpCorrect: boolean;
  needsAverageSpeedReview: boolean;
  savedAt: string;
}

export const PENDING_HERO_ATTEMPT_KEY = 'smartyou_pending_hero_attempt_v1';

export function buildSavedHeroAttempt(
  primaryPick: 'A' | 'B' | 'C' | 'D' | null,
  followUpPick: 'A' | 'B' | 'C' | 'D' | null,
  nowIso: string = new Date().toISOString()
): SavedHeroAttempt {
  const primaryCorrect = primaryPick === HERO_PHYSICS_PRIMARY.correctOption;
  const followUpCorrect = followUpPick === HERO_PHYSICS_FOLLOWUP.correctOption;
  const needsAverageSpeedReview =
    followUpPick !== null ? !followUpCorrect : primaryPick !== null && !primaryCorrect;

  return {
    primaryPick,
    primaryCorrect,
    followUpPick,
    followUpCorrect,
    needsAverageSpeedReview,
    savedAt: nowIso,
  };
}
