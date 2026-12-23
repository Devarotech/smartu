import type { CompletenessLabel, KeyAuthority, QuestionRecord } from './types.ts';

export const PAPER_START_YEAR = 2000;
export const PAPER_END_YEAR = 2026;

export const PAPER_YEARS: number[] = Array.from(
  { length: PAPER_END_YEAR - PAPER_START_YEAR + 1 },
  (_, idx) => PAPER_END_YEAR - idx
);

export type AnnualPaperType = 'licensed_past_paper' | 'exam_style_syllabus_paper';
export type AnnualPaperPart = 'paper1_objective' | 'paper2_theory' | 'paper3_practical';

export interface AssembledAnnualPaper {
  exam: 'UTME' | 'WASSCE';
  subject: string;
  year: number;
  paperPart: AnnualPaperPart;
  paperType: AnnualPaperType;
  completenessStatus: CompletenessLabel;
  keyAuthority: KeyAuthority;
  provenanceLabel: string;
  missingNotes: string[];
  unresolvedCount: number;
  targetQuestionCount: number;
  durationSeconds: number;
  questions: QuestionRecord[];
}

export function getTargetPaperSize(exam: 'UTME' | 'WASSCE', subject: string): number {
  if (exam === 'WASSCE') return 50;
  return subject === 'Use of English' ? 60 : 40;
}

/**
 * Deterministically assembles an annual exam paper (2000–2026) with transparent
 * Section 3 completeness labels (`complete_paper`, `partial_paper`, `year_collection`, `original_practice`).
 * Never assigns invented historical years or official completeness to original syllabus practice.
 */
