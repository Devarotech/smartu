import type { CompletenessLabel, KeyAuthority, OptionExplanation, QuestionRecord } from './types.ts';

/**
 * Highlights high-stakes exam condition words that WAEC & JAMB examiners use to flip answers.
 */
const EXAM_CONDITION_WORDS = [
  'except',
  'not',
  'least',
  'most',
  'at rest',
  'starts from rest',
  'constant temperature',
  'constant pressure',
  'constant volume',
  'uniformly',
  'uniform velocity',
  'incorrect',
  'false',
  'true',
  'nearest',
  'opposite',
  'directly proportional',
  'inversely proportional',
  'in series',
  'in parallel',
  'standard temperature',
  'stp',
  'excess',
  'limiting',
  'all of the following except',
];

export function extractConditionClues(stem: string): string[] {
  const lower = stem.toLowerCase();
  const found: string[] = [];
  for (const phrase of EXAM_CONDITION_WORDS) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(lower)) {
      found.push(phrase);
    }
  }
  return found.slice(0, 4);
}

/**
 * Subject-adapted verification guidance (Master Prompt Section 6).
 */
export function getSubjectVerificationNote(subject: string, format: string): string {
  const sub = subject.toLowerCase();
  if (format === 'wassce_theory') {
    return 'WASSCE Theory check: Underline the command word (Define, State, Explain, Calculate), show every substitution line for M1 method marks, and state units on your final A1 line.';
  }
  if (format === 'practical_style') {
    return 'WAEC Practical check: Record readings to consistent decimal places, label graph axes with units, choose a scale using >50% of the grid, and state two realistic precautions in past tense.';
  }
  if (sub.includes('physics') || sub.includes('math')) {
    return 'Physics/Maths check: Confirm all quantities are converted to SI units before substituting, check +/− signs, and verify whether the answer’s size and unit make physical sense.';
  }
  if (sub.includes('chemistry')) {
    return 'Chemistry check: Verify the equation is balanced, check oxidation states/charges, confirm physical states (s, l, g, aq), and match the exact mole ratio before computing.';
  }
  if (sub.includes('biology') || sub.includes('agric')) {
    return 'Biology check: Link each structure directly to its biological function and separate look-alike terms (e.g. mitosis vs meiosis, xylem vs phloem) before picking.';
  }
  if (sub.includes('english') || sub.includes('literature')) {
    return 'English/Literature check: Anchor your choice in the exact wording and tone of the passage or sentence—never rely on outside assumptions when context narrows the meaning.';
  }
  return 'Exam check: Define the core concept first, eliminate options that confuse related terms, and verify your choice against the exact Nigerian or syllabus context in the question.';
}

const SKILL_MNEMONICS: Record<string, string> = {
  phy_kinematics_distance:
    'SUVAT + FIT: Always list S, U, V, A, T first. Use FIT = (Final − Initial) ÷ Time for acceleration, and never set U = 0 unless the question says "from rest".',
  phy_ohms_law_circuits:
    'V-I-R Triangle (Very Important Rule): Cover what you want—V = I×R, I = V÷R, R = V÷I. Series = Same current; Parallel = Same voltage.',
  phy_waves_optics:
    'V = fλ ("Very Fast Light"): Frequency stays constant across media; speed and wavelength change together.',
  math_quadratic_roots:
    'S-P Sign Flip: For ax² + bx + c = 0, once factored as (x − r₁)(x − r₂) = 0, always flip the signs inside each bracket to read the roots.',
  math_logarithms_indices:
    'Log turns Times into Plus, Divide into Minus, and Power jumps to the Front—only when bases match!',
  math_probability_stats:
    'AND = Multiply (independent events); OR = Add (mutually exclusive events). Always check "with" vs "without replacement".',
  chem_mole_stoichiometry:
    'Mass → Moles → Ratio → Target ("My Mother Reads Textbooks"): Never compare masses directly; convert to moles first.',
  chem_acids_bases_redox:
    'OIL RIG (Oxidation Is Loss, Reduction Is Gain of electrons) & AN OX / RED CAT (Anode = Oxidation, Cathode = Reduction).',
  bio_cell_transport_genetics:
    'O-W-S (Osmosis moves Water through a Semi-permeable membrane from dilute to concentrated solution).',
  eng_concord_register:
    'Find the True Subject Head: Cross out "together with / as well as / along with" phrases before matching singular/plural verb.',
  eng_comprehension_lexis:
    'Replace-and-Read Test: Plug your chosen option straight back into the sentence to verify tone, grammar, and exact context.',
  econ_demand_elasticity:
    'PED = %ΔQ ÷ %ΔP ("Quantity on Top, Price at the Bottom"): > 1 is Elastic (luxury/many substitutes), < 1 is Inelastic (necessity).',
  gov_constitution_organs:
    'L-E-J Triad: Legislature Makes laws, Executive Implements laws, Judiciary Interprets laws.',
};

