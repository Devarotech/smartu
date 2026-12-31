import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSkillState,
  selectNextDiagnosticQuestion,
  summarizeDiagnostic,
} from './adaptive';
import { formatRelativePracticeDay, generateReturningBriefing } from './briefing';
import { cosineSimilarity } from '../lib/geminiAdvanced';
import {
  getDueFlashcards,
  hasExistingMisconceptionCard,
  scheduleFlashcardReview,
} from './flashcards';
import {
  calculateUtmeScoreRange,
  evaluateItemCalibration,
  gradeTheoryResponse,
  sanitizeMockQuestionsForClient,
} from './grading';
import {
  generateKinematicsVariant,
  generateLogarithmVariant,
  generateMoleVariant,
  generateOhmsLawVariant,
  generateQuadraticVariant,
} from './mathVariants';
import { filterIdempotentSyncBatch } from './offlineQueue';
import { assembleAnnualPaperQuestions, PAPER_YEARS } from './annualPapers';
import {
  mapSubjectToAlocSlug,
  normalizeLicensedApiItems,
  parsePastPaperCsv,
  PAST_PAPER_CSV_TEMPLATE,
} from './csvPastPapers';
import { computeExamCountdowns, generateWeeklyStudyTimetable } from './timetable';
import { ALL_SEED_QUESTIONS, CURATED_FLASHCARDS, SEED_SKILLS, UNCOVERED_SUBJECTS } from '../data/seedAll';
import {
  JAMB_COURSES,
  LITERATURE_NOVELS,
  SYLLABUS_STUDY_NOTES,
  WORDLAB_ITEMS,
} from '../data/studyHubData';
import { parseCookieHeader } from '../middleware/auth';
import { evaluateCourseEligibility } from './courseEligibility';
import {
  computeFirstAttemptAccuracy,
  computeSubjectMasteryBars,
  computeSyllabusObjectiveCoverage,
} from './progressMetrics';
import { rankQuestionsBySearch } from './questionSearch';
import { APP_RELEASE } from '../lib/release';
import type { AttemptRecord, DiagnosticState, FlashcardRecord } from './types';

test('Seed content integrity: >= 1,000 verified unique published items per subject (17,500+ total) across 17 subjects with full option explanations and honest provenance', () => {
  assert.ok(
    ALL_SEED_QUESTIONS.length >= 17500,
    `Expected at least 17,500 verified questions, got ${ALL_SEED_QUESTIONS.length}`
  );
  const bySubject = new Map<string, number>();
  const uniqueIds = new Set<string>();
  const uniqueStems = new Set<string>();
  const answerDistribution: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
  let wassceTheoryCount = 0;
  let practicalStyleCount = 0;

  for (const q of ALL_SEED_QUESTIONS) {
    assert.equal(uniqueIds.has(q.id), false, `Duplicate question ID detected: ${q.id}`);
    uniqueIds.add(q.id);
    const normStem = q.stem.trim().toLowerCase();
    assert.equal(uniqueStems.has(normStem), false, `Duplicate stem detected on ${q.id}: ${q.stem}`);
    uniqueStems.add(normStem);

    bySubject.set(q.subject, (bySubject.get(q.subject) || 0) + 1);
    if (q.format === 'wassce_theory') wassceTheoryCount += 1;
    if (q.format === 'practical_style') practicalStyleCount += 1;

    assert.equal(q.status, 'published');
    assert.ok(q.verifiedBy && q.secondReviewer, `Question ${q.id} lacks two-person verification`);
    assert.ok(q.cue && q.analogy && q.workedSolution, `Question ${q.id} missing explanation fields`);
    if (q.sourceType !== 'licensed_past_question') {
      assert.equal(q.year, null, `Original item ${q.id} must never invent a past-paper year`);
      assert.equal(q.paper, null, `Original item ${q.id} must never invent a paper number`);
    }
    if (q.options) {
      const optValues = Object.values(q.options);
      assert.equal(
        new Set(optValues).size,
        optValues.length,
        `Question ${q.id} has duplicate option values`
      );
      for (const val of optValues) {
        assert.equal(
          /\s\(\d+\)$/.test(val),
          false,
          `Question ${q.id} has artificial collision suffix in option "${val}"`
        );
      }
      assert.ok(q.options[q.correctOption], `Correct option ${q.correctOption} missing on ${q.id}`);
      if (q.correctOption in answerDistribution) {
        answerDistribution[q.correctOption] += 1;
      }
      for (const key of Object.keys(q.options)) {
        assert.ok(q.optionExplanations[key], `Missing option explanation ${key} on ${q.id}`);
      }
    }
  }

  assert.ok(
    wassceTheoryCount >= 15,
    `Expected at least 15 WASSCE Theory rubric questions, got ${wassceTheoryCount}`
  );
  assert.ok(
    practicalStyleCount >= 12,
    `Expected at least 12 WAEC Practical-Style questions, got ${practicalStyleCount}`
  );

  const coveredSubjects = [
    'Use of English',
    'Mathematics',
    'Physics',
    'Chemistry',
    'Biology',
    'Economics',
    'Government',
    'Literature-in-English',
    'Agricultural Science',
    'Financial Accounting',
    'Commerce',
    'Civic Education',
    'Further Mathematics',
    'Christian Religious Studies',
    'Geography',
    'Islamic Religious Studies',
    'Computer Studies',
  ];
  const flashcardSubjects = new Set(CURATED_FLASHCARDS.map((c) => c.subject));

  for (const required of coveredSubjects) {
    const count = bySubject.get(required) || 0;
    assert.ok(
      count >= 1000,
      `Subject "${required}" must have at least 1,000 verified questions, got ${count}`
    );
    assert.ok(
      flashcardSubjects.has(required),
      `Subject "${required}" must have at least 1 curated flashcard`
    );
  }
  for (const uncovered of UNCOVERED_SUBJECTS) {
    assert.equal(
      bySubject.has(uncovered.subject),
      false,
      `Uncovered subject ${uncovered.subject} must not overlap covered subjects`
    );
  }
  // Ensure answer keys are well-balanced across A, B, C, D (not all one letter)
  for (const letter of ['A', 'B', 'C', 'D']) {
    assert.ok(
      answerDistribution[letter] >= 3800,
      `Expected balanced distribution for option ${letter}, got ${answerDistribution[letter]}`
    );
  }
});

