import { toCalendarDay } from './adaptive';
import type {
  AttemptRecord,
  DiagnosticState,
  FlashcardRecord,
  QuestionRecord,
  ReturningBriefing,
  SkillRecord,
  SkillStateRecord,
} from './types';

/**
 * Formats the time phrase relative to `now` in the student's timezone (default Africa/Lagos):
 * - Same calendar day => "earlier today"
 * - Previous calendar day => "yesterday"
 * - Older => exact formatted date (e.g. "14 November 2026")
 */
export function formatRelativePracticeDay(
  lastPracticeIso: string,
  nowIso: string,
  timezone = 'Africa/Lagos'
): string {
  const lastDay = toCalendarDay(lastPracticeIso, timezone);
  const nowDay = toCalendarDay(nowIso, timezone);

  if (lastDay === nowDay) {
    return 'earlier today';
  }

  // Compute previous calendar day cleanly from YYYY-MM-DD
  const [ny, nm, nd] = nowDay.split('-').map(Number);
  const prevUtc = new Date(Date.UTC(ny, nm - 1, nd - 1));
  const yesterdayStr = prevUtc.toISOString().slice(0, 10);

  if (lastDay === yesterdayStr) {
    return 'yesterday';
  }

  const [ly, lm, ld] = lastDay.split('-').map(Number);
  const lastUtc = new Date(Date.UTC(ly, lm - 1, ld, 12, 0, 0));
  return new Intl.DateTimeFormat('en-NG', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(lastUtc);
}

export function generateReturningBriefing(params: {
  firstName: string;
  timezone: string;
  dailyMinutes: number;
  nowIso: string;
  diagnosticStatus: string;
  diagnosticState: DiagnosticState | null;
  attempts: AttemptRecord[];
  skillStates: SkillStateRecord[];
  skills: SkillRecord[];
  questions: QuestionRecord[];
  flashcards: FlashcardRecord[];
  subjects: string[];
}): ReturningBriefing {
  const {
    firstName,
    timezone,
    dailyMinutes,
    nowIso,
    diagnosticStatus,
    diagnosticState,
    attempts,
    skillStates,
    skills,
    questions,
    flashcards,
    subjects,
  } = params;

  const dueFlashcards = flashcards.filter(
    (f) => new Date(f.dueAt).getTime() <= new Date(nowIso).getTime()
  );

  // If diagnostic was interrupted, prioritize resuming it
  if (diagnosticStatus === 'in_progress' && diagnosticState) {
    const answered = diagnosticState.responses.length;
    const total = diagnosticState.questionIds.length;
    return {
      greeting: `Welcome back, ${firstName}.`,
      timePhrase: diagnosticState.pausedAt
        ? formatRelativePracticeDay(diagnosticState.pausedAt, nowIso, timezone)
        : null,
      practisedSummary: `You paused your first check after ${answered} of ${total} questions.`,
      gotRightSummary: 'Your saved answers are ready right where you stopped — no progress was lost.',
      errorPatternSummary: null,
      whyThisLesson:
        'Finishing your first check gives SmartYou enough evidence across your subjects to build an accurate daily plan.',
      recommendedPlan: {
        dailyMinutes,
        prioritySkillId: null,
        prioritySkillName: null,
        prioritySubject: null,
        dueFlashcardsCount: dueFlashcards.length,
        breadthTopic: null,
        recommendedHelpType: 'worked_steps',
        offerHarderApplication: false,
      },
      evidenceAttemptIds: [],
      resumeDiagnostic: true,
      diagnosticProgress: { answered, total },
    };
  }

  const ordered = [...attempts].sort(
    (a, b) => new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime()
  );

  if (ordered.length === 0) {
    const starterSkill = skills.find((s) => subjects.includes(s.subject)) || skills[0];
    return {
      greeting: `Welcome back, ${firstName}.`,
      timePhrase: null,
      practisedSummary: 'You have not completed a practice session yet.',
      gotRightSummary: 'Start with your first skill drill to unlock personalised error tracking.',
      errorPatternSummary: null,
      whyThisLesson: 'Selected from your registered subjects so we can measure your baseline.',
      recommendedPlan: {
        dailyMinutes,
        prioritySkillId: starterSkill?.id || null,
        prioritySkillName: starterSkill?.name || null,
        prioritySubject: starterSkill?.subject || null,
        dueFlashcardsCount: dueFlashcards.length,
        breadthTopic: skills.find((s) => s.subject !== starterSkill?.subject)?.topic || null,
        recommendedHelpType: 'worked_steps',
        offerHarderApplication: false,
      },
      evidenceAttemptIds: [],
      resumeDiagnostic: false,
    };
  }

  const latestAttempt = ordered[0];
  const lastDayKey = toCalendarDay(latestAttempt.attemptedAt, timezone);
  const timePhrase = formatRelativePracticeDay(latestAttempt.attemptedAt, nowIso, timezone);

  const lastSessionAttempts = ordered.filter(
    (a) => toCalendarDay(a.attemptedAt, timezone) === lastDayKey
  );
  const evidenceAttemptIds = lastSessionAttempts.map((a) => a.id);

  const sessionQuestionSubjects = Array.from(
    new Set(
      lastSessionAttempts
        .map((a) => questions.find((q) => q.id === a.questionId)?.topic)
        .filter(Boolean) as string[]
    )
  );
  const correctCount = lastSessionAttempts.filter((a) => a.outcome === 'correct').length;
  const incorrectAttempts = lastSessionAttempts.filter((a) => a.outcome === 'incorrect');

  const practisedSummary =
    timePhrase === 'earlier today' || timePhrase === 'yesterday'
      ? `${timePhrase.charAt(0).toUpperCase() + timePhrase.slice(1)}, you practised ${sessionQuestionSubjects.join(', ') || 'your chosen topics'} (${lastSessionAttempts.length} question${lastSessionAttempts.length === 1 ? '' : 's'}).`
      : `On ${timePhrase}, you practised ${sessionQuestionSubjects.join(', ') || 'your chosen topics'} (${lastSessionAttempts.length} question${lastSessionAttempts.length === 1 ? '' : 's'}).`;

  const gotRightSummary =
    correctCount === lastSessionAttempts.length
      ? `You got all ${correctCount} of ${lastSessionAttempts.length} right without slips.`
      : `You got ${correctCount} of ${lastSessionAttempts.length} right.`;

  // Find priority skill or specific recurring error pattern
  const priorityState =
    skillStates.find((s) => s.status === 'priority') ||
    skillStates.find((s) => s.status === 'developing');

  // Identify specific misconception from the most recent misses
  let errorPatternSummary: string | null = null;
  let whyThisLesson = '';
  let offerHarderApplication = false;

  const allMisses = ordered.filter((a) => a.outcome === 'incorrect');
  const recentMiss = incorrectAttempts[0] || allMisses[0];

  if (incorrectAttempts.length === 0 && !priorityState) {
    // Everything was correct! Name the strength and offer a harder application.
    offerHarderApplication = true;
    const strongSkill =
      skills.find((s) => s.id === latestAttempt.skillId) ||
      skills.find((s) => subjects.includes(s.subject));
    whyThisLesson = `Because you answered every ${strongSkill?.topic || 'recent'} question correctly ${timePhrase}, today's plan steps up to a harder application to test true mastery.`;
    return {
      greeting: `Welcome back, ${firstName}.`,
      timePhrase,
      practisedSummary,
      gotRightSummary: `Strong work on ${strongSkill?.name || 'your last topic'} — ${gotRightSummary}`,
      errorPatternSummary: null,
      whyThisLesson,
      recommendedPlan: {
        dailyMinutes,
        prioritySkillId: strongSkill?.id || null,
        prioritySkillName: strongSkill?.name || null,
        prioritySubject: strongSkill?.subject || null,
        dueFlashcardsCount: dueFlashcards.length,
        breadthTopic:
          skills.find((s) => subjects.includes(s.subject) && s.id !== strongSkill?.id)?.topic ||
          null,
        recommendedHelpType: 'worked_steps',
        offerHarderApplication: true,
      },
      evidenceAttemptIds,
      resumeDiagnostic: false,
    };
  }

  // Describe exact error pattern from real attempts — NEVER mix a skill from one subject
  // with an attempt or misconception from a different subject/skill.
  const skillById = new Map(skills.map((s) => [s.id, s]));
  const questionById = new Map(questions.map((q) => [q.id, q]));

  const isSubjectConsistent = (attempt: AttemptRecord): boolean => {
    const sk = skillById.get(attempt.skillId);
    const q = questionById.get(attempt.questionId);
    if (!sk) return false;
    if (q && q.subject !== sk.subject) return false;
    return true;
  };

  const validRecentMiss =
    incorrectAttempts.find(isSubjectConsistent) || allMisses.find(isSubjectConsistent) || null;

  // Prefer the skill from the student's most recent unresolved miss if it is priority/developing;
  // otherwise use the top priority skill and match ONLY misses belonging to that exact skill.
  const recentMissState = validRecentMiss
    ? skillStates.find((s) => s.skillId === validRecentMiss.skillId)
    : undefined;

  const chosenState =
    (recentMissState && (recentMissState.status === 'priority' || recentMissState.status === 'developing')
      ? recentMissState
      : priorityState) || null;

  const targetSkillId =
    chosenState?.skillId || validRecentMiss?.skillId || latestAttempt.skillId;
  const targetSkill = skillById.get(targetSkillId) || null;

  // Strictly scope evidence misses to targetSkillId so recommendations never cross subjects
  const matchingMisses = ordered.filter(
    (a) =>
      a.outcome === 'incorrect' &&
      a.skillId === targetSkillId &&
      isSubjectConsistent(a)
  );
  const targetMiss = matchingMisses[0] || null;

  if (targetMiss && targetSkill) {
    const missedQ = questionById.get(targetMiss.questionId);
    const optExp =
      targetMiss.selectedOption && missedQ?.optionExplanations
        ? missedQ.optionExplanations[targetMiss.selectedOption]
        : null;
    const samePatternCount = targetMiss.misconceptionId
      ? matchingMisses.filter((a) => a.misconceptionId === targetMiss.misconceptionId).length
      : matchingMisses.length;

    if (optExp?.misconceptionLabel) {
      errorPatternSummary = `Error pattern spotted (${samePatternCount}× in ${targetSkill.subject}): ${optExp.misconceptionLabel} — ${optExp.whereBroke}`;
      whyThisLesson = `Chosen because in ${samePatternCount} saved ${targetSkill.subject} attempt${samePatternCount === 1 ? '' : 's'} on ${targetSkill.name}, you picked option ${targetMiss.selectedOption} (${optExp.misconceptionLabel}). Today we will fix that exact step using ${(chosenState?.recommendedHelpType || 'worked_steps').replace(/_/g, ' ')} and test a fresh question.`;
    } else if (targetMiss.marksTotal !== null && targetMiss.marksEarned !== null) {
      errorPatternSummary = `Written answer scored ${targetMiss.marksEarned}/${targetMiss.marksTotal} marks on ${targetSkill.subject} (${targetSkill.topic}).`;
      whyThisLesson = `Chosen directly from your ${targetMiss.marksEarned}/${targetMiss.marksTotal}-mark written attempt on ${targetSkill.name} (${targetSkill.subject}) ${timePhrase}.`;
    } else {
      errorPatternSummary = `You missed ${targetSkill.name} in ${targetSkill.subject} (${missedQ?.topic || targetSkill.topic}).`;
      whyThisLesson = `Chosen directly from your missed ${targetSkill.subject} attempt on ${targetSkill.name} ${timePhrase}.`;
    }
  } else if (chosenState && targetSkill) {
    errorPatternSummary = chosenState.priorityReason;
    whyThisLesson = `Chosen because ${targetSkill.subject} — ${targetSkill.name} is currently marked Priority (${chosenState.priorityReason || 'needs unaided confirmation'}).`;
  }

  const breadthSkill = skills.find(
    (s) =>
      subjects.includes(s.subject) &&
      s.subject !== targetSkill?.subject &&
      s.id !== targetSkillId
  );

  return {
    greeting: `Welcome back, ${firstName}.`,
    timePhrase,
    practisedSummary,
    gotRightSummary,
    errorPatternSummary,
    whyThisLesson,
    recommendedPlan: {
      dailyMinutes,
      prioritySkillId: targetSkill?.id || null,
      prioritySkillName: targetSkill?.name || null,
      prioritySubject: targetSkill?.subject || null,
      dueFlashcardsCount: dueFlashcards.length,
      breadthTopic: breadthSkill ? `${breadthSkill.subject}: ${breadthSkill.topic}` : null,
      recommendedHelpType: priorityState?.recommendedHelpType || 'worked_steps',
      offerHarderApplication,
    },
    evidenceAttemptIds,
    resumeDiagnostic: false,
  };
}
