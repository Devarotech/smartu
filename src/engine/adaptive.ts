import type {
  AttemptRecord,
  DiagnosticResponse,
  HelpEffectivenessRecord,
  HelpType,
  QuestionRecord,
  SkillRecord,
  SkillReadinessStatus,
  SkillStateRecord,
} from './types';

export const ADAPTIVE_CONFIG = {
  priorityErrorThreshold: 2, // Same error on 2 different unaided attempts => priority
  prerequisiteFailureThreshold: 3, // Continued difficulty triggers prerequisite + style switch
  masteryMinDistinctQuestions: 3, // 3 unaided correct answers on different questions
  masteryMinDistinctDays: 2, // Across at least 2 distinct calendar days
  masteryDelayedCheckHours: 20, // Includes at least one delayed check on a later day
  helpRotationOrder: ['worked_steps', 'everyday_analogy', 'diagram', 'plain_english'] as HelpType[],
};

export function toCalendarDay(isoDate: string, timezone = 'Africa/Lagos'): string {
  const date = new Date(isoDate);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date); // YYYY-MM-DD
}

export function createInitialSkillState(skillId: string): SkillStateRecord {
  return {
    skillId,
    status: 'still_to_check',
    priorityReason: null,
    errorPatternCounts: {},
    unaidedCorrectQuestionIds: [],
    unaidedCorrectDays: [],
    firstUnaidedCorrectAt: null,
    masteredAt: null,
    recommendedHelpType: 'worked_steps',
    prerequisiteNeeded: false,
  };
}

/**
 * Evaluates a student's complete attempt history on a single skill to compute
 * deterministic, evidence-based mastery, priority, prerequisite trigger, and
 * preferred explanation style.
 */
export function evaluateSkillState(
  skillId: string,
  skillAttempts: AttemptRecord[],
  helpEffectiveness: HelpEffectivenessRecord[] = [],
  timezone = 'Africa/Lagos',
  config = ADAPTIVE_CONFIG
): SkillStateRecord {
  const state = createInitialSkillState(skillId);
  if (skillAttempts.length === 0) {
    return state;
  }

  const ordered = [...skillAttempts].sort(
    (a, b) => new Date(a.attemptedAt).getTime() - new Date(b.attemptedAt).getTime()
  );

  // Track which questions have already had an explanation revealed
  const seenExplanationQuestions = new Set<string>();
  const unaidedDistinctQuestions = new Set<string>();
  const unaidedDistinctDays = new Set<string>();
  let firstUnaidedAtMs: number | null = null;
  let consecutiveFailures = 0;
  let totalUnaidedIncorrect = 0;
  let masteredAt: string | null = null;
  let lastErrorPattern: string | null = null;

  for (const attempt of ordered) {
    const dayKey = toCalendarDay(attempt.attemptedAt, timezone);
    const attemptMs = new Date(attempt.attemptedAt).getTime();

    const isImmediateRepeat =
      attempt.attemptMode === 'retry_after_explanation' ||
      (!attempt.isNewQuestion && seenExplanationQuestions.has(attempt.questionId));

    const isUnaided =
      attempt.attemptMode === 'independent' &&
      attempt.hintsUsed === 0 &&
      !isImmediateRepeat;

    if (attempt.outcome === 'correct') {
      if (isUnaided) {
        unaidedDistinctQuestions.add(attempt.questionId);
        unaidedDistinctDays.add(dayKey);
        if (firstUnaidedAtMs === null) {
          firstUnaidedAtMs = attemptMs;
        }
        consecutiveFailures = 0;

        const hasDelayedCheck =
          firstUnaidedAtMs !== null &&
          attemptMs - firstUnaidedAtMs >= config.masteryDelayedCheckHours * 3600 * 1000 &&
          unaidedDistinctDays.size >= config.masteryMinDistinctDays;

        if (
          unaidedDistinctQuestions.size >= config.masteryMinDistinctQuestions &&
          unaidedDistinctDays.size >= config.masteryMinDistinctDays &&
          hasDelayedCheck
        ) {
          masteredAt = attempt.attemptedAt;
        }
      }
      // Immediate repeats or guessed answers NEVER create mastery and don't add to unaided counts
    } else if (attempt.outcome === 'incorrect') {
      // A later mistake on a previously mastered skill returns it to practice
      masteredAt = null;
      consecutiveFailures += 1;

      if (attempt.attemptMode !== 'retry_after_explanation') {
        totalUnaidedIncorrect += 1;
        const patternKey = attempt.misconceptionId || 'general_error';
        state.errorPatternCounts[patternKey] = (state.errorPatternCounts[patternKey] || 0) + 1;
        lastErrorPattern = patternKey;
      }

      if (attempt.sessionType !== 'diagnostic' && attempt.sessionType !== 'mock') {
        seenExplanationQuestions.add(attempt.questionId);
      }
    } else if (attempt.outcome === 'skipped') {
      consecutiveFailures += 1;
      if (attempt.sessionType !== 'diagnostic' && attempt.sessionType !== 'mock') {
        seenExplanationQuestions.add(attempt.questionId);
      }
    }
  }

  state.unaidedCorrectQuestionIds = Array.from(unaidedDistinctQuestions);
  state.unaidedCorrectDays = Array.from(unaidedDistinctDays);
  state.firstUnaidedCorrectAt = firstUnaidedAtMs ? new Date(firstUnaidedAtMs).toISOString() : null;
  state.masteredAt = masteredAt;

  // Check recurring error pattern (same misconception on >= 2 unaided attempts)
  let topPattern: [string, number] | null = null;
  for (const [pattern, count] of Object.entries(state.errorPatternCounts)) {
    if (!topPattern || count > topPattern[1]) {
      topPattern = [pattern, count];
    }
  }

  const hasRecurringPattern =
    topPattern !== null && topPattern[1] >= config.priorityErrorThreshold;

  state.prerequisiteNeeded =
    consecutiveFailures >= config.prerequisiteFailureThreshold ||
    totalUnaidedIncorrect >= config.prerequisiteFailureThreshold;

  if (masteredAt) {
    state.status = 'mastered';
    state.priorityReason = null;
  } else if (hasRecurringPattern) {
    state.status = 'priority';
    state.priorityReason = `Same error pattern (${topPattern![0].replace(/_/g, ' ')}) on ${topPattern![1]} unaided attempts`;
  } else if (consecutiveFailures >= 1 || totalUnaidedIncorrect >= 1) {
    state.status = totalUnaidedIncorrect >= 2 ? 'priority' : 'developing';
    if (state.status === 'priority') {
      state.priorityReason = lastErrorPattern
        ? `Repeated mistakes on ${lastErrorPattern.replace(/_/g, ' ')}`
        : 'Multiple unaided mistakes on this skill';
    }
  } else if (unaidedDistinctQuestions.size >= 2) {
    state.status = 'strong';
  } else if (unaidedDistinctQuestions.size === 1) {
    state.status = 'developing';
  } else {
    state.status = 'still_to_check';
  }

  // Choose recommended explanation style based on help effectiveness first,
  // then rotate if student keeps struggling with current help style
  state.recommendedHelpType = chooseRecommendedHelpType(
    skillId,
    ordered,
    helpEffectiveness,
    state.prerequisiteNeeded,
    config
  );

  return state;
}