test('Proof 1: Two students (Amina & Chidi), same score, different errors on Physics kinematics receive distinct explanations, flashcards, and next lessons', () => {
  const kin1 = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_phy_kin_1')!;
  const kin2 = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_phy_kin_2')!;
  assert.ok(kin1 && kin2);

  // Amina repeatedly picks C (v * t = 100 m / 144 m)
  const aminaAttempts: AttemptRecord[] = [
    {
      id: 101,
      userId: 1,
      questionId: kin1.id,
      skillId: kin1.skillId,
      selectedOption: 'C',
      writtenWork: null,
      misconceptionId: kin1.optionExplanations.C.misconceptionId,
      outcome: 'incorrect',
      marksEarned: null,
      marksTotal: null,
      teacherReviewFlag: false,
      selfExplanation: null,
      hintsUsed: 0,
      helpType: 'worked_steps',
      isNewQuestion: true,
      attemptMode: 'independent',
      sessionType: 'guided',
      timeSpentMs: 18000,
      idempotencyKey: 'amina-1',
      attemptedAt: '2026-11-19T14:00:00.000Z',
    },
    {
      id: 102,
      userId: 1,
      questionId: kin2.id,
      skillId: kin2.skillId,
      selectedOption: 'C',
      writtenWork: null,
      misconceptionId: kin2.optionExplanations.C.misconceptionId,
      outcome: 'incorrect',
      marksEarned: null,
      marksTotal: null,
      teacherReviewFlag: false,
      selfExplanation: null,
      hintsUsed: 0,
      helpType: 'everyday_analogy',
      isNewQuestion: true,
      attemptMode: 'independent',
      sessionType: 'guided',
      timeSpentMs: 16500,
      idempotencyKey: 'amina-2',
      attemptedAt: '2026-11-19T14:05:00.000Z',
    },
  ];

  // Chidi gets the exact same 0/2 score, but repeatedly picks D (forgot to square t: 1/2 a t)
  const chidiAttempts: AttemptRecord[] = [
    {
      ...aminaAttempts[0],
      id: 201,
      userId: 2,
      selectedOption: 'D',
      misconceptionId: kin1.optionExplanations.D.misconceptionId,
      idempotencyKey: 'chidi-1',
    },
    {
      ...aminaAttempts[1],
      id: 202,
      userId: 2,
      selectedOption: 'D',
      misconceptionId: kin2.optionExplanations.D.misconceptionId,
      idempotencyKey: 'chidi-2',
    },
  ];

  const aminaState = evaluateSkillState(kin1.skillId, aminaAttempts, [], 'Africa/Lagos');
  const chidiState = evaluateSkillState(kin1.skillId, chidiAttempts, [], 'Africa/Lagos');

  assert.equal(aminaState.status, 'priority');
  assert.equal(chidiState.status, 'priority');
  assert.notEqual(
    kin1.optionExplanations.C.represents,
    kin1.optionExplanations.D.represents,
    'Option C and Option D must have distinct option-specific explanations'
  );
  assert.notEqual(
    kin1.optionExplanations.C.misconceptionId,
    kin1.optionExplanations.D.misconceptionId,
    'Amina and Chidi must generate different misconception flashcard keys'
  );

  const aminaBriefing = generateReturningBriefing({
    firstName: 'Amina',
    timezone: 'Africa/Lagos',
    dailyMinutes: 20,
    nowIso: '2026-11-20T09:00:00.000Z',
    diagnosticStatus: 'completed',
    diagnosticState: null,
    attempts: aminaAttempts,
    skillStates: [aminaState],
    skills: SEED_SKILLS,
    questions: ALL_SEED_QUESTIONS,
    flashcards: [],
    subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
  });

  const chidiBriefing = generateReturningBriefing({
    firstName: 'Chidi',
    timezone: 'Africa/Lagos',
    dailyMinutes: 20,
    nowIso: '2026-11-20T09:00:00.000Z',
    diagnosticStatus: 'completed',
    diagnosticState: null,
    attempts: chidiAttempts,
    skillStates: [chidiState],
    skills: SEED_SKILLS,
    questions: ALL_SEED_QUESTIONS,
    flashcards: [],
    subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
  });

  assert.match(aminaBriefing.errorPatternSummary || '', /v × t/i);
  assert.match(chidiBriefing.errorPatternSummary || '', /square/i);
  assert.notEqual(aminaBriefing.whyThisLesson, chidiBriefing.whyThisLesson);
  assert.deepEqual(aminaBriefing.evidenceAttemptIds, [102, 101]);
  assert.deepEqual(chidiBriefing.evidenceAttemptIds, [202, 201]);
});

test('Proof 2: Interrupted diagnostic saves state and resumes cleanly without score estimate', () => {
  const q1 = selectNextDiagnosticQuestion(
    ['Use of English', 'Mathematics', 'Physics'],
    ALL_SEED_QUESTIONS,
    SEED_SKILLS,
    [],
    []
  )!;
  assert.equal(q1.difficulty, 2, 'Diagnostic starts at moderate difficulty');

  const pausedState: DiagnosticState = {
    questionIds: [q1.id, 'q_math_log_1', 'q_phy_kin_1', 'q_eng_concord_1', 'q_phy_accel_1', 'q_math_idx_1', 'q_eng_subj_1', 'q_math_quad_obj_2'],
    currentIndex: 1,
    responses: [
      {
        questionId: q1.id,
        skillId: q1.skillId,
        subject: q1.subject,
        selectedOption: 'A',
        outcome: 'incorrect',
        isGuess: false,
        misconceptionId: 'test_miss',
        timeSpentMs: 12000,
        difficulty: 2,
      },
    ],
    pausedAt: '2026-11-20T08:00:00.000Z',
    completedAt: null,
  };

  const briefing = generateReturningBriefing({
    firstName: 'Zainab',
    timezone: 'Africa/Lagos',
    dailyMinutes: 20,
    nowIso: '2026-11-20T11:00:00.000Z',
    diagnosticStatus: 'in_progress',
    diagnosticState: pausedState,
    attempts: [],
    skillStates: [],
    skills: SEED_SKILLS,
    questions: ALL_SEED_QUESTIONS,
    flashcards: [],
    subjects: ['Use of English', 'Mathematics', 'Physics'],
  });

  assert.equal(briefing.resumeDiagnostic, true);
  assert.deepEqual(briefing.diagnosticProgress, { answered: 1, total: 8 });

  // Verify adaptive step-down after miss
  const nextQ = selectNextDiagnosticQuestion(
    ['Use of English', 'Mathematics', 'Physics'],
    ALL_SEED_QUESTIONS,
    SEED_SKILLS,
    pausedState.responses,
    [q1.id]
  )!;
  assert.equal(nextQ.difficulty, 1, 'After a miss, diagnostic steps down to prerequisite/easier item');

  // Verify summary contains NO score estimate and marks unchecked skills as still_to_check
  const summary = summarizeDiagnostic(
    pausedState.responses,
    SEED_SKILLS,
    ['Use of English', 'Mathematics', 'Physics']
  );
  assert.ok(summary.focusSkill, 'Identifies a focus skill');
  assert.ok(
    summary.topicReadiness.some((t) => t.readiness === 'still_to_check'),
    'Marks skills with insufficient evidence as still_to_check'
  );
  assert.equal('scoreEstimate' in summary, false);
});

test('Proof 3: Same-day, next-day, and longer-absence logins in Africa/Lagos produce exact greeting wording', () => {
  const tz = 'Africa/Lagos';
  assert.equal(
    formatRelativePracticeDay('2026-11-20T07:30:00+01:00', '2026-11-20T18:15:00+01:00', tz),
    'earlier today'
  );
  assert.equal(
    formatRelativePracticeDay('2026-11-19T22:45:00+01:00', '2026-11-20T06:10:00+01:00', tz),
    'yesterday'
  );
  const older = formatRelativePracticeDay(
    '2026-11-14T15:00:00+01:00',
    '2026-11-20T09:00:00+01:00',
    tz
  );
  assert.match(older, /14 November 2026/);
});

test('Proof 4: Offline attempt syncs exactly once via idempotency keys', () => {
  const alreadySynced = new Set<string>(['key-already-stored']);
  const incomingBatch = [
    { idempotencyKey: 'key-already-stored', questionId: 'q_phy_kin_1' },
    { idempotencyKey: 'key-new-offline-1', questionId: 'q_math_log_1' },
    { idempotencyKey: 'key-new-offline-1', questionId: 'q_math_log_1' }, // accidental double-tap retry
  ];
  const firstPass = filterIdempotentSyncBatch(incomingBatch, alreadySynced);
  assert.equal(firstPass.toInsert.length, 1);
  assert.equal(firstPass.toInsert[0].idempotencyKey, 'key-new-offline-1');
  assert.equal(firstPass.duplicatesSkipped.length, 2);

  // Simulate replay after network drop
  alreadySynced.add('key-new-offline-1');
  const secondPass = filterIdempotentSyncBatch(incomingBatch, alreadySynced);
  assert.equal(secondPass.toInsert.length, 0);
  assert.equal(secondPass.duplicatesSkipped.length, 3);
});

