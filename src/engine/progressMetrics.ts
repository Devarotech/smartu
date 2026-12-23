import type { SkillRecord, SkillStateRecord } from './types';

export interface ProgressAttemptLike {
  questionId: string;
  skillId: string;
  outcome: string;
  isNewQuestion?: boolean | null;
  isRetry?: boolean | null;
}

export interface FirstAttemptAccuracyMetrics {
  correct: number;
  total: number;
  pct: number | null;
  skippedCount: number;
  unresolvedExcluded: number;
  retriesTrackedSeparately: number;
  label: string;
}

export interface SubjectMasteryBar {
  subject: string;
  totalSkills: number;
  mastered: number;
  strong: number;
  developing: number;
  priority: number;
  stillToCheck: number;
}

export interface SubjectSyllabusCoverage {
  subject: string;
  totalObjectives: number;
  practisedObjectives: number;
  masteredOrStrongObjectives: number;
  practisedPct: number;
  masteryPct: number;
  objectiveRefs: string[];
}

export interface SyllabusObjectiveCoverageSummary {
  totalObjectives: number;
  practisedObjectives: number;
  masteredOrStrongObjectives: number;
  practisedPct: number;
  masteryPct: number;
  bySubject: SubjectSyllabusCoverage[];
}

/**
 * Computes honest first-attempt accuracy used identically by Student Progress and Parent Reports:
 * - Includes only fresh first attempts (`isNewQuestion && !isRetry`)
 * - Excludes skipped attempts and items with `conflictStatus === 'unresolved'` from the denominator
 * - Tracks retries separately so repeating a question after seeing the solution never inflates accuracy
 */
export function computeFirstAttemptAccuracy(
  attempts: ProgressAttemptLike[],
  questionConflictById: Map<string, string | null | undefined>
): FirstAttemptAccuracyMetrics {
  const firstAttemptRows = attempts.filter(
    (a) => Boolean(a.isNewQuestion) && !Boolean(a.isRetry)
  );
  const unresolvedFirstAttempts = firstAttemptRows.filter(
    (a) => questionConflictById.get(a.questionId) === 'unresolved'
  );
  const resolvedFirstNonSkipped = firstAttemptRows.filter(
    (a) =>
      a.outcome !== 'skipped' &&
      questionConflictById.get(a.questionId) !== 'unresolved'
  );
  const correct = resolvedFirstNonSkipped.filter((a) => a.outcome === 'correct').length;
  const skippedCount = firstAttemptRows.filter(
    (a) =>
      a.outcome === 'skipped' &&
      questionConflictById.get(a.questionId) !== 'unresolved'
  ).length;
  const retriesTrackedSeparately = attempts.filter(
    (a) => Boolean(a.isRetry) || !Boolean(a.isNewQuestion)
  ).length;

  const total = resolvedFirstNonSkipped.length;
  const pct = total > 0 ? Math.round((correct / total) * 100) : null;
  const label =
    total > 0
      ? `${correct} of ${total} resolved first attempts correct (${pct}%)`
      : 'No independent attempts recorded yet';

  return {
    correct,
    total,
    pct,
    skippedCount,
    unresolvedExcluded: unresolvedFirstAttempts.length,
    retriesTrackedSeparately,
    label,
  };
}

/**
 * Computes per-subject skill status breakdown identically across Student Progress and Parent Reports.
 */
export function computeSubjectMasteryBars(
  enrolledSubjects: string[],
  allSkills: Pick<SkillRecord, 'id' | 'subject'>[],
  userSkillStates: Pick<SkillStateRecord, 'skillId' | 'status'>[]
): SubjectMasteryBar[] {
  const stateBySkillId = new Map(userSkillStates.map((s) => [s.skillId, s.status]));
  const subjectsList =
    enrolledSubjects.length > 0
      ? enrolledSubjects
      : Array.from(new Set(allSkills.map((s) => s.subject))).slice(0, 4);

  return subjectsList.map((subject) => {
    const subjSkills = allSkills.filter((sk) => sk.subject === subject);
    let mastered = 0;
    let strong = 0;
    let developing = 0;
    let priority = 0;
    let stillToCheck = 0;
    for (const sk of subjSkills) {
      const st = stateBySkillId.get(sk.id) || 'still_to_check';
      if (st === 'mastered') mastered += 1;
      else if (st === 'strong') strong += 1;
      else if (st === 'developing') developing += 1;
      else if (st === 'priority') priority += 1;
      else stillToCheck += 1;
    }
    return {
      subject,
      totalSkills: subjSkills.length,
      mastered,
      strong,
      developing,
      priority,
      stillToCheck,
    };
  });
}

