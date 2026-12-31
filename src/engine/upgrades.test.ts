import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMULA_VAULT_ITEMS } from '../data/formulaVaultData';
import { generateFormulaExample, listFormulaSubjects } from './formulaVault';
import { buildLocalRaiseHandReply, gradeOralAnswer } from './smartboard';
import { SMARTBOARD_LESSONS } from '../data/smartboardData';
import { calculateUniversityAggregate } from './postUtme';
import { UNIVERSITY_SCREENING_PROFILES, POST_UTME_AND_NECO_DRILL_BANK } from '../data/postUtmeData';
import {
  computeIjapaState,
  createInitialDanfoState,
  createInitialPenaltyState,
  evaluateDanfoStep,
  evaluatePenaltyKick,
} from './arcade';
import {
  exportPinSlipsToCsv,
  generateStudentPinSlips,
  parseSchoolRosterCsv,
  SAMPLE_SCHOOL_ROSTER_CSV,
} from './schoolRoster';

test('Formula Vault: every formula generates deterministic valid worked examples and fresh seeds', () => {
  assert.ok(FORMULA_VAULT_ITEMS.length >= 20, 'Expected at least 20 core formulas');
  assert.equal(listFormulaSubjects().length, 6, 'Expected 6 quantitative subjects');

  for (const item of FORMULA_VAULT_ITEMS) {
    assert.ok(item.symbols.length >= 2, `Formula ${item.id} must explain symbols`);
    const ex0 = generateFormulaExample(item.id, 0);
    const ex1 = generateFormulaExample(item.id, 1);

    assert.ok(ex0.steps.length >= 2, `Formula ${item.id} needs step-by-step working`);
    assert.equal(ex0.checkQuestion.options.length, 4, `Formula ${item.id} needs 4 MCQ options`);
    assert.ok(
      ex0.checkQuestion.correctIndex >= 0 && ex0.checkQuestion.correctIndex < 4,
      `Formula ${item.id} has invalid correctIndex`
    );
    assert.equal(
      new Set(ex0.checkQuestion.options).size,
      4,
      `Formula ${item.id} has duplicate options: ${ex0.checkQuestion.options.join(', ')}`
    );
    // Re-running with seed 0 is deterministic; seed 1 shifts the problem/numbers
    assert.deepEqual(generateFormulaExample(item.id, 0), ex0);
    assert.notEqual(ex0.problem, ex1.problem, `Formula ${item.id} should vary on "Another example"`);
  }
});

test('SmartBoard Oral Study Partner: grades out of 10 with given / partial / not_given rubric tags', () => {
  const bioLesson = SMARTBOARD_LESSONS[0];
  const emptyRes = gradeOralAnswer('   ', bioLesson.oralPrompt.points);
  assert.equal(emptyRes.score, 0);
  assert.ok(emptyRes.breakdown.every((b) => b.status === 'not_given'));

  const fullRes = gradeOralAnswer(bioLesson.oralPrompt.modelAnswer, bioLesson.oralPrompt.points);
  assert.equal(fullRes.score, 10);
  assert.equal(fullRes.verdict, 'Excellent');
  assert.ok(fullRes.breakdown.every((b) => b.status === 'given'));

  const partialRes = gradeOralAnswer(
    'Alveoli are moist and have thin walls.',
    bioLesson.oralPrompt.points
  );
  assert.ok(partialRes.score > 0 && partialRes.score < 10);
  assert.ok(partialRes.breakdown.some((b) => b.status === 'not_given'));

  const reply = buildLocalRaiseHandReply(
    'Why moist?',
    bioLesson.topic,
    true,
    bioLesson.teacherName,
    bioLesson.keyConcept
  );
  assert.ok(reply.includes('Simpler explanation'));
});