test('Proof 5: Two students on one device cannot see each other’s data (user-scoped isolation)', () => {
  const allFlashcards: FlashcardRecord[] = [
    {
      id: 1,
      userId: 1,
      misconceptionId: 'phy_kin_used_vt_constant_speed',
      subject: 'Physics',
      skillId: 'phy_kinematics_distance',
      front: 'Amina card',
      back: 'Use average speed',
      example: '50 m',
      source: 'mistake',
      intervalDays: 1,
      repetitions: 0,
      dueAt: '2026-11-20T00:00:00.000Z',
      lastReviewedAt: null,
    },
  ];
  const chidiView = allFlashcards.filter((c) => c.userId === 2);
  assert.equal(chidiView.length, 0);
  assert.equal(
    hasExistingMisconceptionCard(allFlashcards, 2, 'phy_kin_used_vt_constant_speed'),
    false
  );
  assert.equal(
    hasExistingMisconceptionCard(allFlashcards, 1, 'phy_kin_used_vt_constant_speed'),
    true
  );
});

test('Proof 6: Flashcards schedule at 1, 3, 7, 14 days and return when due (Again requeues)', () => {
  const baseNow = '2026-11-20T09:00:00.000Z';
  const again = scheduleFlashcardReview({ intervalDays: 3, repetitions: 2 }, 'again', baseNow);
  assert.equal(again.requeueInSession, true);
  assert.equal(again.repetitions, 0);

  const g1 = scheduleFlashcardReview({ intervalDays: 1, repetitions: 0 }, 'good', baseNow);
  assert.equal(g1.intervalDays, 1);
  const g2 = scheduleFlashcardReview(g1, 'good', baseNow);
  assert.equal(g2.intervalDays, 3);
  const g3 = scheduleFlashcardReview(g2, 'good', baseNow);
  assert.equal(g3.intervalDays, 7);
  const g4 = scheduleFlashcardReview(g3, 'good', baseNow);
  assert.equal(g4.intervalDays, 14);

  const card: FlashcardRecord = {
    id: 9,
    userId: 1,
    misconceptionId: 'test_due',
    subject: 'Mathematics',
    skillId: 'math_log_product_law',
    front: 'Q',
    back: 'A',
    example: 'Ex',
    source: 'mistake',
    intervalDays: g1.intervalDays,
    repetitions: g1.repetitions,
    dueAt: g1.dueAt,
    lastReviewedAt: baseNow,
  };
  assert.equal(getDueFlashcards([card], baseNow).length, 0, 'Not due immediately');
  assert.equal(
    getDueFlashcards([card], '2026-11-21T09:01:00.000Z').length,
    1,
    'Returns when 1 day has elapsed'
  );
});

test('Proof 7: CBT mock answers stay hidden until submission and UTME range requires full 4-subject mock', () => {
  const sample = ALL_SEED_QUESTIONS.slice(0, 4);
  const activePayload = sanitizeMockQuestionsForClient(sample, false);
  for (const item of activePayload) {
    assert.equal(item.correctOption, undefined);
    assert.equal(item.optionExplanations, undefined);
  }
  const submittedPayload = sanitizeMockQuestionsForClient(sample, true);
  assert.ok(submittedPayload[0].correctOption);
  assert.ok(submittedPayload[0].optionExplanations);

  // UTME estimate before 4-subject mock
  const noEvidence = calculateUtmeScoreRange([], 300);
  assert.equal(noEvidence.hasEnoughEvidence, false);
  assert.equal(noEvidence.label, 'Not enough evidence yet');

  // After full 4-subject mock
  const fullMock = calculateUtmeScoreRange(
    [
      {
        exam: 'UTME',
        subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
        submittedAt: '2026-11-20T10:00:00.000Z',
        scoreBreakdown: {
          'Use of English': { correct: 3, total: 4 },
          Mathematics: { correct: 3, total: 4 },
          Physics: { correct: 2, total: 4 },
          Chemistry: { correct: 3, total: 4 },
        },
      },
    ],
    300
  );
  assert.equal(fullMock.hasEnoughEvidence, true);
  assert.equal(fullMock.rangeLow, 260);
  assert.equal(fullMock.rangeHigh, 290);
  assert.equal(fullMock.gapToTarget, 25);
});

test('Proof 8: Immediate repeats after seeing explanation NEVER create mastery; mastery requires 3 unaided distinct questions across >= 2 days with delayed check', () => {
  const skillId = 'math_log_product_law';
  const baseAttempt = (overrides: Partial<AttemptRecord>): AttemptRecord => ({
    id: 1,
    userId: 1,
    questionId: 'q_math_log_1',
    skillId,
    selectedOption: 'B',
    writtenWork: null,
    misconceptionId: null,
    outcome: 'correct',
    marksEarned: null,
    marksTotal: null,
    teacherReviewFlag: false,
    selfExplanation: null,
    hintsUsed: 0,
    helpType: 'worked_steps',
    isNewQuestion: true,
    attemptMode: 'independent',
    sessionType: 'guided',
    timeSpentMs: 14000,
    idempotencyKey: null,
    attemptedAt: '2026-11-18T10:00:00.000Z',
    ...overrides,
  });

  // Scenario A: 1 miss followed by 3 immediate retries on same question => NOT mastered
  const immediateRepeats = [
    baseAttempt({ id: 1, outcome: 'incorrect', selectedOption: 'A', attemptedAt: '2026-11-18T10:00:00.000Z' }),
    baseAttempt({ id: 2, outcome: 'correct', attemptMode: 'retry_after_explanation', isNewQuestion: false, attemptedAt: '2026-11-18T10:01:00.000Z' }),
    baseAttempt({ id: 3, outcome: 'correct', attemptMode: 'retry_after_explanation', isNewQuestion: false, attemptedAt: '2026-11-18T10:02:00.000Z' }),
    baseAttempt({ id: 4, outcome: 'correct', attemptMode: 'retry_after_explanation', isNewQuestion: false, attemptedAt: '2026-11-18T10:03:00.000Z' }),
  ];
  const stateRepeat = evaluateSkillState(skillId, immediateRepeats, [], 'Africa/Lagos');
  assert.notEqual(stateRepeat.status, 'mastered');
  assert.equal(stateRepeat.unaidedCorrectQuestionIds.length, 0);

  // Scenario B: 3 unaided distinct questions on 2 different days (> 20h apart) => MASTERED
  const genuineMastery = [
    baseAttempt({ id: 10, questionId: 'q_math_log_1', attemptedAt: '2026-11-18T10:00:00.000Z' }),
    baseAttempt({ id: 11, questionId: 'q_math_log_2', attemptedAt: '2026-11-18T10:05:00.000Z' }),
    baseAttempt({ id: 12, questionId: 'q_math_log_3', attemptedAt: '2026-11-20T09:00:00.000Z' }),
  ];
  const stateMastered = evaluateSkillState(skillId, genuineMastery, [], 'Africa/Lagos');
  assert.equal(stateMastered.status, 'mastered');

  // Scenario C: Later mistake returns mastered skill back to practice
  const afterSlip = [
    ...genuineMastery,
    baseAttempt({ id: 13, questionId: 'q_math_log_1', outcome: 'incorrect', selectedOption: 'D', misconceptionId: 'math_log_dropped_ten_power', attemptedAt: '2026-11-21T10:00:00.000Z' }),
  ];
  const stateReturned = evaluateSkillState(skillId, afterSlip, [], 'Africa/Lagos');
  assert.notEqual(stateReturned.status, 'mastered');
});

