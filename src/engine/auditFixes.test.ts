import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMISSIONS_RULES,
  calculateAdmissionsEstimate,
  type AdmissionsRuleDefinition,
} from './landingAdmissions';
import {
  HERO_PHYSICS_FOLLOWUP,
  HERO_PHYSICS_PRIMARY,
  buildOneSentenceFeedback,
  buildPracticeFollowUpCheck,
  buildSavedHeroAttempt,
  calculateVernierReading,
  computeQuizScore,
  getSubjectState,
  getVernierQuickCheck,
  recordSubjectAnswer,
  resetSubjectState,
  setSubjectActiveIndex,
  type QuizProgressStore,
} from './landingQuiz';
import { calculateUniversityAggregate, getFormulaWeights } from './postUtme';
import { UNIVERSITY_SCREENING_PROFILES } from '../data/postUtmeData';

// ============================================================
// PHASE 2: ADMISSIONS CALCULATOR CONSISTENCY & HONESTY TESTS
// ============================================================

test('UI Law (50/0/50) vs OAU Computer Engineering (50/10/40) produce rule-accurate, distinct breakdowns for UTME 360 + 3 B3 & 2 C4', () => {
  const uiResult = calculateAdmissionsEstimate({
    presetId: 'ui-law',
    utmeScoreRaw: 360,
    oLevelProfileId: '3b3-2c4',
    screeningPercentRaw: 70,
    screeningMode: 'hypothetical',
  });

  const oauResult = calculateAdmissionsEstimate({
    presetId: 'oau-eng',
    utmeScoreRaw: 360,
    oLevelProfileId: '3b3-2c4',
    screeningPercentRaw: 70,
    screeningMode: 'hypothetical',
  });

  assert.equal(uiResult.valid, true);
  assert.equal(oauResult.valid, true);

  // UI Law: 50 / 0 / 50 -> UTME 45.0/50, O'Level 0/0, Screening 35.0/50 -> Total 80.0%
  assert.deepEqual(
    uiResult.components.map((c) => [c.key, c.earned, c.max]),
    [
      ['utme', 45.0, 50],
      ['olevel', 0, 0],
      ['screening', 35.0, 50],
    ]
  );
  assert.equal(uiResult.totalPercent, 80.0);

  // OAU Comp Eng: 50 / 10 / 40 -> UTME 45.0/50, O'Level 7.6/10, Screening 28.0/40 -> Total 80.6%
  assert.deepEqual(
    oauResult.components.map((c) => [c.key, c.earned, c.max]),
    [
      ['utme', 45.0, 50],
      ['olevel', 7.6, 10],
      ['screening', 28.0, 40],
    ]
  );
  assert.equal(oauResult.totalPercent, 80.6);

  // Components sum cleanly to total and maxima match rule weights
  const uiSum = uiResult.components.reduce((acc, c) => acc + c.earned, 0);
  const oauSum = oauResult.components.reduce((acc, c) => acc + c.earned, 0);
  assert.ok(Math.abs(uiSum - (uiResult.totalPercent ?? 0)) <= 0.1);
  assert.ok(Math.abs(oauSum - (oauResult.totalPercent ?? 0)) <= 0.1);
  assert.notEqual(uiResult.totalPercent, oauResult.totalPercent);
});

test('Changing O-Level grades never silently alters the student screening score', () => {
  const withA1 = calculateAdmissionsEstimate({
    presetId: 'unilag-cs',
    utmeScoreRaw: 300,
    oLevelProfileId: '5a1',
    screeningPercentRaw: 72,
    screeningMode: 'actual',
  });
  const withC6 = calculateAdmissionsEstimate({
    presetId: 'unilag-cs',
    utmeScoreRaw: 300,
    oLevelProfileId: '5c6',
    screeningPercentRaw: 72,
    screeningMode: 'actual',
  });

  const scrA1 = withA1.components.find((c) => c.key === 'screening')!;
  const scrC6 = withC6.components.find((c) => c.key === 'screening')!;
  assert.equal(scrA1.earned, 21.6);
  assert.equal(scrC6.earned, 21.6);
  assert.equal(withA1.screeningPercent, 72);
  assert.equal(withC6.screeningPercent, 72);
});