export function buildMemoryTrick(question: QuestionRecord): string {
  if (question.memoryTrick && question.memoryTrick.trim()) {
    return question.memoryTrick.trim();
  }
  const bySkill = SKILL_MNEMONICS[question.skillId];
  if (bySkill) return bySkill;
  return `Recall cue for ${question.topic}: "${question.cue.replace(/\.$/, '')}" — pause 3 seconds to apply this check before shading your answer.`;
}

export function buildWatchOutAction(
  question: QuestionRecord,
  selectedExplanation: OptionExplanation | null
): string {
  if (question.watchOutAction && question.watchOutAction.trim()) {
    return question.watchOutAction.trim();
  }
  if (selectedExplanation?.misconceptionLabel) {
    return `Trap: ${selectedExplanation.misconceptionLabel}. Next time, underline the key condition in the question and apply "${question.cue}" before picking an option.`;
  }
  return `Before selecting an option on ${question.topic}, write down the key condition and check "${question.cue}" so distractors cannot pull you off course.`;
}

export function buildKeyTakeaway(question: QuestionRecord): string {
  if (question.keyTakeaway && question.keyTakeaway.trim()) {
    return question.keyTakeaway.trim();
  }
  const firstSentence = question.plainEnglish.split(/(?<=[.!?])\s+/)[0] || question.plainEnglish;
  return firstSentence.trim();
}

export function buildAnalogyBoundaryNote(subject: string): string {
  const sub = subject.toLowerCase();
  if (sub.includes('physics') || sub.includes('chemistry') || sub.includes('math')) {
    return 'Limit of analogy: Everyday examples build intuition, but always substitute exact formulas and SI units in the exam hall.';
  }
  return 'Limit of analogy: Use the everyday picture to remember the principle, then state the formal syllabus definition in your exam response.';
}

export function formatCompletenessBadge(status?: CompletenessLabel | string): {
  label: string;
  shortDesc: string;
  tone: 'emerald' | 'amber' | 'sky' | 'slate';
} {
  switch (status) {
    case 'complete_paper':
      return {
        label: 'Complete paper',
        shortDesc: 'Verified sequence, figures, and full question count checked.',
        tone: 'emerald',
      };
    case 'partial_paper':
      return {
        label: 'Partial paper',
        shortDesc: 'Verified subset — some items or figures from the original sitting are missing.',
        tone: 'amber',
      };
    case 'year_collection':
      return {
        label: 'Year collection',
        shortDesc: 'Questions attributed to this year across versions; completeness not guaranteed.',
        tone: 'sky',
      };
    case 'original_practice':
    default:
      return {
        label: 'Original practice',
        shortDesc: 'Syllabus-aligned practice written for SmartYou (not assigned an invented past-paper year).',
        tone: 'slate',
      };
  }
}

export function formatKeyAuthorityLabel(authority?: KeyAuthority | string): string {
  switch (authority) {
    case 'official_marking_scheme':
      return 'Official marking scheme';
    case 'publisher_key':
      return 'Publisher answer key (cross-checked)';
    case 'smartyou_verified_solution':
    default:
      return 'SmartYou verified solution';
  }
}

export interface SessionSummaryInputItem {
  questionId: string;
  subject: string;
  topic: string;
  outcome: 'correct' | 'incorrect' | 'skipped';
  unresolved?: boolean;
  misconceptionLabel?: string | null;
  isRetry?: boolean;
}

export interface StudySessionSummary {
  correct: number;
  incorrect: number;
  skipped: number;
  unresolved: number;
  retries: number;
  scoredDenominator: number;
  accuracyPercent: number;
  denominatorExplanation: string;
  recurringErrors: Array<{ label: string; count: number }>;
  nextThreeActions: string[];
  copyableProgressSummary: string;
}

/**
 * Generates the Master Prompt Section 9 End-of-Session Summary, explicitly excluding
 * unresolved/conflicting items from the scoring denominator.
 */