test('Proof 9: End-to-end finale (Amina explains her v×t error and solves unseen BRT kinematics question unaided) + WASSCE theory rubric + deterministic math variants + calibration', () => {
  const unseenBrt = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_phy_kin_3')!;
  assert.equal(unseenBrt.correctOption, 'B'); // 60 m

  const aminaProgression: AttemptRecord[] = [
    {
      id: 301,
      userId: 1,
      questionId: 'q_phy_kin_1',
      skillId: 'phy_kinematics_distance',
      selectedOption: 'C',
      writtenWork: null,
      misconceptionId: 'phy_kin_used_vt_constant_speed',
      outcome: 'incorrect',
      marksEarned: null,
      marksTotal: null,
      teacherReviewFlag: false,
      selfExplanation: null,
      hintsUsed: 0,
      helpType: 'everyday_analogy',
      isNewQuestion: true,
      attemptMode: 'independent',
      sessionType: 'guided',
      timeSpentMs: 15000,
      idempotencyKey: 'fin-1',
      attemptedAt: '2026-11-18T10:00:00.000Z',
    },
    {
      id: 302,
      userId: 1,
      questionId: unseenBrt.id,
      skillId: 'phy_kinematics_distance',
      selectedOption: 'B',
      writtenWork: null,
      misconceptionId: null,
      outcome: 'correct',
      marksEarned: null,
      marksTotal: null,
      teacherReviewFlag: false,
      selfExplanation:
        'Before I used top speed times time (v*t), which assumed the car was already at 20 m/s. Starting from rest means average speed is half of top speed.',
      hintsUsed: 0,
      helpType: 'everyday_analogy',
      isNewQuestion: true,
      attemptMode: 'independent',
      sessionType: 'mistake_retest',
      timeSpentMs: 14000,
      idempotencyKey: 'fin-2',
      attemptedAt: '2026-11-20T10:00:00.000Z',
    },
  ];

  const finalState = evaluateSkillState('phy_kinematics_distance', aminaProgression, [], 'Africa/Lagos');
  assert.ok(finalState.unaidedCorrectQuestionIds.includes('q_phy_kin_3'));
  assert.ok(aminaProgression[1].selfExplanation!.length > 20);

  // WASSCE theory accepts BOTH factorisation and quadratic formula, and penalises missing root
  const theoryQ = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_math_quad_theory_1')!;
  const partialOnlyPositive = gradeTheoryResponse('(2x + 1)(x - 3) = 0, so x = 3', theoryQ.markingScheme!);
  assert.equal(partialOnlyPositive.marksEarned, 2);
  assert.equal(partialOnlyPositive.marksTotal, 3);
  assert.equal(partialOnlyPositive.missingSteps.length, 1);

  const altFormulaFull = gradeTheoryResponse(
    'Using quadratic formula: x = (5 ± √(25+24))/4 = (5 ± 7)/4, so x = 3 or x = -1/2',
    theoryQ.markingScheme!
  );
  assert.equal(altFormulaFull.marksEarned, 3);
  assert.match(altFormulaFull.methodRecognized || '', /Quadratic formula/i);

  // Deterministic math variant produces mathematically verified log10(12500) = 3(0.6990) + 2 = 4.0970
  const logVar = generateLogarithmVariant({ basePrime: 5, exponent: 3, powerOfTen: 2 });
  assert.equal(logVar.options!.B, '4.0970');
  assert.equal(logVar.status, 'draft'); // Still requires second-person review to publish

  const quadVar = generateQuadraticVariant({ a: 2, root1: 4, root2Numerator: -3 });
  assert.match(quadVar.stem, /2x² − 5x − 12 = 0/);

  // Calibration flags < 30 attempts as Uncalibrated
  const uncal = evaluateItemCalibration({
    questionId: 'q_phy_kin_1',
    attemptsCount: 12,
    correctCount: 7,
    optionDistribution: { A: 0, B: 7, C: 4, D: 1 },
    medianTimeMs: 19000,
    correctOption: 'B',
  });
  assert.equal(uncal.calibrationLabel, 'Uncalibrated');
  assert.ok(uncal.weakDistractors.includes('A'));
});

test('Proof 10: Deterministic Physics Kinematics, Ohm Law, and Chemistry Mole generators + HttpOnly cookie parser', () => {
  const kinVar = generateKinematicsVariant({ accel: 4, timeSec: 6 });
  // s = 0.5 * 4 * 36 = 72 m; vt distractor = 24 * 6 = 144 m
  assert.equal(kinVar.correctOption, 'B');
  assert.equal(kinVar.options!.B, '72 m');
  assert.equal(kinVar.options!.C, '144 m');
  assert.equal(kinVar.status, 'draft');

  const ohmVar = generateOhmsLawVariant({ voltage: 12, r1: 6, r2: 3, mode: 'parallel' });
  // R_total = (6*3)/(6+3) = 2 ohm; I = 12/2 = 6 A
  assert.equal(ohmVar.correctOption, 'B');
  assert.equal(ohmVar.options!.B, '6 A');
  assert.equal(ohmVar.status, 'draft');

  const moleVar = generateMoleVariant({ compound: 'Na2CO3', moles: 0.25 });
  // M = 106 g/mol; 26.5 g / 106 = 0.25 mol
  assert.equal(moleVar.correctOption, 'B');
  assert.equal(moleVar.options!.B, '0.25 mol');
  assert.match(moleVar.stem, /26\.5 g/);
  assert.equal(moleVar.status, 'draft');

  const cookies = parseCookieHeader('foo=bar; smartyou_session=tok%2E123; theme=light');
  assert.equal(cookies.smartyou_session, 'tok.123');
  assert.equal(cookies.foo, 'bar');
});

test('Proof 11: Study Hub covers all 57 syllabus skills across 17 subjects, 6 WordLab & Oral English modes, 9 audio novels, and aligned JAMB course checker subjects', () => {
  assert.equal(SEED_SKILLS.length, 57, `Expected 57 official skills, got ${SEED_SKILLS.length}`);
  for (const sk of SEED_SKILLS) {
    const note = SYLLABUS_STUDY_NOTES[sk.id];
    assert.ok(note, `Missing 1-page study note for skill ${sk.id}`);
    assert.ok(note.examWeightPct >= 50 && note.examWeightPct <= 100);
    assert.ok(note.coreRule.length > 10 && note.workedExample.length > 10);
  }

  const wordModes = new Set(WORDLAB_ITEMS.map((item) => item.mode));
  for (const mode of [
    'oral_stress',
    'phonetics_rhyme',
    'emphatic_stress',
    'nearest_opposite',
    'idioms',
    'listen_spell',
  ] as const) {
    assert.ok(wordModes.has(mode), `Missing WordLab mode ${mode}`);
  }

  assert.ok(LITERATURE_NOVELS.length >= 9, `Expected >= 9 audio novels, got ${LITERATURE_NOVELS.length}`);
  for (const novel of LITERATURE_NOVELS) {
    assert.ok(novel.audioScript.length > 80, `Novel ${novel.id} missing audio script`);
    assert.ok(novel.checkQuestions.length >= 2, `Novel ${novel.id} needs >= 2 check questions`);
  }

  const validSubjects = new Set<string>([
    ...SEED_SKILLS.map((s) => s.subject),
    ...UNCOVERED_SUBJECTS.map((u) => u.subject),
    'Geography',
    'Commerce',
    'Financial Accounting',
    'Christian Religious Studies',
    'Islamic Religious Studies',
    'Civic Education',
  ]);
  assert.ok(JAMB_COURSES.length >= 12);
  for (const course of JAMB_COURSES) {
    assert.ok(course.requiredUtme.includes('Use of English'));
    for (const subj of course.requiredUtme) {
      assert.ok(
        validSubjects.has(subj),
        `Course ${course.course} references unknown subject "${subj}"`
      );
    }
  }
});