test('UNN Pharmacy (60/40/0) weights UTME 60% and O-Level 40% with 0% screening', () => {
  const res = calculateAdmissionsEstimate({
    presetId: 'unn-pharm',
    utmeScoreRaw: 320,
    oLevelProfileId: '5b3', // 80% of 40 = 32.0
    screeningPercentRaw: 95, // ignored because screeningWeight === 0
    screeningMode: 'hypothetical',
  });
  assert.equal(res.valid, true);
  assert.deepEqual(
    res.components.map((c) => [c.key, c.earned, c.max]),
    [
      ['utme', 48.0, 60],
      ['olevel', 32.0, 40],
      ['screening', 0, 0],
    ]
  );
  assert.equal(res.totalPercent, 80.0);
});

test('Admissions calculator handles min (0), max (400), and rejects invalid UTME or screening scores', () => {
  const minRes = calculateAdmissionsEstimate({
    presetId: 'unilag-med',
    utmeScoreRaw: 0,
    oLevelProfileId: '5c6',
    screeningPercentRaw: 0,
    screeningMode: 'hypothetical',
  });
  assert.equal(minRes.valid, true);
  assert.equal(minRes.totalPercent, 10.0); // 0 + 10.0 + 0
  assert.equal(minRes.allEligible, false); // UTME 0 < 200 eligibility baseline

  const maxRes = calculateAdmissionsEstimate({
    presetId: 'unilag-med',
    utmeScoreRaw: 400,
    oLevelProfileId: '5a1',
    screeningPercentRaw: 100,
    screeningMode: 'actual',
  });
  assert.equal(maxRes.valid, true);
  assert.equal(maxRes.totalPercent, 100.0);
  assert.equal(maxRes.allEligible, true);

  const tooHigh = calculateAdmissionsEstimate({
    presetId: 'unilag-med',
    utmeScoreRaw: 401,
    oLevelProfileId: '5a1',
    screeningPercentRaw: 80,
    screeningMode: 'actual',
  });
  assert.equal(tooHigh.valid, false);
  assert.ok(tooHigh.validationErrors.utme);

  const negative = calculateAdmissionsEstimate({
    presetId: 'unilag-med',
    utmeScoreRaw: -5,
    oLevelProfileId: '5a1',
    screeningPercentRaw: 120,
    screeningMode: 'actual',
  });
  assert.equal(negative.valid, false);
  assert.ok(negative.validationErrors.utme);
  assert.ok(negative.validationErrors.screening);
});

test('Unverified/illustrative rules always suppress definitive Above Merit verdicts', () => {
  for (const rule of ADMISSIONS_RULES) {
    assert.equal(rule.utmeWeight + rule.oLevelWeight + rule.screeningWeight, 100);
    const res = calculateAdmissionsEstimate({
      presetId: rule.id,
      utmeScoreRaw: 400,
      oLevelProfileId: '5a1',
      screeningPercentRaw: 100,
      screeningMode: 'actual',
    });
    assert.equal(res.verdictStatus, 'suppressed_illustrative');
    assert.ok(!/above merit/i.test(res.verdictHeadline));
  }

  // Verified official rule CAN produce verified verdict when backed by official benchmark
  const verifiedRules: AdmissionsRuleDefinition[] = [
    {
      id: 'verified-test',
      university: 'Test Uni',
      course: 'Physics',
      admissionCycle: '2026/2027 Verified',
      utmeWeight: 50,
      oLevelWeight: 20,
      screeningWeight: 30,
      minUtmeEligibility: 200,
      requiresSingleSitting: true,
      verificationStatus: 'verified_official',
      officialBenchmarkPercent: 75,
      officialSourceLabel: 'Verified Senate Portal Notice',
      sourceNote: 'Verified Senate Portal Notice',
    },
  ];
  const verifiedPass = calculateAdmissionsEstimate(
    {
      presetId: 'verified-test',
      utmeScoreRaw: 320,
      oLevelProfileId: '5a1',
      screeningPercentRaw: 80,
      screeningMode: 'actual',
    },
    verifiedRules
  );
  assert.equal(verifiedPass.verdictStatus, 'above_verified_cutoff');
});