export function assembleAnnualPaperQuestions(params: {
  subject: string;
  exam: 'UTME' | 'WASSCE';
  year: number;
  paperPart?: AnnualPaperPart;
  publishedQuestions: QuestionRecord[];
}): AssembledAnnualPaper {
  const { subject, exam, year, publishedQuestions } = params;
  const paperPart: AnnualPaperPart = params.paperPart || 'paper1_objective';
  const clampedYear = Math.min(PAPER_END_YEAR, Math.max(PAPER_START_YEAR, Math.round(year)));

  if (paperPart === 'paper2_theory') {
    const subjectTheory = publishedQuestions
      .filter((q) => q.subject === subject && q.format === 'wassce_theory')
      .sort((a, b) => a.id.localeCompare(b.id));
    const pool =
      subjectTheory.length > 0
        ? subjectTheory
        : publishedQuestions
            .filter((q) => q.format === 'wassce_theory')
            .sort((a, b) => a.id.localeCompare(b.id));
    const offset = (clampedYear - PAPER_START_YEAR) % Math.max(1, pool.length);
    const rotated = pool.map((_, i) => pool[(offset + i) % pool.length]);
    const unresolvedCount = rotated.filter((q) => q.conflictStatus === 'unresolved').length;
    const missingNotes = [
      subjectTheory.length > 0
        ? `Official WASSCE ${clampedYear} Paper 2 (Theory) licensed scan not uploaded yet; showing verified Original Practice rubric items.`
        : `No ${subject}-specific WASSCE Paper 2 theory items uploaded yet; showing cross-subject Original Practice theory rubrics.`,
    ];
    return {
      exam: 'WASSCE',
      subject,
      year: clampedYear,
      paperPart,
      paperType: 'exam_style_syllabus_paper',
      completenessStatus: 'original_practice',
      keyAuthority: 'smartyou_verified_solution',
      provenanceLabel:
        subjectTheory.length > 0
          ? `Original Practice — WASSCE Paper 2 Theory (${subject} Rubric Bank)`
          : `Original Practice — WASSCE Paper 2 Theory (Multi-Subject Rubric Sampler)`,
      missingNotes,
      unresolvedCount,
      targetQuestionCount: rotated.length,
      durationSeconds: Math.max(900, rotated.length * 420),
      questions: rotated,
    };
  }

  if (paperPart === 'paper3_practical') {
    const subjectPrac = publishedQuestions
      .filter((q) => q.subject === subject && q.format === 'practical_style')
      .sort((a, b) => a.id.localeCompare(b.id));
    const pool =
      subjectPrac.length > 0
        ? subjectPrac
        : publishedQuestions
            .filter((q) => q.format === 'practical_style')
            .sort((a, b) => a.id.localeCompare(b.id));
    const offset = (clampedYear - PAPER_START_YEAR) % Math.max(1, pool.length);
    const rotated = pool.map((_, i) => pool[(offset + i) % pool.length]);
    const unresolvedCount = rotated.filter((q) => q.conflictStatus === 'unresolved').length;
    const missingNotes = [
      subjectPrac.length > 0
        ? `Official WAEC ${clampedYear} Paper 3 Practical readings not uploaded yet; showing clearly labelled Original Practice lab items.`
        : `No ${subject}-specific Paper 3 practical items uploaded yet; showing Alternative-to-Practical Original Practice items.`,
    ];
    return {
      exam: 'WASSCE',
      subject,
      year: clampedYear,
      paperPart,
      paperType: 'exam_style_syllabus_paper',
      completenessStatus: 'original_practice',
      keyAuthority: 'smartyou_verified_solution',
      provenanceLabel:
        subjectPrac.length > 0
          ? `Original Practice — WAEC Paper 3 Practical (${subject} Lab Series)`
          : `Original Practice — WAEC Paper 3 Alternative-to-Practical`,
      missingNotes,
      unresolvedCount,
      targetQuestionCount: rotated.length,
      durationSeconds: Math.max(900, rotated.length * 240),
      questions: rotated,
    };
  }

  const targetQuestionCount = getTargetPaperSize(exam, subject);

  // 1. Prefer verified, published official licensed past questions for this exact (exam, subject, year)
  const licensed = publishedQuestions
    .filter(
      (q) =>
        q.sourceType === 'licensed_past_question' &&
        q.subject === subject &&
        q.exam === exam &&
        q.year === clampedYear &&
        q.options !== null
    )
    .sort((a, b) => (a.questionNo ?? 9999) - (b.questionNo ?? 9999) || a.id.localeCompare(b.id));

  if (licensed.length > 0) {
    const durationSeconds = Math.max(600, licensed.length * (exam === 'UTME' ? 45 : 60));
    const hasCompleteTag =
      licensed.length >= targetQuestionCount &&
      licensed.every((q) => q.completenessStatus === 'complete_paper');
    const isPartial = licensed.length < targetQuestionCount;
    const completenessStatus: CompletenessLabel = hasCompleteTag
      ? 'complete_paper'
      : isPartial
        ? 'partial_paper'
        : 'year_collection';
    const missingNotes: string[] = [];
    if (isPartial) {
      missingNotes.push(
        `Verified ${licensed.length} of ${targetQuestionCount} expected ${exam} ${clampedYear} items (${targetQuestionCount - licensed.length} missing).`
      );
    }
    const missingDiagrams = licensed.filter(
      (q) => /diagram|figure|graph|shown above|shown below/i.test(q.stem) && !q.diagramNote?.trim()
    ).length;
    if (missingDiagrams > 0) {
      missingNotes.push(`${missingDiagrams} item(s) reference a diagram without an attached figure.`);
    }
    const unresolvedCount = licensed.filter((q) => q.conflictStatus === 'unresolved').length;
    if (unresolvedCount > 0) {
      missingNotes.push(`${unresolvedCount} disputed/unresolved item(s) excluded from score.`);
    }
    const keyAuthority: KeyAuthority = licensed.every(
      (q) => q.keyAuthority === 'official_marking_scheme'
    )
      ? 'official_marking_scheme'
      : 'publisher_key';

    return {
      exam,
      subject,
      year: clampedYear,
      paperPart: 'paper1_objective',
      paperType: 'licensed_past_paper',
      completenessStatus,
      keyAuthority,
      provenanceLabel:
        completenessStatus === 'complete_paper'
          ? `Complete Paper — Verified ${exam} ${clampedYear}`
          : completenessStatus === 'partial_paper'
            ? `Partial Paper — ${licensed.length}/${targetQuestionCount} verified ${exam} ${clampedYear} items`
            : `Year Collection — ${exam} ${clampedYear} (${licensed.length} items)`,
      missingNotes,
      unresolvedCount,
      targetQuestionCount: licensed.length,
      durationSeconds,
      questions: licensed,
    };
  }

  // 2. Assemble deterministic, syllabus-balanced Original Practice set (explicitly labelled!)
  const objPool = publishedQuestions
    .filter((q) => q.subject === subject && q.options !== null)
    .sort((a, b) => a.id.localeCompare(b.id));

  if (objPool.length === 0) {
    return {
      exam,
      subject,
      year: clampedYear,
      paperPart: 'paper1_objective',
      paperType: 'exam_style_syllabus_paper',
      completenessStatus: 'original_practice',
      keyAuthority: 'smartyou_verified_solution',
      provenanceLabel: `Original Practice — ${exam} ${subject}`,
      missingNotes: [`No verified ${exam} ${clampedYear} ${subject} items available yet.`],
      unresolvedCount: 0,
      targetQuestionCount: 0,
      durationSeconds: 1800,
      questions: [],
    };
  }

  const bySkill = new Map<string, QuestionRecord[]>();
  for (const q of objPool) {
    const bucket = bySkill.get(q.skillId) || [];
    bucket.push(q);
    bySkill.set(q.skillId, bucket);
  }
  const skillKeys = Array.from(bySkill.keys()).sort();
  const interleaved: QuestionRecord[] = [];
  let cursor = 0;
  let added = true;
  while (added) {
    added = false;
    for (const key of skillKeys) {
      const bucket = bySkill.get(key)!;
      if (cursor < bucket.length) {
        interleaved.push(bucket[cursor]);
        added = true;
      }
    }
    cursor += 1;
  }

  const yearIndex = clampedYear - PAPER_START_YEAR;
  const examShift = exam === 'WASSCE' ? 19 : 0;
  const stride = Math.max(1, Math.min(37, Math.floor(interleaved.length / PAPER_YEARS.length)));
  const startOffset = (yearIndex * stride + examShift) % interleaved.length;

  const picked: QuestionRecord[] = [];
  const seenIds = new Set<string>();
  const take = Math.min(targetQuestionCount, interleaved.length);

  for (let i = 0; i < interleaved.length && picked.length < take; i += 1) {
    const item = interleaved[(startOffset + i) % interleaved.length];
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      picked.push(item);
    }
  }

  const durationSeconds = picked.length * (exam === 'UTME' ? 45 : 60);
  const unresolvedCount = picked.filter((q) => q.conflictStatus === 'unresolved').length;

  return {
    exam,
    subject,
    year: clampedYear,
    paperPart: 'paper1_objective',
    paperType: 'exam_style_syllabus_paper',
    completenessStatus: 'original_practice',
    keyAuthority: 'smartyou_verified_solution',
    provenanceLabel: `Original Practice — ${exam} Syllabus Set (Aligned to ${clampedYear} format)`,
    missingNotes: [
      `Official licensed ${exam} ${clampedYear} ${subject} paper not uploaded yet. Upload an authorised paper in Content Integrity or practise this clearly labelled Original Practice set.`,
    ],
    unresolvedCount,
    targetQuestionCount: picked.length,
    durationSeconds,
    questions: picked,
  };
}