export function chooseRecommendedHelpType(
  skillId: string,
  orderedAttempts: AttemptRecord[],
  helpEffectiveness: HelpEffectivenessRecord[],
  needsSwitch: boolean,
  config = ADAPTIVE_CONFIG
): HelpType {
  const relevantHelp = helpEffectiveness.filter((h) => h.skillId === skillId && h.usesCount > 0);
  if (relevantHelp.length > 0 && !needsSwitch) {
    const best = [...relevantHelp].sort((a, b) => {
      const rateA = a.followedByIndependentSuccessCount / Math.max(1, a.usesCount);
      const rateB = b.followedByIndependentSuccessCount / Math.max(1, b.usesCount);
      if (rateB !== rateA) return rateB - rateA;
      return b.followedByIndependentSuccessCount - a.followedByIndependentSuccessCount;
    })[0];
    if (best.followedByIndependentSuccessCount > 0) {
      return best.helpType;
    }
  }

  if (needsSwitch && orderedAttempts.length > 0) {
    const lastAttempt = orderedAttempts[orderedAttempts.length - 1];
    const currentIdx = config.helpRotationOrder.indexOf(lastAttempt.helpType);
    const nextIdx = (currentIdx + 1) % config.helpRotationOrder.length;
    return config.helpRotationOrder[nextIdx];
  }

  return 'worked_steps';
}

/**
 * Selects the next adaptive question in a diagnostic check (8-14 questions).
 * Starts at moderate difficulty (2). Steps down to prerequisite/easier (1) on miss,
 * steps up to harder application (3) on independent success.
 */
export function selectNextDiagnosticQuestion(
  subjects: string[],
  allQuestions: QuestionRecord[],
  allSkills: SkillRecord[],
  responses: DiagnosticResponse[],
  alreadyQueuedIds: string[]
): QuestionRecord | null {
  const usedIds = new Set([...alreadyQueuedIds, ...responses.map((r) => r.questionId)]);
  const pool = allQuestions.filter(
    (q) =>
      q.status === 'published' &&
      q.options !== null &&
      subjects.includes(q.subject) &&
      !usedIds.has(q.id)
  );
  if (pool.length === 0) return null;

  // Balance across chosen subjects
  const subjectCounts: Record<string, number> = {};
  for (const s of subjects) subjectCounts[s] = 0;
  for (const r of responses) {
    subjectCounts[r.subject] = (subjectCounts[r.subject] || 0) + 1;
  }

  const last = responses[responses.length - 1];
  let targetDifficulty: 1 | 2 | 3 = 2;
  let preferredSkillId: string | null = null;

  if (last) {
    if (last.outcome === 'incorrect' || last.outcome === 'skipped') {
      targetDifficulty = 1;
      const lastSkill = allSkills.find((s) => s.id === last.skillId);
      if (lastSkill?.prerequisiteSkillId) {
        preferredSkillId = lastSkill.prerequisiteSkillId;
      }
    } else if (last.outcome === 'correct' && !last.isGuess) {
      targetDifficulty = Math.min(3, (last.difficulty || 2) + 1) as 1 | 2 | 3;
    }
  }

  // If stepping down to a prerequisite skill, prioritize it immediately
  if (preferredSkillId) {
    const prereqMatch = pool.find((q) => q.skillId === preferredSkillId);
    if (prereqMatch) return prereqMatch;
  }

  // Pick least-represented subject next
  const sortedSubjects = [...subjects].sort(
    (a, b) => (subjectCounts[a] || 0) - (subjectCounts[b] || 0)
  );

  for (const subject of sortedSubjects) {
    const subjectPool = pool.filter((q) => q.subject === subject);
    if (subjectPool.length === 0) continue;

    const exactDiff = subjectPool.find((q) => q.difficulty === targetDifficulty);
    if (exactDiff) return exactDiff;

    const closest = [...subjectPool].sort(
      (a, b) => Math.abs(a.difficulty - targetDifficulty) - Math.abs(b.difficulty - targetDifficulty)
    )[0];
    if (closest) return closest;
  }

  return pool[0];
}

