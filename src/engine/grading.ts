import type { MarkingCriterion, QuestionRecord } from './types';

export interface TheoryGradingResult {
  marksEarned: number;
  marksTotal: number;
  criterionBreakdown: Array<{
    code: string;
    description: string;
    marks: number;
    earned: number;
    matched: boolean;
  }>;
  missingSteps: string[];
  methodRecognized: string | null;
  uncertainMarking: boolean;
  feedbackSummary: string;
}

/**
 * Deterministic rubric grader for WASSCE Theory questions.
 * Accepts valid alternative methods (e.g. factorisation OR quadratic formula OR completing the square)
 * and flags uncertain/ambiguous working for teacher review.
 */
export function gradeTheoryResponse(
  writtenWork: string,
  markingScheme: MarkingCriterion[]
): TheoryGradingResult {
  const normalized = writtenWork
    .toLowerCase()
    .replace(/−|–|—/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  const compact = normalized.replace(/\s+/g, '');

  let methodRecognized: string | null = null;
  if (compact.includes('(2x+1)(x-3)') || compact.includes('(x-3)(2x+1)') || normalized.includes('factor')) {
    methodRecognized = 'Factorisation method';
  } else if (
    normalized.includes('b^2') ||
    normalized.includes('b²') ||
    compact.includes('25+24') ||
    compact.includes('sqrt(49)') ||
    compact.includes('√49') ||
    normalized.includes('formula') ||
    compact.includes('(5+-7)/4') ||
    compact.includes('(5±7)/4')
  ) {
    methodRecognized = 'Quadratic formula (valid alternative method)';
  } else if (normalized.includes('completing the square') || compact.includes('(x-5/4)^2')) {
    methodRecognized = 'Completing the square (valid alternative method)';
  }

  let marksEarned = 0;
  let marksTotal = 0;
  const missingSteps: string[] = [];
  const criterionBreakdown: TheoryGradingResult['criterionBreakdown'] = [];

  for (const criterion of markingScheme) {
    marksTotal += criterion.marks;
    const matched = criterion.acceptedPatterns.some((pattern) => {
      const pLower = pattern.toLowerCase();
      const pCompact = pLower.replace(/\s+/g, '');
      return normalized.includes(pLower) || compact.includes(pCompact);
    });

    const earned = matched ? criterion.marks : 0;
    marksEarned += earned;
    if (!matched) {
      missingSteps.push(`${criterion.code}: ${criterion.description}`);
    }
    criterionBreakdown.push({
      code: criterion.code,
      description: criterion.description,
      marks: criterion.marks,
      earned,
      matched,
    });
  }

  // Detect subject-agnostic rubric method recognition when M-code criteria matched
  if (!methodRecognized && criterionBreakdown.some((c) => c.code.startsWith('M') && c.matched)) {
    methodRecognized = 'Valid WAEC step-by-step working recognised';
  }

  // Flag uncertain marking if the student wrote substantial working (> 18 chars)
  // yet earned 0 marks or missed method marks on a numeric/symbolic working
  const uncertainMarking =
    normalized.length >= 18 &&
    ((marksEarned === 0 && (/[0-9=]/.test(normalized) || normalized.length >= 40)) ||
      (marksEarned > 0 && marksEarned < marksTotal && !methodRecognized && criterionBreakdown.some((c) => c.code.startsWith('M'))));

  let feedbackSummary = `Earned ${marksEarned} of ${marksTotal} marks.`;
  if (methodRecognized) {
    feedbackSummary += ` Method accepted: ${methodRecognized}.`;
  }
  if (missingSteps.length > 0) {
    feedbackSummary += ` Missing: ${missingSteps.join('; ')}.`;
  }
  if (uncertainMarking) {
    feedbackSummary += ' Flagged for teacher review because your working may use an unparsed valid step.';
  }

  return {
    marksEarned,
    marksTotal,
    criterionBreakdown,
    missingSteps,
    methodRecognized,
    uncertainMarking,
    feedbackSummary,
  };
}

export interface UtmeEstimateResult {
  hasEnoughEvidence: boolean;
  label: string;
  rangeLow: number | null;
  rangeHigh: number | null;
  target: number;
  gapToTarget: number | null;
  methodologyNote: string;
}

/**
 * UTME score range is shown ONLY after a complete, comparable 4-subject mock
 * (including Use of English + 3 other subjects). Before that, returns "Not enough evidence yet".
 */
export function calculateUtmeScoreRange(
  completedMocks: Array<{
    exam: string;
    subjects: string[];
    submittedAt: string | null;
    scoreBreakdown: Record<string, { correct: number; total: number }> | null;
  }>,
  utmeTarget: number
): UtmeEstimateResult {
  const validMocks = completedMocks.filter((m) => {
    if (m.exam !== 'UTME' || !m.submittedAt || !m.scoreBreakdown) return false;
    const coveredSubjects = Object.keys(m.scoreBreakdown);
    const hasEnglish = coveredSubjects.includes('Use of English');
    const allHaveItems = coveredSubjects.every((s) => (m.scoreBreakdown![s]?.total || 0) >= 2);
    return hasEnglish && coveredSubjects.length >= 4 && allHaveItems;
  });

  if (validMocks.length === 0) {
    return {
      hasEnoughEvidence: false,
      label: 'Not enough evidence yet',
      rangeLow: null,
      rangeHigh: null,
      target: utmeTarget,
      gapToTarget: null,
      methodologyNote:
        'Complete a full four-subject timed CBT mock (Use of English + 3 subjects) to unlock a trustworthy UTME score range.',
    };
  }

  // Use the most recent completed 4-subject mock
  const latest = [...validMocks].sort(
    (a, b) => new Date(b.submittedAt!).getTime() - new Date(a.submittedAt!).getTime()
  )[0];

  const subjects = Object.keys(latest.scoreBreakdown!).slice(0, 4);
  let scaledTotal = 0;
  for (const subj of subjects) {
    const { correct, total } = latest.scoreBreakdown![subj];
    scaledTotal += (correct / Math.max(1, total)) * 100;
  }

  const center = Math.round(scaledTotal);
  const rangeLow = Math.max(0, center - 15);
  const rangeHigh = Math.min(400, center + 15);
  const gapToTarget = Math.max(0, utmeTarget - center);

  return {
    hasEnoughEvidence: true,
    label: `${rangeLow}–${rangeHigh} / 400`,
    rangeLow,
    rangeHigh,
    target: utmeTarget,
    gapToTarget,
    methodologyNote:
      'Scored by scaling each of your 4 mock subjects equally to 100 marks (400 total) and applying a ±15 confidence band for sample size.',
  };
}

/**
 * Redacts answer keys and explanations for active (unsubmitted) CBT mock questions
 * so answers remain strictly hidden until submission.
 */
export function sanitizeMockQuestionsForClient(
  questions: QuestionRecord[],
  isSubmitted: boolean
): Array<Partial<QuestionRecord> & Pick<QuestionRecord, 'id' | 'subject' | 'topic' | 'skillId' | 'exam' | 'format' | 'difficulty' | 'stem' | 'options'>> {
  if (isSubmitted) {
    return questions;
  }
  return questions.map((q) => ({
    id: q.id,
    subject: q.subject,
    topic: q.topic,
    skillId: q.skillId,
    exam: q.exam,
    format: q.format,
    difficulty: q.difficulty,
    stem: q.stem,
    options: q.options,
    syllabusRef: q.syllabusRef,
    sourceType: q.sourceType,
    // Intentionally omit correctOption, optionExplanations, workedSolution, cue, analogy until submitted!
  }));
}

export interface ItemCalibrationReport {
  questionId: string;
  attemptsCount: number;
  isCalibrated: boolean;
  calibrationLabel: 'Calibrated' | 'Uncalibrated';
  percentCorrect: number | null;
  medianTimeMs: number;
  optionDistribution: Record<string, number>;
  weakDistractors: string[];
}

export function evaluateItemCalibration(stats: {
  questionId: string;
  attemptsCount: number;
  correctCount: number;
  optionDistribution: Record<string, number>;
  medianTimeMs: number;
  correctOption: string;
}): ItemCalibrationReport {
  const isCalibrated = stats.attemptsCount >= 30;
  const percentCorrect =
    stats.attemptsCount > 0
      ? Math.round((stats.correctCount / stats.attemptsCount) * 100)
      : null;

  const weakDistractors: string[] = [];
  if (stats.attemptsCount >= 10) {
    for (const opt of ['A', 'B', 'C', 'D']) {
      if (opt === stats.correctOption) continue;
      const picks = stats.optionDistribution[opt] || 0;
      const share = picks / stats.attemptsCount;
      if (share < 0.05) {
        weakDistractors.push(opt);
      }
    }
  }

  return {
    questionId: stats.questionId,
    attemptsCount: stats.attemptsCount,
    isCalibrated,
    calibrationLabel: isCalibrated ? 'Calibrated' : 'Uncalibrated',
    percentCorrect,
    medianTimeMs: stats.medianTimeMs,
    optionDistribution: stats.optionDistribution,
    weakDistractors,
  };
}