test('Proof 12: Multi-subject WASSCE Theory rubric grader awards M1/A1/B2 marks across Physics, Financial Accounting, and Use of English', () => {
  const phyTheory = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_theory_phy_kin_1')!;
  assert.ok(phyTheory && phyTheory.markingScheme);
  const phyFull = gradeTheoryResponse(
    'Using v = u + at: v = 0 + (2.5)(8) = 20 m/s. Distance s = 1/2 a t^2 = 0.5 * 2.5 * 64 = 80 m.',
    phyTheory.markingScheme
  );
  assert.equal(phyFull.marksEarned, 4);
  assert.equal(phyFull.marksTotal, 4);
  assert.match(phyFull.methodRecognized || '', /WAEC step-by-step/i);

  const acctTheory = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_theory_acct_dep_1')!;
  assert.ok(acctTheory && acctTheory.markingScheme);
  const acctPartial = gradeTheoryResponse(
    'Annual depreciation = (450,000 - 50,000) / 5 = 400,000 / 5 = 80,000.',
    acctTheory.markingScheme
  );
  assert.equal(acctPartial.marksEarned, 2);
  assert.equal(acctPartial.marksTotal, 4);
  assert.equal(acctPartial.missingSteps.length, 2);

  const engTheory = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_theory_eng_summary_1')!;
  assert.ok(engTheory && engTheory.markingScheme);
  const engFull = gradeTheoryResponse(
    '1. Poor rural roads delay crop transport during heavy rain. 2. Unreliable electricity prevents cold storage at markets.',
    engTheory.markingScheme
  );
  assert.equal(engFull.marksEarned, 4);
  assert.equal(engFull.marksTotal, 4);
});

test('Proof 13: Annual Papers Archive (2000–2026) builds 27 unique syllabus-balanced papers per subject and upgrades automatically to Official Licensed papers when imported', () => {
  assert.equal(PAPER_YEARS.length, 27);
  assert.equal(PAPER_YEARS[0], 2026);
  assert.equal(PAPER_YEARS[PAPER_YEARS.length - 1], 2000);

  const eng2024 = assembleAnnualPaperQuestions({
    subject: 'Use of English',
    exam: 'UTME',
    year: 2024,
    publishedQuestions: ALL_SEED_QUESTIONS,
  });
  assert.equal(eng2024.questions.length, 60);
  assert.equal(new Set(eng2024.questions.map((q) => q.id)).size, 60);
  assert.equal(eng2024.paperType, 'exam_style_syllabus_paper');

  const phy2000 = assembleAnnualPaperQuestions({
    subject: 'Physics',
    exam: 'UTME',
    year: 2000,
    publishedQuestions: ALL_SEED_QUESTIONS,
  });
  const phy2026 = assembleAnnualPaperQuestions({
    subject: 'Physics',
    exam: 'UTME',
    year: 2026,
    publishedQuestions: ALL_SEED_QUESTIONS,
  });
  assert.equal(phy2000.questions.length, 40);
  assert.equal(phy2026.questions.length, 40);
  assert.notDeepEqual(
    phy2000.questions.map((q) => q.id),
    phy2026.questions.map((q) => q.id),
    'Different years must draw distinct annual paper slices'
  );

  const wassceChem = assembleAnnualPaperQuestions({
    subject: 'Chemistry',
    exam: 'WASSCE',
    year: 2023,
    publishedQuestions: ALL_SEED_QUESTIONS,
  });
  assert.equal(wassceChem.questions.length, 50);

  // Verify licensed official past questions take priority for their exact year
  const mockLicensed = {
    ...ALL_SEED_QUESTIONS.find((q) => q.subject === 'Physics' && q.options !== null)!,
    id: 'past_utme_2022_licensed_test_1',
    exam: 'UTME' as const,
    sourceType: 'licensed_past_question' as const,
    year: 2022,
    paper: 'UTME Physics 2022 Paper I',
    questionNo: 1,
    rightsStatus: 'Licensed Test Clearance',
  };
  const phy2022Licensed = assembleAnnualPaperQuestions({
    subject: 'Physics',
    exam: 'UTME',
    year: 2022,
    publishedQuestions: [...ALL_SEED_QUESTIONS, mockLicensed],
  });
  assert.equal(phy2022Licensed.paperType, 'licensed_past_paper');
  assert.equal(phy2022Licensed.questions.length, 1);
  assert.equal(phy2022Licensed.questions[0].id, mockLicensed.id);
});

test('Proof 14: CSV parser, licensed API normalizer, adaptive weekly timetable + countdowns, and Paper 2 Theory / Paper 3 Practical archive for new subjects', () => {
  // 1. RFC-4180 CSV parser handles template + quoted commas
  const parsed = parsePastPaperCsv(PAST_PAPER_CSV_TEMPLATE);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].subject, 'Physics');
  assert.equal(parsed.items[0].correctOption, 'B');
  assert.equal(parsed.items[0].options?.B, '24 m');
  assert.match(parsed.items[0].workedSolution || '', /s = ut \+ ½at²/);

  // 2. Licensed API normalizer (ALOC / Sdash) strips HTML and maps subjects
  assert.equal(mapSubjectToAlocSlug('Islamic Religious Studies'), 'irk');
  assert.equal(mapSubjectToAlocSlug('Computer Studies'), 'computer');
  const norm = normalizeLicensedApiItems(
    'aloc',
    {
      data: [
        {
          question: '<p>What is the SI unit of <b>power</b>?</p>',
          option: { a: 'Joule', b: 'Watt', c: 'Newton', d: 'Pascal' },
          answer: 'b',
          examyear: '2021',
          examtype: 'utme',
          solution: '<em>Power = Work / Time = J/s = Watt.</em>',
        },
      ],
    },
    { exam: 'UTME', subject: 'Physics', year: 2021 }
  );
  assert.equal(norm.length, 1);
  assert.equal(norm[0].stem, 'What is the SI unit of power?');
  assert.equal(norm[0].correctOption, 'B');
  assert.equal(norm[0].options?.B, 'Watt');

  const normStationV1 = normalizeLicensedApiItems(
    'aloc',
    {
      data: [
        {
          id: 'aloc-v1-sample',
          text: 'The stress experienced by a wire of diameter d loaded by weight W is',
          options: { A: 'W/d', B: '2W/πd²', C: '4W/πd²', D: '8W/πd²' },
          correctAnswer: 'C',
          examType: 'jamb',
          subject: 'physics',
          year: 2024,
          questionNumber: 1,
        },
      ],
    },
    { exam: 'UTME', subject: 'Physics', year: 2024 }
  );
  assert.equal(normStationV1.length, 1);
  assert.equal(normStationV1[0].correctOption, 'C');
  assert.equal(normStationV1[0].questionNo, 1);
  assert.equal(normStationV1[0].year, 2024);

  // 3. Exam countdowns and adaptive 7-day weekly timetable
  const countdowns = computeExamCountdowns(
    { utme: '2026-04-20', wassce: '2026-06-10' },
    ['UTME', 'WASSCE'],
    '2026-04-01T08:00:00.000Z'
  );
  assert.equal(countdowns[0].exam, 'UTME');
  assert.equal(countdowns[0].daysRemaining, 19);
  assert.equal(countdowns[0].urgency, 'urgent');
  assert.equal(countdowns[1].exam, 'WASSCE');
  assert.equal(countdowns[1].daysRemaining, 70);
  assert.equal(countdowns[1].urgency, 'upcoming');

  const timetable = generateWeeklyStudyTimetable({
    exams: ['UTME', 'WASSCE'],
    examDates: { utme: '2026-04-20', wassce: '2026-06-10' },
    subjects: ['Use of English', 'Geography', 'Computer Studies', 'Islamic Religious Studies'],
    dailyMinutes: 25,
    skillStates: [
      {
        skillId: 'geo_map_reading_scale',
        status: 'priority',
        priorityReason: 'Dropped a zero converting RF scale cm to km',
        errorPatternCounts: { geo_rf_cm_km_zero_slip: 2 },
        unaidedCorrectQuestionIds: [],
        unaidedCorrectDays: [],
        firstUnaidedCorrectAt: null,
        masteredAt: null,
        recommendedHelpType: 'diagram',
        prerequisiteNeeded: false,
      },
    ],
    skills: SEED_SKILLS,
    dueFlashcardsCount: 5,
    nowIso: '2026-04-01T08:00:00.000Z',
  });
  assert.equal(timetable.weekPlan.length, 7);
  assert.equal(timetable.weekPlan[0].isToday, true);
  assert.equal(timetable.weekPlan[0].actionSkillId, 'geo_map_reading_scale');
  assert.equal(timetable.weekPlan[5].focusType, 'cbt_mock');
  assert.ok(timetable.weekPlan.some((d) => d.focusType === 'annual_paper'));
  assert.ok(timetable.weekPlan.some((d) => d.focusType === 'flashcards'));

  // 4. Paper 2 Theory & Paper 3 Practical archive + rubric grading on new subjects
  const geoTheoryPaper = assembleAnnualPaperQuestions({
    subject: 'Geography',
    exam: 'WASSCE',
    year: 2026,
    paperPart: 'paper2_theory',
    publishedQuestions: ALL_SEED_QUESTIONS,
  });
  assert.equal(geoTheoryPaper.paperPart, 'paper2_theory');
  assert.ok(geoTheoryPaper.questions.some((q) => q.id === 'q_geo_theory_1'));

  const compPracticalPaper = assembleAnnualPaperQuestions({
    subject: 'Computer Studies',
    exam: 'WASSCE',
    year: 2026,
    paperPart: 'paper3_practical',
    publishedQuestions: ALL_SEED_QUESTIONS,
  });
  assert.equal(compPracticalPaper.paperPart, 'paper3_practical');
  assert.ok(compPracticalPaper.questions.some((q) => q.id === 'q_comp_practical_1'));

  const geoTheoryQ = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_geo_theory_1')!;
  const geoGraded = gradeTheoryResponse(
    'VI = 550 - 250 = 300 m. HE = 6 * 500 = 3,000 m. Gradient = 300/3000 = 1:10.',
    geoTheoryQ.markingScheme!
  );
  assert.equal(geoGraded.marksEarned, 4);
  assert.equal(geoGraded.marksTotal, 4);

  const compTheoryQ = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_comp_theory_1')!;
  const compGraded = gradeTheoryResponse(
    'Primary key is student_id because it is unique. SELECT full_name, math_score FROM Students WHERE class_name = "SS3" AND math_score >= 70 ORDER BY math_score DESC;',
    compTheoryQ.markingScheme!
  );
  assert.equal(compGraded.marksEarned, 4);
  assert.equal(compGraded.marksTotal, 4);
});