export interface DiagnosticSummaryResult {
  strength: { skillId: string; skillName: string; subject: string; reason: string } | null;
  focusSkill: { skillId: string; skillName: string; subject: string; reason: string } | null;
  recommendedLesson: {
    skillId: string;
    skillName: string;
    subject: string;
    topic: string;
    description: string;
  } | null;
  topicReadiness: Array<{
    subject: string;
    topic: string;
    skillId: string;
    skillName: string;
    readiness: SkillReadinessStatus;
    evidenceCount: number;
  }>;
}

/**
 * Generates diagnostic results strictly WITHOUT a score estimate.
 * Reports 1 strength, 1 specific skill to work on, 1 recommended lesson,
 * and topic readiness (Strong / Developing / Priority / Still to check).
 */
export function summarizeDiagnostic(
  responses: DiagnosticResponse[],
  skills: SkillRecord[],
  subjects: string[]
): DiagnosticSummaryResult {
  const relevantSkills = skills.filter((s) => subjects.includes(s.subject));
  const bySkill = new Map<string, DiagnosticResponse[]>();
  for (const r of responses) {
    const arr = bySkill.get(r.skillId) || [];
    arr.push(r);
    bySkill.set(r.skillId, arr);
  }

  const topicReadiness: DiagnosticSummaryResult['topicReadiness'] = [];
  let strength: DiagnosticSummaryResult['strength'] = null;
  let focusSkill: DiagnosticSummaryResult['focusSkill'] = null;

  for (const skill of relevantSkills) {
    const list = bySkill.get(skill.id) || [];
    if (list.length === 0) {
      topicReadiness.push({
        subject: skill.subject,
        topic: skill.topic,
        skillId: skill.id,
        skillName: skill.name,
        readiness: 'still_to_check',
        evidenceCount: 0,
      });
      continue;
    }

    const independentCorrect = list.filter((r) => r.outcome === 'correct' && !r.isGuess).length;
    const wrongOrSkipped = list.filter((r) => r.outcome !== 'correct').length;
    const guessedCorrect = list.filter((r) => r.outcome === 'correct' && r.isGuess).length;

    let readiness: SkillReadinessStatus = 'developing';
    if (wrongOrSkipped >= 1) {
      readiness = 'priority';
      if (!focusSkill) {
        const missed = list.find((r) => r.outcome !== 'correct');
        focusSkill = {
          skillId: skill.id,
          skillName: skill.name,
          subject: skill.subject,
          reason:
            missed?.outcome === 'skipped'
              ? 'You marked this as "not sure yet" during your first check.'
              : missed?.misconceptionId
                ? `Specific slip spotted: ${missed.misconceptionId.replace(/_/g, ' ')}.`
                : 'Missed on your first check — a short targeted drill will fix this step.',
        };
      }
    } else if (independentCorrect >= 1 && guessedCorrect === 0) {
      readiness = 'strong';
      if (!strength) {
        strength = {
          skillId: skill.id,
          skillName: skill.name,
          subject: skill.subject,
          reason: 'Solved independently without guessing on your first check.',
        };
      }
    } else {
      readiness = 'developing';
    }

    topicReadiness.push({
      subject: skill.subject,
      topic: skill.topic,
      skillId: skill.id,
      skillName: skill.name,
      readiness,
      evidenceCount: list.length,
    });
  }

  const targetSkillRecord = focusSkill
    ? relevantSkills.find((s) => s.id === focusSkill!.skillId)
    : relevantSkills.find((s) => topicReadiness.some((t) => t.skillId === s.id && t.readiness === 'developing')) ||
      relevantSkills[0];

  const recommendedLesson = targetSkillRecord
    ? {
        skillId: targetSkillRecord.id,
        skillName: targetSkillRecord.name,
        subject: targetSkillRecord.subject,
        topic: targetSkillRecord.topic,
        description: targetSkillRecord.description,
      }
    : null;

  return {
    strength,
    focusSkill,
    recommendedLesson,
    topicReadiness,
  };
}