export function buildSessionSummary(params: {
  sessionTitle: string;
  exam: string;
  items: SessionSummaryInputItem[];
}): StudySessionSummary {
  const { sessionTitle, exam, items } = params;
  let correct = 0;
  let incorrect = 0;
  let skipped = 0;
  let unresolved = 0;
  let retries = 0;

  const errorCounts = new Map<string, number>();
  const weakTopicCounts = new Map<string, number>();

  for (const item of items) {
    if (item.isRetry) {
      retries += 1;
      continue;
    }
    if (item.unresolved) {
      unresolved += 1;
      continue;
    }
    if (item.outcome === 'correct') {
      correct += 1;
    } else if (item.outcome === 'skipped') {
      skipped += 1;
      weakTopicCounts.set(`${item.subject}: ${item.topic}`, (weakTopicCounts.get(`${item.subject}: ${item.topic}`) || 0) + 1);
    } else {
      incorrect += 1;
      weakTopicCounts.set(`${item.subject}: ${item.topic}`, (weakTopicCounts.get(`${item.subject}: ${item.topic}`) || 0) + 1);
      if (item.misconceptionLabel) {
        errorCounts.set(item.misconceptionLabel, (errorCounts.get(item.misconceptionLabel) || 0) + 1);
      }
    }
  }

  const scoredDenominator = correct + incorrect + skipped;
  const accuracyPercent =
    scoredDenominator > 0 ? Math.round((correct / scoredDenominator) * 100) : 0;

  const denominatorExplanation =
    unresolved > 0
      ? `Scored out of ${scoredDenominator} resolved first-attempt item${scoredDenominator === 1 ? '' : 's'} (${unresolved} disputed/unresolved item${unresolved === 1 ? '' : 's'} excluded from your score${retries > 0 ? `; ${retries} retry attempt${retries === 1 ? '' : 's'} tracked separately` : ''}).`
      : `Scored out of ${scoredDenominator} first-attempt item${scoredDenominator === 1 ? '' : 's'} (correct + incorrect + skipped${retries > 0 ? `; ${retries} retry attempt${retries === 1 ? '' : 's'} tracked separately without altering your original score` : ''}).`;

  const recurringErrors = Array.from(errorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([label, count]) => ({ label, count }));

  const topWeakTopics = Array.from(weakTopicCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([topic]) => topic);

  const nextThreeActions: string[] = [];
  if (topWeakTopics[0]) {
    nextThreeActions.push(
      `Re-attempt 5 fresh untimed questions on ${topWeakTopics[0]} and read all 4 option explanations.`
    );
  }
  if (recurringErrors[0]) {
    nextThreeActions.push(
      `Turn your recurring trap ("${recurringErrors[0].label}") into a spaced-repetition flashcard and review it tomorrow.`
    );
  }
  if (skipped > 0) {
    nextThreeActions.push(
      `Revisit the ${skipped} skipped question${skipped === 1 ? '' : 's'} using a first-step hint before checking the worked solution.`
    );
  }
  while (nextThreeActions.length < 3) {
    const fallbacks = [
      `Run a timed ${exam} mini-sprint (10 questions) on your target subject to build exam-hall pacing.`,
      'Review your saved flashcards and bookmarked questions for 10 minutes before your next mock.',
      'Attempt one fresh Original Practice twin question on each missed topic to prove independent mastery.',
    ];
    const nextFallback = fallbacks[nextThreeActions.length];
    if (nextFallback) nextThreeActions.push(nextFallback);
    else break;
  }

  const dateStr = new Date().toISOString().slice(0, 10);
  const copyableProgressSummary = [
    `SmartYou Study Summary (${dateStr}) — ${sessionTitle} [${exam}]`,
    `Score: ${correct}/${scoredDenominator} (${accuracyPercent}%) | Incorrect: ${incorrect} | Skipped: ${skipped} | Unresolved excluded: ${unresolved}${retries > 0 ? ` | Separate retries: ${retries}` : ''}`,
    recurringErrors.length > 0
      ? `Recurring traps: ${recurringErrors.map((e) => `${e.label} (${e.count}x)`).join('; ')}`
      : topWeakTopics.length > 0
        ? `Topics to revisit: ${topWeakTopics.join(', ')}`
        : 'Recurring traps: None detected in this session — ready for harder application questions.',
    `Next 3 actions: 1) ${nextThreeActions[0]} 2) ${nextThreeActions[1]} 3) ${nextThreeActions[2]}`,
  ].join('\n');

  return {
    correct,
    incorrect,
    skipped,
    unresolved,
    retries,
    scoredDenominator,
    accuracyPercent,
    denominatorExplanation,
    recurringErrors,
    nextThreeActions: nextThreeActions.slice(0, 3),
    copyableProgressSummary,
  };
}

export const REFERENCE_STUDY_SITES = [
  {
    name: 'WAEC Nigeria e-Learning',
    url: 'https://waeconline.org.ng/e-Learning/Physics/Physmain.html',
    focus: 'Official Chief Examiner observations, common candidate weaknesses, and expected responses.',
  },
  {
    name: 'EduPREP NG',
    url: 'https://www.eduprep.ng/past-questions',
    focus: 'Option-by-option explanations and worked past-question examples.',
  },
  {
    name: 'Stepwise',
    url: 'https://stepwise.ng/papers/',
    focus: 'Year ranges, complete-paper filters, worked solutions, and exam traps.',
  },
  {
    name: 'Renance',
    url: 'https://renance.app/practice/jamb/',
    focus: 'Long-running subject archives for both JAMB UTME and WAEC WASSCE.',
  },
  {
    name: 'PrepBee',
    url: 'https://mariobee.com/prepbee',
    focus: 'Memory tricks and follow-up practice after mistakes.',
  },
  {
    name: 'Class54',
    url: 'https://class54.com/',
    focus: 'Mobile-first CBT practice and explanations of selected answers.',
  },
];