test('Proof 15 (Audit Defect E): Zero check-# duplicates, distinct Electrolysis vs Organic Chemistry skills, and 100% question-to-skill subject alignment', () => {
  const skillById = new Map(SEED_SKILLS.map((sk) => [sk.id, sk]));
  assert.ok(skillById.has('chem_organic_electrolysis'), 'Electrolysis skill must exist');
  assert.ok(skillById.has('chem_organic_hydrocarbons'), 'Organic Chemistry Hydrocarbons skill must exist');
  assert.notEqual(
    skillById.get('chem_organic_electrolysis')!.topic,
    skillById.get('chem_organic_hydrocarbons')!.topic
  );

  for (const q of ALL_SEED_QUESTIONS) {
    assert.equal(
      /check\s*#\d+/i.test(q.stem),
      false,
      `Found prohibited generated label on ${q.id}: ${q.stem}`
    );
    const linkedSkill = skillById.get(q.skillId);
    assert.ok(linkedSkill, `Question ${q.id} references unknown skillId ${q.skillId}`);
    assert.equal(
      linkedSkill!.subject,
      q.subject,
      `Cross-subject mismatch on ${q.id}: question subject ${q.subject} != skill subject ${linkedSkill!.subject}`
    );
  }

  // Searching "electrolysis" must NEVER return Pentane / alkane questions
  const elecSearch = ALL_SEED_QUESTIONS.filter(
    (q) =>
      q.subject === 'Chemistry' &&
      (q.topic.toLowerCase().includes('electrolysis') || q.stem.toLowerCase().includes('electrolysis'))
  );
  assert.ok(elecSearch.length >= 40, 'Expected substantial Chemistry electrolysis coverage');
  for (const q of elecSearch) {
    assert.equal(
      /pentane|alkane|homologous series/i.test(q.stem),
      false,
      `Electrolysis search leaked organic chemistry item ${q.id}: ${q.stem}`
    );
  }
});

test('Proof 16 (Audit Defect B): Cross-subject adaptive recommendation guard never pairs English skill with Chemistry Electrolysis miss', () => {
  const chemElecQ = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_theory_chem_elec_1')!;
  assert.ok(chemElecQ);
  assert.equal(chemElecQ.subject, 'Chemistry');
  assert.equal(chemElecQ.skillId, 'chem_organic_electrolysis');

  const chemMissAttempt: AttemptRecord = {
    id: 901,
    userId: 42,
    questionId: chemElecQ.id,
    skillId: chemElecQ.skillId,
    selectedOption: null,
    writtenWork: 'Q = I × t = 2 × 965 = 1900 C, mass = 10 g',
    misconceptionId: 'theory_missing_step',
    outcome: 'incorrect',
    marksEarned: 1,
    marksTotal: 4,
    teacherReviewFlag: false,
    selfExplanation: null,
    hintsUsed: 0,
    helpType: 'worked_steps',
    isNewQuestion: true,
    attemptMode: 'independent',
    sessionType: 'guided',
    timeSpentMs: 42000,
    idempotencyKey: 'audit-b-1',
    attemptedAt: '2026-12-21T10:00:00.000Z',
  };

  const briefing = generateReturningBriefing({
    firstName: 'Tunde',
    timezone: 'Africa/Lagos',
    dailyMinutes: 20,
    nowIso: '2026-12-22T08:00:00.000Z',
    diagnosticStatus: 'completed',
    diagnosticState: null,
    attempts: [chemMissAttempt],
    skillStates: [
      {
        skillId: 'eng_concord_proximity',
        status: 'priority',
        priorityReason: 'English concord needs review',
        errorPatternCounts: {},
        unaidedCorrectQuestionIds: [],
        unaidedCorrectDays: [],
        firstUnaidedCorrectAt: null,
        masteredAt: null,
        recommendedHelpType: 'worked_steps',
        prerequisiteNeeded: false,
      },
      {
        skillId: 'chem_organic_electrolysis',
        status: 'priority',
        priorityReason: 'Electrolysis calculation needs review',
        errorPatternCounts: { theory_missing_step: 1 },
        unaidedCorrectQuestionIds: [],
        unaidedCorrectDays: [],
        firstUnaidedCorrectAt: null,
        masteredAt: null,
        recommendedHelpType: 'worked_steps',
        prerequisiteNeeded: false,
      },
    ],
    skills: SEED_SKILLS,
    questions: ALL_SEED_QUESTIONS,
    flashcards: [],
    subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
  });

  assert.equal(briefing.recommendedPlan.prioritySkillId, 'chem_organic_electrolysis');
  assert.equal(briefing.recommendedPlan.prioritySubject, 'Chemistry');
  assert.equal(
    /neither|either|concord|english/i.test(briefing.whyThisLesson),
    false,
    `Cross-subject leak detected in briefing: ${briefing.whyThisLesson}`
  );
  assert.match(briefing.whyThisLesson, /1\/4-mark/);
});