/**
 * Measures true syllabus objective coverage (distinct official `syllabusRef` objectives practised
 * and mastered/strong) rather than raw total question count.
 */
export function computeSyllabusObjectiveCoverage(
  enrolledSubjects: string[],
  allSkills: Pick<SkillRecord, 'id' | 'subject' | 'syllabusRef'>[],
  attempts: Pick<ProgressAttemptLike, 'skillId'>[],
  userSkillStates: Pick<SkillStateRecord, 'skillId' | 'status'>[]
): SyllabusObjectiveCoverageSummary {
  const attemptedSkillIds = new Set(attempts.map((a) => a.skillId));
  const stateBySkillId = new Map(userSkillStates.map((s) => [s.skillId, s.status]));
  const subjectsList =
    enrolledSubjects.length > 0
      ? enrolledSubjects
      : Array.from(new Set(allSkills.map((s) => s.subject))).slice(0, 4);

  const bySubject: SubjectSyllabusCoverage[] = subjectsList.map((subject) => {
    const subjSkills = allSkills.filter((sk) => sk.subject === subject);
    const byRef = new Map<string, Pick<SkillRecord, 'id' | 'subject' | 'syllabusRef'>[]>();
    for (const sk of subjSkills) {
      const ref = (sk.syllabusRef || sk.id).trim();
      const arr = byRef.get(ref) || [];
      arr.push(sk);
      byRef.set(ref, arr);
    }

    const objectiveRefs = Array.from(byRef.keys());
    let practisedObjectives = 0;
    let masteredOrStrongObjectives = 0;

    for (const ref of objectiveRefs) {
      const refSkills = byRef.get(ref) || [];
      const anyPractised = refSkills.some(
        (sk) => attemptedSkillIds.has(sk.id) || stateBySkillId.has(sk.id)
      );
      const allStrongOrMastered =
        refSkills.length > 0 &&
        refSkills.every((sk) => {
          const st = stateBySkillId.get(sk.id);
          return st === 'mastered' || st === 'strong';
        });
      if (anyPractised) practisedObjectives += 1;
      if (allStrongOrMastered) masteredOrStrongObjectives += 1;
    }

    const totalObjectives = objectiveRefs.length;
    return {
      subject,
      totalObjectives,
      practisedObjectives,
      masteredOrStrongObjectives,
      practisedPct:
        totalObjectives > 0 ? Math.round((practisedObjectives / totalObjectives) * 100) : 0,
      masteryPct:
        totalObjectives > 0 ? Math.round((masteredOrStrongObjectives / totalObjectives) * 100) : 0,
      objectiveRefs,
    };
  });

  const totalObjectives = bySubject.reduce((sum, s) => sum + s.totalObjectives, 0);
  const practisedObjectives = bySubject.reduce((sum, s) => sum + s.practisedObjectives, 0);
  const masteredOrStrongObjectives = bySubject.reduce(
    (sum, s) => sum + s.masteredOrStrongObjectives,
    0
  );

  return {
    totalObjectives,
    practisedObjectives,
    masteredOrStrongObjectives,
    practisedPct:
      totalObjectives > 0 ? Math.round((practisedObjectives / totalObjectives) * 100) : 0,
    masteryPct:
      totalObjectives > 0 ? Math.round((masteredOrStrongObjectives / totalObjectives) * 100) : 0,
    bySubject,
  };
}