// ============================================================
// PHASE 3A: VERNIER CALIPER PRECISION & ZERO-ERROR TESTS
// ============================================================

test('Vernier Caliper at observed 2.47 cm computes exact readings for +0.03, -0.02, and 0.00 cm', () => {
  const pos = calculateVernierReading(24.7, 0.3);
  assert.equal(pos.observedCm, 2.47);
  assert.equal(pos.msrCm, 2.4);
  assert.equal(pos.vernierDivision, 7);
  assert.equal(pos.vsrCm, 0.07);
  assert.equal(pos.trueReadingCm, 2.44);
  assert.equal(pos.adjustmentKind, 'subtract');
  assert.equal(pos.adjustmentValueLabel, '−0.03 cm');

  const neg = calculateVernierReading(24.7, -0.2);
  assert.equal(neg.observedCm, 2.47);
  assert.equal(neg.trueReadingCm, 2.49);
  assert.equal(neg.adjustmentKind, 'add');
  assert.equal(neg.adjustmentValueLabel, '+0.02 cm');

  const zero = calculateVernierReading(24.7, 0);
  assert.equal(zero.observedCm, 2.47);
  assert.equal(zero.trueReadingCm, 2.47);
  assert.equal(zero.adjustmentKind, 'none');
  assert.equal(zero.adjustmentValueLabel, 'No correction');
  assert.ok(!zero.adjustmentValueLabel.includes('-') && !zero.adjustmentValueLabel.includes('−'));
});

test('Vernier Quick Check dynamically adapts to the selected zero error', () => {
  assert.equal(getVernierQuickCheck(0.3).correctId, 'subtract');
  assert.equal(getVernierQuickCheck(-0.2).correctId, 'add');
  assert.equal(getVernierQuickCheck(0).correctId, 'none');
});

// ============================================================
// PHASE 3B: PER-SUBJECT QUIZ PRESERVATION & NO DOUBLE-SCORING
// ============================================================

test('Switching from Mixed (All) to Computer Studies and back preserves 1/2 score and question index', () => {
  const mixedQuestions = [
    { id: 'q-phys-1', correctOption: 'B' },
    { id: 'q-eng-2', correctOption: 'B' },
    { id: 'q-math-3', correctOption: 'A' },
  ];
  const csQuestions = [
    { id: 'q-cs-1', correctOption: 'D' },
    { id: 'q-cs-2', correctOption: 'C' },
  ];

  let store: QuizProgressStore = {};
  // Answer Physics C (wrong) and English B (right) in All -> 1/2
  store = recordSubjectAnswer(store, 'All', 'q-phys-1', 'C');
  store = setSubjectActiveIndex(store, 'All', 1, mixedQuestions.length);
  store = recordSubjectAnswer(store, 'All', 'q-eng-2', 'B');

  assert.deepEqual(computeQuizScore(mixedQuestions, getSubjectState(store, 'All').answersById), {
    answered: 2,
    correct: 1,
    total: 3,
  });

  // Switch to Computer Studies and answer one question
  store = recordSubjectAnswer(store, 'Computer Studies', 'q-cs-1', 'D');
  assert.deepEqual(
    computeQuizScore(csQuestions, getSubjectState(store, 'Computer Studies').answersById),
    { answered: 1, correct: 1, total: 2 }
  );

  // Switch back to All -> still 1/2 at activeIdx 1!
  const restoredAll = getSubjectState(store, 'All');
  assert.equal(restoredAll.activeIdx, 1);
  assert.deepEqual(computeQuizScore(mixedQuestions, restoredAll.answersById), {
    answered: 2,
    correct: 1,
    total: 3,
  });

  // Returning to already-answered q-eng-2 and clicking again cannot double-score or overwrite
  const afterRepeat = recordSubjectAnswer(store, 'All', 'q-eng-2', 'A');
  assert.equal(afterRepeat, store);
  assert.deepEqual(computeQuizScore(mixedQuestions, getSubjectState(afterRepeat, 'All').answersById), {
    answered: 2,
    correct: 1,
    total: 3,
  });

  // Explicit reset clears only the chosen subject set
  const afterReset = resetSubjectState(store, 'All');
  assert.deepEqual(computeQuizScore(mixedQuestions, getSubjectState(afterReset, 'All').answersById), {
    answered: 0,
    correct: 0,
    total: 3,
  });
  assert.deepEqual(
    computeQuizScore(csQuestions, getSubjectState(afterReset, 'Computer Studies').answersById),
    { answered: 1, correct: 1, total: 2 }
  );
});