test('Proof 17 (Audit Defect C): 4-mark Chemistry Electrolysis written response scoring 1/4 identifies earned formula vs missing steps and is never skipped', () => {
  const chemElecQ = ALL_SEED_QUESTIONS.find((q) => q.id === 'q_theory_chem_elec_1')!;
  assert.ok(chemElecQ && chemElecQ.markingScheme);

  // Student writes formula Q = I * t = 2 * 965 correctly, makes arithmetic/conversion errors on rest
  const partialReport = gradeTheoryResponse(
    'Q = I * t = 2 * 965 = 1830 C. Mass of silver = 1830 / 108 = 16.9 g.',
    chemElecQ.markingScheme
  );
  assert.equal(partialReport.marksEarned, 1);
  assert.equal(partialReport.marksTotal, 4);
  assert.equal(partialReport.criterionBreakdown.filter((c) => c.matched).length, 1);
  assert.equal(partialReport.missingSteps.length, 3);
  assert.match(partialReport.feedbackSummary, /Earned 1 of 4 marks/);
  assert.equal(/skip/i.test(partialReport.feedbackSummary), false);
});

test('Proof 18 (Audit Defect G): JAMB admission checker evaluates BOTH compulsory subjects and required elective slots without double-counting', () => {
  const law = JAMB_COURSES.find((c) => c.id === 'law')!;
  assert.ok(law);
  assert.equal(law.electiveSlots, 2);

  // 4-science student: Use of English, Mathematics, Physics, Chemistry
  // Missing Literature-in-English (1 compulsory) + 2 Arts/Social Science electives = 3 missing requirements!
  const scienceStudentCheck = evaluateCourseEligibility(law, [
    'Use of English',
    'Mathematics',
    'Physics',
    'Chemistry',
  ]);
  assert.equal(scienceStudentCheck.isEligible, false);
  assert.deepEqual(scienceStudentCheck.missingCompulsory, ['Literature-in-English']);
  assert.equal(scienceStudentCheck.matchedElectives.length, 0);
  assert.equal(scienceStudentCheck.missingElectiveCount, 2);
  assert.equal(scienceStudentCheck.totalMissingRequirements, 3);
  assert.match(scienceStudentCheck.statusLabel, /Missing 3 requirements/i);
  assert.equal(scienceStudentCheck.suggestedSubjectsToAdd.length, 3);

  // Student with Use of English + Literature-in-English + 1 Science + 1 Arts (Government) -> missing 1 elective
  const partialLawCheck = evaluateCourseEligibility(law, [
    'Use of English',
    'Literature-in-English',
    'Government',
    'Biology',
  ]);
  assert.equal(partialLawCheck.isEligible, false);
  assert.equal(partialLawCheck.missingCompulsory.length, 0);
  assert.equal(partialLawCheck.matchedElectives.length, 1);
  assert.equal(partialLawCheck.missingElectiveCount, 1);
  assert.equal(partialLawCheck.totalMissingRequirements, 1);

  // Valid Law student: Use of English, Literature-in-English, Government, Christian Religious Studies
  const validLawCheck = evaluateCourseEligibility(law, [
    'Use of English',
    'Literature-in-English',
    'Government',
    'Christian Religious Studies',
  ]);
  assert.equal(validLawCheck.isEligible, true);
  assert.equal(validLawCheck.totalMissingRequirements, 0);
  assert.equal(validLawCheck.matchedElectives.length, 2);

  // Every course in JAMB_COURSES must sum to 4 UTME slots and carry IBASS source metadata
  for (const course of JAMB_COURSES) {
    assert.equal(
      course.requiredUtme.length + course.electiveSlots,
      4,
      `Course ${course.course} must define 4 total UTME slots`
    );
    assert.ok(course.sourceUrl.startsWith('https://'));
    assert.ok(course.lastVerified.length >= 8);
  }
});

test('Proof 19 (Phase 2 Progress & Syllabus Objective Coverage): First-attempt accuracy excludes retries/skips/unresolved items and measures exact syllabus objective coverage %', () => {
  const conflictMap = new Map<string, string | null | undefined>([
    ['q1', 'verified'],
    ['q2', 'verified'],
    ['q3', 'unresolved'],
    ['q4', 'verified'],
  ]);

  const metrics = computeFirstAttemptAccuracy(
    [
      // Fresh correct first attempt -> counts (1/2)
      { questionId: 'q1', skillId: 'phy_kinematics_distance', outcome: 'correct', isNewQuestion: true, isRetry: false },
      // Fresh incorrect first attempt -> counts (1/2)
      { questionId: 'q2', skillId: 'chem_organic_electrolysis', outcome: 'incorrect', isNewQuestion: true, isRetry: false },
      // Retry of q2 -> MUST NOT inflate first-attempt accuracy
      { questionId: 'q2', skillId: 'chem_organic_electrolysis', outcome: 'correct', isNewQuestion: false, isRetry: true },
      // Unresolved/disputed item -> excluded from denominator
      { questionId: 'q3', skillId: 'math_log_product_law', outcome: 'incorrect', isNewQuestion: true, isRetry: false },
      // Skipped first attempt -> tracked separately, excluded from denominator
      { questionId: 'q4', skillId: 'eng_concord_proximity', outcome: 'skipped', isNewQuestion: true, isRetry: false },
    ],
    conflictMap
  );

  assert.equal(metrics.correct, 1);
  assert.equal(metrics.total, 2);
  assert.equal(metrics.pct, 50);
  assert.equal(metrics.skippedCount, 1);
  assert.equal(metrics.unresolvedExcluded, 1);
  assert.equal(metrics.retriesTrackedSeparately, 1);
  assert.match(metrics.label, /1 of 2 resolved first attempts correct \(50%\)/);

  // Syllabus objective coverage measures distinct official syllabusRef objectives rather than raw question count
  const enrolled = ['Chemistry', 'Physics'];
  const cov = computeSyllabusObjectiveCoverage(
    enrolled,
    SEED_SKILLS,
    [
      { skillId: 'chem_organic_electrolysis' },
      { skillId: 'chem_organic_electrolysis' }, // repeated attempts on same objective must NOT inflate objective count
      { skillId: 'phy_kinematics_distance' },
    ],
    [
      { skillId: 'chem_organic_electrolysis', status: 'developing' },
      { skillId: 'phy_kinematics_distance', status: 'mastered' },
    ]
  );

  const chemCov = cov.bySubject.find((s) => s.subject === 'Chemistry')!;
  const phyCov = cov.bySubject.find((s) => s.subject === 'Physics')!;
  assert.equal(chemCov.practisedObjectives, 1);
  assert.equal(chemCov.masteredOrStrongObjectives, 0);
  assert.ok(chemCov.totalObjectives >= 4, 'Chemistry has >= 4 distinct syllabus objectives');
  assert.equal(phyCov.practisedObjectives, 1);
  assert.equal(phyCov.masteredOrStrongObjectives, 1);

  const bars = computeSubjectMasteryBars(enrolled, SEED_SKILLS, [
    { skillId: 'chem_organic_electrolysis', status: 'developing' },
    { skillId: 'phy_kinematics_distance', status: 'mastered' },
  ]);
  assert.equal(bars.find((b) => b.subject === 'Physics')!.mastered, 1);
  assert.equal(bars.find((b) => b.subject === 'Chemistry')!.developing, 1);
});

