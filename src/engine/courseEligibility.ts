import type { JambCourseRequirement } from '../data/studyHubData';

export interface CourseEligibilityResult {
  isEligible: boolean;
  matchedCompulsory: string[];
  missingCompulsory: string[];
  matchedElectives: string[];
  requiredElectiveSlots: number;
  missingElectiveCount: number;
  totalMissingRequirements: number;
  suggestedSubjectsToAdd: string[];
  statusLabel: string;
  missingSummaryText: string;
}

const normalizeSubject = (s: string) => s.trim().toLowerCase();

/**
 * Evaluates full JAMB UTME subject-combination eligibility against both:
 * 1. Strictly compulsory subjects (`requiredUtme`)
 * 2. Required elective slots drawn from `electivePool` (never double-counting compulsory subjects)
 */
export function evaluateCourseEligibility(
  course: JambCourseRequirement,
  studentSubjects: string[]
): CourseEligibilityResult {
  const studentNormSet = new Set(studentSubjects.map(normalizeSubject));
  const compulsoryNormSet = new Set(course.requiredUtme.map(normalizeSubject));

  const matchedCompulsory: string[] = [];
  const missingCompulsory: string[] = [];

  for (const req of course.requiredUtme) {
    if (studentNormSet.has(normalizeSubject(req))) {
      matchedCompulsory.push(req);
    } else {
      missingCompulsory.push(req);
    }
  }

  const requiredElectiveSlots = Math.max(0, course.electiveSlots || 0);
  const pool = Array.isArray(course.electivePool) ? course.electivePool : [];
  const poolNormSet = new Set(pool.map(normalizeSubject));

  // Only count student subjects that belong to the elective pool AND are not already counted as compulsory
  const matchedElectives: string[] = [];
  const seenElectives = new Set<string>();
  for (const subj of studentSubjects) {
    const norm = normalizeSubject(subj);
    if (!compulsoryNormSet.has(norm) && poolNormSet.has(norm) && !seenElectives.has(norm)) {
      seenElectives.add(norm);
      matchedElectives.push(subj);
    }
  }

  const missingElectiveCount = Math.max(0, requiredElectiveSlots - matchedElectives.length);
  const totalMissingRequirements = missingCompulsory.length + missingElectiveCount;
  const isEligible = totalMissingRequirements === 0;

  // Build concrete suggested additions (missing compulsory + top recommended electives not yet in student profile)
  const suggestedSubjectsToAdd: string[] = [...missingCompulsory];
  if (missingElectiveCount > 0) {
    const alreadyPlannedNorm = new Set([
      ...studentNormSet,
      ...suggestedSubjectsToAdd.map(normalizeSubject),
    ]);
    let added = 0;
    for (const candidate of pool) {
      if (added >= missingElectiveCount) break;
      const norm = normalizeSubject(candidate);
      if (!alreadyPlannedNorm.has(norm)) {
        suggestedSubjectsToAdd.push(candidate);
        alreadyPlannedNorm.add(norm);
        added += 1;
      }
    }
  }

  let statusLabel = 'Ready match (all UTME slots met)';
  if (!isEligible) {
    statusLabel = `Missing ${totalMissingRequirements} requirement${totalMissingRequirements === 1 ? '' : 's'}`;
  }

  const missingParts: string[] = [];
  if (missingCompulsory.length > 0) {
    missingParts.push(`Compulsory: ${missingCompulsory.join(', ')}`);
  }
  if (missingElectiveCount > 0) {
    missingParts.push(
      `${missingElectiveCount} ${course.electiveLabel || 'eligible elective'}${
        missingElectiveCount === 1 ? '' : 's'
      } (e.g. ${pool.filter((p) => !studentNormSet.has(normalizeSubject(p))).slice(0, 3).join(', ')})`
    );
  }

  return {
    isEligible,
    matchedCompulsory,
    missingCompulsory,
    matchedElectives,
    requiredElectiveSlots,
    missingElectiveCount,
    totalMissingRequirements,
    suggestedSubjectsToAdd,
    statusLabel,
    missingSummaryText: missingParts.join(' · '),
  };
}