test('Concise one-sentence feedback and Hero Physics motion pair behave accurately', () => {
  const wrongFeedback = buildOneSentenceFeedback(
    {
      correctOption: 'B',
      optionExplanations: {
        C: 'You used final speed for the whole 5 seconds instead of average speed. Try halving the final speed first.',
      },
    },
    'C'
  );
  assert.equal(wrongFeedback.isCorrect, false);
  assert.equal(wrongFeedback.headline, 'You chose C. B is correct.');
  assert.equal(
    wrongFeedback.summary,
    'You used final speed for the whole 5 seconds instead of average speed.'
  );

  assert.equal(HERO_PHYSICS_PRIMARY.options[HERO_PHYSICS_PRIMARY.correctOption], '50 m');
  assert.equal(HERO_PHYSICS_FOLLOWUP.options[HERO_PHYSICS_FOLLOWUP.correctOption], '36 m');

  const recoveredAttempt = buildSavedHeroAttempt('C', 'B', '2026-12-30T10:00:00.000Z');
  assert.equal(recoveredAttempt.primaryCorrect, false);
  assert.equal(recoveredAttempt.followUpCorrect, true);
  assert.equal(recoveredAttempt.needsAverageSpeedReview, false);

  const needsReviewAttempt = buildSavedHeroAttempt('C', 'C', '2026-12-30T10:00:00.000Z');
  assert.equal(needsReviewAttempt.needsAverageSpeedReview, true);
});

test('Mixed Practice follow-up check produces valid interactive mastery check per subject', () => {
  const physFollow = buildPracticeFollowUpCheck({
    id: 'p1',
    subject: 'Physics',
    stem: 'A car accelerates uniformly from rest to 20 m/s in 5 s.',
    correctOption: 'B',
  });
  assert.equal(physFollow.correctId, 'a');
  assert.ok(physFollow.prompt.includes('12 m/s'));

  const bioFollow = buildPracticeFollowUpCheck({
    id: 'b1',
    subject: 'Biology',
    stem: 'Which organelle carries out oxidative phosphorylation?',
    examCue: 'Link ATP synthesis to the inner mitochondrial membrane.',
    correctOption: 'C',
  });
  assert.equal(bioFollow.options.length, 2);
  assert.ok(bioFollow.options[0].label.includes('mitochondrial'));
});

test('All 12 Post-UTME university profiles have single-source maxima summing to 100 and accurate components', () => {
  for (const profile of UNIVERSITY_SCREENING_PROFILES) {
    const weights = getFormulaWeights(profile.formulaId);
    assert.equal(
      weights.utmeMax + weights.oLevelMax + weights.postUtmeMax,
      100,
      `${profile.shortName} formula weights must sum to 100`
    );

    const res = calculateUniversityAggregate({
      formulaId: profile.formulaId,
      utmeScore: 360,
      postUtmeScore: 70,
      oLevelGrades: ['B3', 'B3', 'B3', 'C4', 'C4'],
      meritCutoff: profile.popularCourses[0].meritCutoff,
      catchmentCutoff: profile.popularCourses[0].catchmentCutoff,
    });

    assert.equal(res.utmeMax, weights.utmeMax);
    assert.equal(res.oLevelMax, weights.oLevelMax);
    assert.equal(res.postUtmeMax, weights.postUtmeMax);
    assert.ok(res.utmeComponent <= res.utmeMax);
    assert.ok(res.oLevelComponent <= res.oLevelMax);
    assert.ok(res.postUtmeComponent <= res.postUtmeMax);
    const summed = Math.round((res.utmeComponent + res.oLevelComponent + res.postUtmeComponent) * 10) / 10;
    assert.ok(Math.abs(summed - res.totalAggregate) <= 0.11);
  }
});