test('Proof 20 (Phase 2 Adaptive Timetable): Schedules Priority #1 AND Priority #2 in order without skipping, ignores unenrolled subjects, and uses honest Practice Edition labels', () => {
  const timetable = generateWeeklyStudyTimetable({
    exams: ['UTME', 'WASSCE'],
    examDates: { utme: '2026-06-15' },
    subjects: ['Chemistry', 'Physics', 'Mathematics', 'Use of English'],
    dailyMinutes: 25,
    skillStates: [
      // Unenrolled subject priority skill -> must NEVER appear in student's plan
      {
        skillId: 'geo_map_reading_scale',
        status: 'priority',
        priorityReason: 'Unenrolled Geography skill',
        errorPatternCounts: {},
        unaidedCorrectQuestionIds: [],
        unaidedCorrectDays: [],
        firstUnaidedCorrectAt: null,
        masteredAt: null,
        recommendedHelpType: 'diagram',
        prerequisiteNeeded: false,
      },
      // Priority #1 (Chemistry)
      {
        skillId: 'chem_organic_electrolysis',
        status: 'priority',
        priorityReason: 'Faraday conversion step missed',
        errorPatternCounts: { theory_missing_step: 2 },
        unaidedCorrectQuestionIds: [],
        unaidedCorrectDays: [],
        firstUnaidedCorrectAt: null,
        masteredAt: null,
        recommendedHelpType: 'worked_steps',
        prerequisiteNeeded: false,
      },
      // Priority #2 (Physics) — previously skipped because i=1 was an annual paper day!
      {
        skillId: 'phy_kinematics_distance',
        status: 'priority',
        priorityReason: 'Used v*t instead of 1/2 a t^2',
        errorPatternCounts: { phy_kin_used_vt_constant_speed: 2 },
        unaidedCorrectQuestionIds: [],
        unaidedCorrectDays: [],
        firstUnaidedCorrectAt: null,
        masteredAt: null,
        recommendedHelpType: 'everyday_analogy',
        prerequisiteNeeded: false,
      },
    ],
    skills: SEED_SKILLS,
    dueFlashcardsCount: 1,
    nowIso: '2026-04-01T08:00:00.000Z',
  });

  const skillDays = timetable.weekPlan.filter((d) => d.focusType === 'priority_skill');
  const scheduledSkillIds = skillDays.map((d) => d.actionSkillId);

  assert.equal(scheduledSkillIds[0], 'chem_organic_electrolysis');
  assert.equal(scheduledSkillIds[1], 'phy_kinematics_distance');
  assert.equal(scheduledSkillIds.includes('geo_map_reading_scale'), false);

  // Honest provenance labels: no "Annual Paper" claims
  for (const day of timetable.weekPlan) {
    assert.equal(/annual paper/i.test(day.title), false, `Found misleading label: ${day.title}`);
    assert.equal(/annual paper/i.test(day.focusLabel), false, `Found misleading focusLabel: ${day.focusLabel}`);
  }
  assert.match(timetable.readinessNote, /2 priority weak skills/);
  assert.equal(/2000–2026 annual papers/i.test(timetable.readinessNote), false);
});

test('Proof 21 (Phase 2 Release & Capabilities): Release metadata is versioned cleanly for dev/prod verification', () => {
  assert.match(APP_RELEASE.version, /^\d+\.\d+\.\d+$/);
  assert.ok(APP_RELEASE.capabilities.includes('syllabus-objective-coverage-metrics'));
  assert.ok(APP_RELEASE.capabilities.includes('immutable-cbt-and-duel-submissions'));
  assert.ok(APP_RELEASE.capabilities.includes('relevance-ranked-question-search'));
  assert.ok(APP_RELEASE.capabilities.includes('offline-theory-and-retry-sync-integrity'));
});

test('Proof 22 (Phase 3 Question Search Relevance): Multi-token search ranks Electrolysis items first and supports multi-word queries like Faraday electrolysis', () => {
  const skillNameById = new Map(SEED_SKILLS.map((sk) => [sk.id, sk.name]));

  const singleWord = rankQuestionsBySearch(ALL_SEED_QUESTIONS, {
    query: 'electrolysis',
    skillNameById,
  });
  assert.ok(singleWord.length >= 20, `Expected >= 20 electrolysis matches, got ${singleWord.length}`);
  // Top 10 results must ALL be Chemistry Electrolysis questions — zero Alkane/Pentane noise
  for (const top of singleWord.slice(0, 10)) {
    assert.equal(top.subject, 'Chemistry');
    assert.equal(top.skillId, 'chem_organic_electrolysis');
    assert.equal(/pentane|alkane/i.test(top.stem), false, `Alkane leak in electrolysis search: ${top.stem}`);
  }

  // Multi-word non-contiguous query ("Faraday electrolysis") must match relevant Faraday electrolysis questions
  const multiWord = rankQuestionsBySearch(ALL_SEED_QUESTIONS, {
    query: 'Faraday electrolysis',
    skillNameById,
  });
  assert.ok(multiWord.length >= 1, 'Multi-word query "Faraday electrolysis" should return relevant matches');
  assert.equal(multiWord[0].subject, 'Chemistry');
  assert.equal(multiWord[0].skillId, 'chem_organic_electrolysis');
});

test('Proof 23 (Phase 3 Literature Syllabus Currency): Every prescribed literature guide declares verified 2025/2026–2030 cycle and chapter coverage scope', () => {
  assert.ok(LITERATURE_NOVELS.length >= 9);
  for (const novel of LITERATURE_NOVELS) {
    assert.ok(
      /2025|2026–2030/.test(novel.syllabusCycle),
      `${novel.title} must specify active 2025/2026 or 2026–2030 syllabusCycle`
    );
    assert.ok(novel.coverageNote.length >= 20, `${novel.title} missing honest coverageNote`);
    assert.match(novel.lastVerified, /^\d{4}-\d{2}$/);
    assert.ok(novel.chapters.length >= 3, `${novel.title} needs >= 3 structured chapter/act sections`);
    assert.ok(novel.checkQuestions.length >= 2, `${novel.title} needs self-check questions`);
  }
});

test('Proof 24 (Phase 4 Provenance & Release Parity): Unlicensed sets never claim official past-paper provenance and v2.9.0 capabilities are registered', () => {
  const assembled = assembleAnnualPaperQuestions({
    publishedQuestions: ALL_SEED_QUESTIONS,
    subject: 'Chemistry',
    exam: 'UTME',
    year: 2025,
    paperPart: 'paper1_objective',
  });
  assert.equal(assembled.paperType, 'exam_style_syllabus_paper');
  assert.equal(assembled.completenessStatus, 'original_practice');
  assert.equal(/official past paper/i.test(assembled.provenanceLabel), false);
  assert.ok(APP_RELEASE.capabilities.includes('separated-licensed-vs-practice-sets'));
  assert.ok(APP_RELEASE.capabilities.includes('client-server-release-parity-check'));
});

test('Proof 25 (v3.0.0 AI Study Studio & Cloud Sync): Cosine similarity ranking and new capabilities are registered', () => {
  assert.equal(Math.round(cosineSimilarity([1, 0, 0], [1, 0, 0]) * 1000) / 1000, 1);
  assert.equal(Math.round(cosineSimilarity([1, 0, 0], [0, 1, 0]) * 1000) / 1000, 0);
  assert.equal(Math.round(cosineSimilarity([1, 0], [-1, 0]) * 1000) / 1000, -1);
  assert.equal(cosineSimilarity([], []), 0);
  assert.equal(cosineSimilarity([1, 2], [1, 2, 3]), 0);
  assert.ok(
    cosineSimilarity([0.9, 0.2, 0.1], [0.85, 0.25, 0.1]) >
      cosineSimilarity([0.9, 0.2, 0.1], [0.1, 0.1, 0.95])
  );
  assert.equal(APP_RELEASE.version, '3.0.0');
  assert.ok(APP_RELEASE.capabilities.includes('firebase-auth-and-firestore-cloud-notes'));
  assert.ok(APP_RELEASE.capabilities.includes('gemini-decision-2-calibrated-rubric-routing'));
  assert.ok(APP_RELEASE.capabilities.includes('gemini-embedding-2-multimodal-semantic-match'));
  assert.ok(APP_RELEASE.capabilities.includes('gemini-helium-office-pdf-document-analyst'));
});