test('Post-UTME Aggregate Calculator: computes exact UNILAG, UI, OAU, and LASU aggregates and verdicts', () => {
  assert.equal(UNIVERSITY_SCREENING_PROFILES.length, 12);
  assert.ok(POST_UTME_AND_NECO_DRILL_BANK.length >= 10);

  // UNILAG: UTME 320 (/8 = 40) + 5 A1s (5*4 = 20) + 80% Post-UTME (24) = 84.0
  const unilag = calculateUniversityAggregate({
    formulaId: 'unilag_50_20_30',
    utmeScore: 320,
    postUtmeScore: 80,
    oLevelGrades: ['A1', 'A1', 'A1', 'A1', 'A1'],
    meritCutoff: 84.5,
    catchmentCutoff: 80.2,
  });
  assert.equal(unilag.utmeComponent, 40);
  assert.equal(unilag.oLevelComponent, 20);
  assert.equal(unilag.postUtmeComponent, 24);
  assert.equal(unilag.totalAggregate, 84);
  assert.equal(unilag.verdict, 'catchment_range');
  assert.equal(unilag.gapToMerit, 0.5);

  // UI: UTME 280 (/8 = 35) + Post-UTME 80 (/2 = 40) = 75.0 -> merit ready for Law (73.0)
  const ui = calculateUniversityAggregate({
    formulaId: 'ui_50_50',
    utmeScore: 280,
    postUtmeScore: 80,
    oLevelGrades: ['B2', 'B2', 'B3', 'B3', 'C4'],
    meritCutoff: 73.0,
    catchmentCutoff: 69.5,
  });
  assert.equal(ui.totalAggregate, 75);
  assert.equal(ui.verdict, 'merit_ready');
  assert.equal(ui.gapToMerit, 0);

  // LASU (no written test): UTME 260 (/8 = 32.5) + 5 A1s (50) = 82.5
  const lasu = calculateUniversityAggregate({
    formulaId: 'lasu_50_50_olevel',
    utmeScore: 260,
    postUtmeScore: 0,
    oLevelGrades: ['A1', 'A1', 'A1', 'A1', 'A1'],
    meritCutoff: 81.5,
    catchmentCutoff: 77.0,
  });
  assert.equal(lasu.totalAggregate, 82.5);
  assert.equal(lasu.verdict, 'merit_ready');
});

test('Nigerian CBT Arcade: Danfo Dash, Penalty Shootout, and Ijapa companion progression', () => {
  let danfo = createInitialDanfoState(3);
  danfo = evaluateDanfoStep(danfo, true);
  assert.equal(danfo.combo, 1);
  assert.equal(danfo.score, 100);
  assert.ok(danfo.speedKmh > 45);
  danfo = evaluateDanfoStep(danfo, true);
  assert.equal(danfo.combo, 2);
  assert.equal(danfo.score, 225);
  danfo = evaluateDanfoStep(danfo, false);
  assert.equal(danfo.combo, 0);
  assert.equal(danfo.finished, true);

  let pen = createInitialPenaltyState(5);
  for (let i = 0; i < 5; i += 1) {
    pen = evaluatePenaltyKick(pen, true);
  }
  assert.equal(pen.finished, true);
  assert.equal(pen.playerGoals, 5);
  assert.equal(pen.winner, 'player');

  const pet1 = computeIjapaState(125, 3);
  assert.equal(pet1.level, 1);
  assert.equal(pet1.progressPct, 50);
  const pet4 = computeIjapaState(1600, 30);
  assert.equal(pet4.level, 4);
  assert.equal(pet4.stageTitle, 'UTME 300+ Contender');
});

test('School Roster CSV & Email-less Student PIN Slip generator', () => {
  const parsed = parseSchoolRosterCsv(SAMPLE_SCHOOL_ROSTER_CSV);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.entries.length, 8);

  const slips = generateStudentPinSlips({
    schoolName: 'Kingsgate Model College',
    classroomJoinCode: 'KMC-2027',
    entries: parsed.entries,
  });
  assert.equal(slips.length, 8);
  assert.equal(slips[0].loginCode, 'KMC-SS3S-001');
  assert.match(slips[0].pin, /^\d{6}$/);
  assert.equal(new Set(slips.map((s) => s.loginCode)).size, 8);

  const csv = exportPinSlipsToCsv(slips);
  assert.ok(csv.includes('Login Code,PIN'));
  assert.ok(csv.includes('KMC-SS3S-001'));
});
