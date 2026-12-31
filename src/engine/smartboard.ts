export interface OralRubricPoint {
  id: string;
  label: string;
  keywords: string[];
  weight: number; // total weights sum to 10
}

export interface OralMarkingResult {
  score: number;
  maxScore: 10;
  verdict: 'Excellent' | 'Good' | 'Developing' | 'Needs Review';
  breakdown: Array<{
    id: string;
    label: string;
    status: 'given' | 'partial' | 'not_given';
    earned: number;
    max: number;
  }>;
  missingAdvice: string;
}

/**
 * Pure deterministic rubric grader matching Skolra's AI Study Partner
 * point-by-point marking out of 10 with ✓ (Given), ½ (Partial), and NOT GIVEN.
 */
export function gradeOralAnswer(
  studentAnswer: string,
  points: OralRubricPoint[]
): OralMarkingResult {
  const norm = studentAnswer
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!norm) {
    return {
      score: 0,
      maxScore: 10,
      verdict: 'Needs Review',
      breakdown: points.map((p) => ({
        id: p.id,
        label: p.label,
        status: 'not_given',
        earned: 0,
        max: p.weight,
      })),
      missingAdvice: 'Say or type your answer first, then tap Mark My Answer.',
    };
  }

  let totalEarned = 0;
  const missingLabels: string[] = [];

  const breakdown = points.map((p) => {
    let matchedCount = 0;
    for (const kw of p.keywords) {
      const cleanKw = kw.toLowerCase().trim();
      if (cleanKw && norm.includes(cleanKw)) {
        matchedCount += 1;
      }
    }

    const neededForFull = Math.min(2, p.keywords.length);
    let status: 'given' | 'partial' | 'not_given' = 'not_given';
    let earned = 0;

    if (matchedCount >= neededForFull) {
      status = 'given';
      earned = p.weight;
    } else if (matchedCount >= 1) {
      status = 'partial';
      earned = Math.round((p.weight / 2) * 10) / 10;
      missingLabels.push(p.label);
    } else {
      status = 'not_given';
      earned = 0;
      missingLabels.push(p.label);
    }

    totalEarned += earned;
    return {
      id: p.id,
      label: p.label,
      status,
      earned,
      max: p.weight,
    };
  });

  const score = Math.min(10, Math.round(totalEarned * 10) / 10);
  const verdict: OralMarkingResult['verdict'] =
    score >= 8.5
      ? 'Excellent'
      : score >= 6.5
        ? 'Good'
        : score >= 4
          ? 'Developing'
          : 'Needs Review';

  const missingAdvice =
    missingLabels.length === 0
      ? 'Full marks! You hit every key marking-scheme point cleanly.'
      : `Next time, explicitly mention: ${missingLabels.slice(0, 2).join('; ')}.`;

  return {
    score,
    maxScore: 10,
    verdict,
    breakdown,
    missingAdvice,
  };
}

export function buildLocalRaiseHandReply(
  question: string,
  lessonTitle: string,
  simplerMode: boolean,
  teacherName: string,
  keyConcept: string
): string {
  const q = question.trim();
  if (!q) {
    return `${teacherName}: Please type your question about ${lessonTitle} and I will explain it step by step.`;
  }
  if (simplerMode) {
    return `${teacherName} (Simpler explanation): Great question! Think of "${lessonTitle}" in everyday terms: ${keyConcept} Whenever JAMB or WAEC asks about "${q}", go back to that one core rule first before checking the options.`;
  }
  return `${teacherName}: Good question on "${q}". In ${lessonTitle}, examiners always test this exact principle: ${keyConcept} Check the labelled step on the chalkboard and verify which quantity or structure changes first.`;
}
