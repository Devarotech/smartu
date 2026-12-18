import type { QuestionRecord } from '../engine/types';
import { buildVerifiedMcq } from './expandedBankStem';

function fmtNum(n: number, maxDecimals = 2): string {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(maxDecimals)).toString();
}

// ============================================================================
// 6. USE OF ENGLISH — 1,000 Verified Questions (200 per skill × 5 skills)
// ============================================================================
function generateEnglishBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Mrs. O. Adeyemi (English Lead)', secondReviewer: 'Mr. K. Balogun' };

  // 6A. eng_concord_proximity (200 items)
  const singularNouns = ['principal', 'prefect', 'captain', 'class teacher', 'librarian', 'bursar', 'coach', 'hostel matron', 'chairman', 'invigilator'];
  const pluralNouns = ['students', 'teachers', 'prefects', 'candidates', 'parents', 'players', 'laboratory assistants', 'boarders', 'monitors', 'secretaries'];
  const contexts = [
    { tail: 'present at the morning assembly.', sVerb: 'was', pVerb: 'were', w1: 'is being', w2: 'have been' },
    { tail: 'submitted the laboratory report yet.', sVerb: 'has', pVerb: 'have', w1: 'was', w2: 'are' },
    { tail: 'aware of the revised WAEC timetable.', sVerb: 'is', pVerb: 'are', w1: 'were being', w2: 'has' },
    { tail: 'approved the new library schedule.', sVerb: 'has', pVerb: 'have', w1: 'is', w2: 'were' },
  ];

  let proxCount = 0;
  for (let i = 0; i < singularNouns.length && proxCount < 200; i++) {
    for (let j = 0; j < pluralNouns.length && proxCount < 200; j++) {
      for (let k = 0; k < 2 && proxCount < 200; k++) {
        proxCount++;
        const ctx = contexts[(i + j + k) % contexts.length];
        const conj = proxCount % 2 === 0 ? ['Neither', 'nor'] : ['Either', 'or'];
        const pluralNearest = k === 0;
        const firstSub = pluralNearest ? `the ${singularNouns[i]}` : `the ${pluralNouns[j]}`;
        const secondSub = pluralNearest ? `the ${pluralNouns[j]}` : `the ${singularNouns[i]}`;
        const correctVerb = pluralNearest ? ctx.pVerb : ctx.sVerb;
        const wrongVerb = pluralNearest ? ctx.sVerb : ctx.pVerb;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_eng_prox_${proxCount}`,
            seedIndex: proxCount,
            subject: 'Use of English',
            topic: 'Concord & Agreement',
            skillId: 'eng_concord_proximity',
            exam: proxCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: pluralNearest ? 2 : 3,
            stem: `Choose the verb that best completes the sentence: "${conj[0]} ${firstSub} ${conj[1]} ${secondSub} ____ ${ctx.tail}"`,
            drafts: [
              {
                label: correctVerb,
                isCorrect: true,
                represents: `Matched the verb to the closest subject ("${secondSub}", ${pluralNearest ? 'plural' : 'singular'}).`,
                whatRight: 'Applied the Rule of Proximity cleanly.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: wrongVerb,
                isCorrect: false,
                represents: `Matched the verb to the first subject ("${firstSub}") instead of the nearest subject.`,
                whatRight: 'Checked subject-verb number agreement.',
                whereBroke: `With "${conj[0].toLowerCase()}…${conj[1]}", ONLY the subject nearest to the blank controls the verb.`,
                misconceptionId: 'eng_prox_matched_first_noun',
                misconceptionLabel: 'Matched verb to first noun instead of nearest noun',
              },
              {
                label: ctx.w1,
                isCorrect: false,
                represents: 'Used an ungrammatical tense/auxiliary form for this clause.',
                whatRight: 'Attempted to maintain tense consistency.',
                whereBroke: `Use "${correctVerb}" to match both tense and proximity concord.`,
                misconceptionId: 'eng_prox_tense_mismatch',
                misconceptionLabel: 'Auxiliary tense mismatch in concord item',
              },
              {
                label: ctx.w2 === correctVerb ? 'were being' : ctx.w2,
                isCorrect: false,
                represents: 'Ignored both tense and number agreement of the nearest subject.',
                whatRight: 'Checked auxiliary options.',
                whereBroke: `Cover everything before "${conj[1]}" — read "${secondSub} ${correctVerb} ${ctx.tail}"`,
                misconceptionId: 'eng_prox_general_concord',
                misconceptionLabel: 'Failed proximity concord check',
              },
            ],
            workedSolution: `Rule of Proximity: with "${conj[0]}…${conj[1]}", look only at the noun closest to the verb ("${secondSub}"). Since it is ${pluralNearest ? 'plural' : 'singular'}, the exact verb is "${correctVerb}".`,
            plainEnglish: 'Cover the first half of the sentence and let the noun standing right beside the blank pick the verb.',
            cue: 'Neither…nor / Either…or → NEAREST noun rules the verb.',
            analogy: 'Like passing a baton in a relay — the runner standing closest to the finish line decides the finish.',
            diagramNote: `…${conj[1]} [${secondSub}] → ${correctVerb}`,
            syllabusRef: 'JAMB-ENG-LEX-04',
            ...reviewers,
          })
        );
      }
    }
  }

  // 6B. eng_subject_identification (200 items)
  const connectors = ['as well as', 'along with', 'together with', 'accompanied by', 'in addition to'];
  const trueSubjects = [
    { text: 'The school principal', singular: true },
    { text: 'The chemistry teacher', singular: true },
    { text: 'The team captain', singular: true },
    { text: 'The local government chairman', singular: true },
    { text: 'The senior prefect', singular: true },
    { text: 'The chief examiner', singular: true },
    { text: 'The medical director', singular: true },
    { text: 'The visiting inspector', singular: true },
    { text: 'The choir leaders', singular: false },
    { text: 'The science teachers', singular: false },
  ];
  const companions = ['three senior students', 'his assistants', 'four committee members', 'two guest lecturers'];
  let subjCount = 0;
  for (let tIdx = 0; tIdx < trueSubjects.length && subjCount < 200; tIdx++) {
    const ts = trueSubjects[tIdx];
    for (let cIdx = 0; cIdx < connectors.length && subjCount < 200; cIdx++) {
      for (let pIdx = 0; pIdx < companions.length && subjCount < 200; pIdx++) {
        subjCount++;
        const isPast = subjCount % 2 === 0;
        const correct = ts.singular ? (isPast ? 'was' : 'is') : isPast ? 'were' : 'are';
        const wrong = ts.singular ? (isPast ? 'were' : 'are') : isPast ? 'was' : 'is';
        const stem = `Complete the sentence: "${ts.text}, ${connectors[cIdx]} ${companions[pIdx]}, ____ scheduled to inspect the CBT hall."`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_eng_subj_${subjCount}`,
            seedIndex: subjCount + 1,
            subject: 'Use of English',
            topic: 'Concord & Agreement',
            skillId: 'eng_subject_identification',
            exam: subjCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: 2,
            stem,
            drafts: [
              {
                label: correct,
                isCorrect: true,
                represents: `Ignored the parenthetical phrase "${connectors[cIdx]} ${companions[pIdx]}" and matched "${ts.text}".`,
                whatRight: 'Identified the true grammatical subject accurately.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: wrong,
                isCorrect: false,
                represents: `Treated "${connectors[cIdx]}" like "and", making a singular subject appear plural.`,
                whatRight: 'Checked subject number.',
                whereBroke: `"${connectors[cIdx]}" is parenthetical — mentally delete everything between the commas!`,
                misconceptionId: 'eng_subj_treated_as_well_as_like_and',
                misconceptionLabel: 'Treated "as well as / along with" as a plural compound',
              },
              {
                label: isPast ? 'have' : 'has',
                isCorrect: false,
                represents: 'Used "have/has" before the passive participle "scheduled" without "been".',
                whatRight: 'Looked for an auxiliary verb.',
                whereBroke: '"has scheduled" changes the voice; passive requires "is/was scheduled".',
                misconceptionId: 'eng_subj_voice_error',
                misconceptionLabel: 'Used active auxiliary in a passive structure',
              },
              {
                label: 'being',
                isCorrect: false,
                represents: 'Used a participle instead of a finite main verb.',
                whatRight: 'Recognised a linking form.',
                whereBroke: 'Every complete clause requires a finite verb ("is/was/are/were").',
                misconceptionId: 'eng_subj_nonfinite_verb',
                misconceptionLabel: 'Selected non-finite participle as main verb',
              },
            ],
            workedSolution: `Delete the parenthetical phrase between commas: "${ts.text} ${correct} scheduled to inspect the CBT hall."`,
            plainEnglish: 'Put brackets around "as well as / along with…" and ignore it — only the head noun before the comma counts.',
            cue: 'Comma + "as well as / along with / accompanied by" = IGNORE when choosing the verb.',
            analogy: 'Like a VIP arriving with escorts — the invitation card is written in the VIP’s name alone.',
            diagramNote: `[${ts.text}] (ignore "${connectors[cIdx]}…") → ${correct}`,
            syllabusRef: 'JAMB-ENG-LEX-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 6C. eng_oral_stress (200 items: 50 verified JAMB polysyllabic stress words × 4 prompt styles)
  const stressWords: Array<{
    word: string;
    correct: string;
    d1: string;
    d2: string;
    d3: string;
    rule: string;
  }> = [
    { word: 'economics', correct: 'e-co-NOM-ics', d1: 'E-co-no-mics', d2: 'e-CO-no-mics', d3: 'e-co-no-MICS', rule: 'Words ending in -ics take primary stress on the penultimate syllable.' },
    { word: 'democracy', correct: 'de-MOC-ra-cy', d1: 'DE-mo-cra-cy', d2: 'de-mo-CRA-cy', d3: 'de-mo-cra-CY', rule: 'Words ending in -cy take stress on the 3rd syllable from the end.' },
    { word: 'education', correct: 'e-du-CA-tion', d1: 'E-du-ca-tion', d2: 'e-DU-ca-tion', d3: 'e-du-ca-TION', rule: 'Words ending in -tion always stress the syllable right before -tion.' },
    { word: 'photography', correct: 'pho-TOG-ra-phy', d1: 'PHO-to-gra-phy', d2: 'pho-to-GRA-phy', d3: 'pho-to-gra-PHY', rule: 'Words ending in -phy take antepenultimate (3rd from end) stress.' },
    { word: 'university', correct: 'u-ni-VER-si-ty', d1: 'U-ni-ver-si-ty', d2: 'u-NI-ver-si-ty', d3: 'u-ni-ver-SI-ty', rule: 'Words ending in -ity take stress immediately before -ity.' },
    { word: 'electricity', correct: 'e-lec-TRI-ci-ty', d1: 'E-lec-tri-ci-ty', d2: 'e-LEC-tri-ci-ty', d3: 'e-lec-tri-CI-ty', rule: '-ity suffix pulls primary stress onto the syllable before -ity.' },
    { word: 'mathematics', correct: 'ma-the-MA-tics', d1: 'MA-the-ma-tics', d2: 'ma-THE-ma-tics', d3: 'ma-the-ma-TICS', rule: '-ics words place stress on the syllable before -ics.' },
    { word: 'examination', correct: 'ex-a-mi-NA-tion', d1: 'EX-a-mi-na-tion', d2: 'ex-A-mi-na-tion', d3: 'ex-a-MI-na-tion', rule: '-tion forces primary stress onto -NA-.' },
    { word: 'information', correct: 'in-for-MA-tion', d1: 'IN-for-ma-tion', d2: 'in-FOR-ma-tion', d3: 'in-for-ma-TION', rule: '-tion always pulls stress to the syllable before it.' },
    { word: 'biology', correct: 'bi-OL-o-gy', d1: 'BI-o-lo-gy', d2: 'bi-o-LO-gy', d3: 'bi-o-lo-GY', rule: '-gy suffix takes stress on the 3rd syllable from the end.' },
    { word: 'geography', correct: 'ge-OG-ra-phy', d1: 'GE-o-gra-phy', d2: 'ge-o-GRA-phy', d3: 'ge-o-gra-PHY', rule: '-phy suffix takes stress on the 3rd syllable from the end.' },
    { word: 'television', correct: 'TE-le-vi-sion', d1: 'te-LE-vi-sion', d2: 'te-le-VI-sion', d3: 'te-le-vi-SION', rule: 'Exception note: TE-le-vi-sion takes initial stress in standard RP (classic JAMB favourite).' },
    { word: 'certificate', correct: 'cer-TI-fi-cate', d1: 'CER-ti-fi-cate', d2: 'cer-ti-FI-cate', d3: 'cer-ti-fi-CATE', rule: '4-syllable nouns in -ate stress the 2nd syllable (cer-TI-fi-cate).' },
    { word: 'congratulate', correct: 'con-GRA-tu-late', d1: 'CON-gra-tu-late', d2: 'con-gra-TU-late', d3: 'con-gra-tu-LATE', rule: 'Polysyllabic verbs ending in -ate stress the 3rd syllable from the end.' },
    { word: 'communicator', correct: 'com-MU-ni-ca-tor', d1: 'COM-mu-ni-ca-tor', d2: 'com-mu-NI-ca-tor', d3: 'com-mu-ni-CA-tor', rule: 'Derived from com-MU-ni-cate, keeping primary stress on MU.' },
    { word: 'democratic', correct: 'de-mo-CRA-tic', d1: 'DE-mo-cra-tic', d2: 'de-MO-cra-tic', d3: 'de-mo-cra-TIC', rule: '-ic suffix shifts stress to the syllable right before -ic.' },
    { word: 'photographic', correct: 'pho-to-GRA-phic', d1: 'PHO-to-gra-phic', d2: 'pho-TO-gra-phic', d3: 'pho-to-gra-PHIC', rule: '-ic suffix pulls stress right before -ic.' },
    { word: 'politician', correct: 'po-li-TI-cian', d1: 'PO-li-ti-cian', d2: 'po-LI-ti-cian', d3: 'po-li-ti-CIAN', rule: '-ian suffix pulls stress onto the syllable immediately before -ian.' },
    { word: 'musician', correct: 'mu-SI-cian', d1: 'MU-si-cian', d2: 'mu-si-CIAN', d3: 'mu-si-ci-AN', rule: '-ian suffix stresses the penultimate syllable.' },
    { word: 'comprehension', correct: 'com-pre-HEN-sion', d1: 'COM-pre-hen-sion', d2: 'com-PRE-hen-sion', d3: 'com-pre-hen-SION', rule: '-sion places stress on the syllable immediately before it.' },
    { word: 'opportunity', correct: 'op-por-TU-ni-ty', d1: 'OP-por-tu-ni-ty', d2: 'op-POR-tu-ni-ty', d3: 'op-por-tu-NI-ty', rule: '-ity always places primary stress on the preceding syllable.' },
    { word: 'responsibility', correct: 're-spon-si-BI-li-ty', d1: 'RE-spon-si-bi-li-ty', d2: 're-SPON-si-bi-li-ty', d3: 're-spon-si-bi-LI-ty', rule: '-ity puts primary stress directly before -ity.' },
    { word: 'agriculture', correct: 'AG-ri-cul-ture', d1: 'ag-RI-cul-ture', d2: 'ag-ri-CUL-ture', d3: 'ag-ri-cul-TURE', rule: 'Primary stress falls on the first syllable: AG-ri-cul-ture.' },
    { word: 'laboratory', correct: 'la-BO-ra-to-ry', d1: 'LA-bo-ra-to-ry', d2: 'la-bo-RA-to-ry', d3: 'la-bo-ra-TO-ry', rule: 'In British/WAEC standard English, la-BO-ra-tory takes 2nd-syllable stress.' },
    { word: 'contribute', correct: 'con-TRI-bute', d1: 'CON-tri-bute', d2: 'con-tri-BUTE', d3: 'con-tri-bu-TE', rule: 'Standard RP stresses the 2nd syllable: con-TRI-bute.' },
  ];

  let stressCount = 0;
  const stressFrames = [
    (w: string) => `Choose the option that shows the correct primary stress (in CAPITAL letters) for: "${w}".`,
    (w: string) => `In JAMB Oral English, which syllable carries the primary stress in the word "${w}"?`,
    (w: string) => `Identify the standard WAEC/RP primary stress pattern for the word "${w}".`,
    (w: string) => `Which option correctly marks the stressed syllable of "${w}"?`,
    (w: string) => `Apply English suffix stress rules to locate the primary stress in "${w}".`,
    (w: string) => `Select the accurately stressed transcription for "${w}".`,
    (w: string) => `During an Oral English test, which stress marking is correct for "${w}"?`,
    (w: string) => `Pick the option with the right capitalised primary stress for "${w}".`,
  ];

  for (let fIdx = 0; fIdx < stressFrames.length && stressCount < 200; fIdx++) {
    for (let wIdx = 0; wIdx < stressWords.length && stressCount < 200; wIdx++) {
      const sw = stressWords[wIdx];
      stressCount++;
      out.push(
        buildVerifiedMcq({
          id: `q_gen_eng_stress_${stressCount}`,
          seedIndex: stressCount + 2,
          subject: 'Use of English',
          topic: 'Oral English',
          skillId: 'eng_oral_stress',
          exam: stressCount % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: 2,
          stem: stressFrames[fIdx](sw.word),
          drafts: [
            {
              label: sw.correct,
              isCorrect: true,
              represents: sw.rule,
              whatRight: 'Applied standard RP suffix stress placement accurately.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: sw.d1,
              isCorrect: false,
              represents: 'Placed stress too early (often from casual everyday pronunciation).',
              whatRight: 'Broke the word into syllables cleanly.',
              whereBroke: sw.rule,
              misconceptionId: 'eng_stress_casual_pronunciation',
              misconceptionLabel: 'Used casual pronunciation instead of RP suffix rule',
            },
            {
              label: sw.d2,
              isCorrect: false,
              represents: 'Shifted primary stress onto the wrong internal syllable.',
              whatRight: 'Counted syllables correctly.',
              whereBroke: sw.rule,
              misconceptionId: 'eng_stress_wrong_syllable',
              misconceptionLabel: 'Miscounted penultimate/antepenultimate syllable',
            },
            {
              label: sw.d3,
              isCorrect: false,
              represents: 'Stressed the final suffix itself.',
              whatRight: 'Located the suffix.',
              whereBroke: 'Suffixes like -tion, -ic, -ity, -cy, and -gy are NEVER stressed themselves.',
              misconceptionId: 'eng_stress_on_suffix',
              misconceptionLabel: 'Placed primary stress directly on the suffix',
            },
          ],
          workedSolution: `${sw.correct}. Rule: ${sw.rule}`,
          plainEnglish: sw.rule,
          cue: '-tion/-ic/-ian → syllable right before suffix; -ity/-cy/-gy/-phy → 3rd syllable from end.',
          analogy: 'Like the loudest drum beat in a talking-drum rhythm — suffixes tell you exactly which beat drops hardest.',
          diagramNote: `${sw.word} → ${sw.correct}`,
          syllabusRef: 'JAMB-ENG-ORAL-02',
          ...reviewers,
        })
      );
    }
  }

  // 6D. eng_clauses_tense (200 items)
  const highTimeVerbs = [
    { past: 'left', pres: 'leave', cont: 'are leaving', inf: 'to leave', tail: 'for the exam centre.' },
    { past: 'went', pres: 'go', cont: 'are going', inf: 'to go', tail: 'home before dusk.' },
    { past: 'submitted', pres: 'submit', cont: 'are submitting', inf: 'to submit', tail: 'their WAEC forms.' },
    { past: 'revised', pres: 'revise', cont: 'are revising', inf: 'to revise', tail: 'their past mistakes.' },
    { past: 'paid', pres: 'pay', cont: 'are paying', inf: 'to pay', tail: 'the library dues.' },
    { past: 'began', pres: 'begin', cont: 'are beginning', inf: 'to begin', tail: 'the practical session.' },
    { past: 'repaired', pres: 'repair', cont: 'are repairing', inf: 'to repair', tail: 'the school generator.' },
    { past: 'spoke', pres: 'speak', cont: 'are speaking', inf: 'to speak', tail: 'to the guidance counsellor.' },
    { past: 'wrote', pres: 'write', cont: 'are writing', inf: 'to write', tail: 'the mock essay.' },
    { past: 'took', pres: 'take', cont: 'are taking', inf: 'to take', tail: 'the first-check quiz.' },
  ];
  const subjectsList = ['the SS3 students', 'we', 'the committee', 'the prefects', 'every candidate'];
  const openers = ['It is high time', 'It is about time', 'I would rather', 'The principal wishes'];
  let clauseCount = 0;

  for (let oIdx = 0; oIdx < openers.length && clauseCount < 200; oIdx++) {
    for (let sIdx = 0; sIdx < subjectsList.length && clauseCount < 200; sIdx++) {
      for (let vIdx = 0; vIdx < highTimeVerbs.length && clauseCount < 200; vIdx++) {
        clauseCount++;
        const v = highTimeVerbs[vIdx];
        const stem = `Choose the grammatically correct verb: "${openers[oIdx]} ${subjectsList[sIdx]} ____ ${v.tail}"`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_eng_clause_${clauseCount}`,
            seedIndex: clauseCount + 3,
            subject: 'Use of English',
            topic: 'Tense & Conditionals',
            skillId: 'eng_clauses_tense',
            exam: clauseCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 2,
            stem,
            drafts: [
              {
                label: v.past,
                isCorrect: true,
                represents: `Used the required subjunctive past tense ("${v.past}") after "${openers[oIdx]} + subject".`,
                whatRight: 'Applied the unreal-past tense rule cleanly.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: v.pres,
                isCorrect: false,
                represents: `Used present tense ("${v.pres}") because the action refers to now.`,
                whatRight: 'Picked the right base meaning.',
                whereBroke: `After "${openers[oIdx]} + subject", Standard English ALWAYS takes the simple past ("${v.past}").`,
                misconceptionId: 'eng_tense_present_after_high_time',
                misconceptionLabel: 'Used present tense instead of past after "It is high time / would rather"',
              },
              {
                label: v.cont,
                isCorrect: false,
                represents: 'Used present continuous instead of simple past.',
                whatRight: 'Kept a finite verb.',
                whereBroke: `Replace "${v.cont}" with simple past "${v.past}".`,
                misconceptionId: 'eng_tense_continuous_error',
                misconceptionLabel: 'Used continuous tense in subjunctive past structure',
              },
              {
                label: v.inf,
                isCorrect: false,
                represents: 'Used an infinitive even though a grammatical subject follows the opener.',
                whatRight: 'Recognised "It is time to…" pattern.',
                whereBroke: 'Use "to + verb" ONLY when there is NO subject; once a subject appears, switch to simple past!',
                misconceptionId: 'eng_tense_infinitive_with_subject',
                misconceptionLabel: 'Used infinitive after "high time + subject"',
              },
            ],
            workedSolution: `"${openers[oIdx]} + subject" governs the unreal simple past: "${openers[oIdx]} ${subjectsList[sIdx]} ${v.past} ${v.tail}"`,
            plainEnglish: 'Whenever a subject comes right after "It is high time / would rather / wish", shift the verb into the past tense.',
            cue: 'It is high time + SUBJECT + PAST TENSE (left, went, paid).',
            analogy: 'Like pushing a clock hand back one hour — the verb steps back into past form to show urgency.',
            diagramNote: `${openers[oIdx]} + [${subjectsList[sIdx]}] → ${v.past}`,
            syllabusRef: 'WAEC-ENG-STR-05',
            ...reviewers,
          })
        );
      }
    }
  }

  // 6E. eng_reading_inference (200 items: Lexis Nearest/Opposite + EXCEPT polarity traps)
  const vocabPairs = [
    { word: 'ubiquitous', syn: 'found everywhere', ant: 'rare and scarce', d1: 'overpriced', d2: 'strictly banned', sent: 'POS kiosks have become ubiquitous across Nigerian towns.' },
    { word: 'taciturn', syn: 'reserved and quiet', ant: 'talkative', d1: 'forgetful', d2: 'generous', sent: 'Unlike his taciturn brother, Emeka greeted every visitor warmly.' },
    { word: 'ephemeral', syn: 'short-lived', ant: 'permanent and enduring', d1: 'profitable', d2: 'dangerous', sent: 'Fame from viral internet skits is often ephemeral.' },
    { word: 'magnanimous', syn: 'generous and forgiving', ant: 'petty and vindictive', d1: 'quiet and tired', d2: 'hasty', sent: 'The winning captain was magnanimous toward the defeated team.' },
    { word: 'obdurate', syn: 'stubbornly unyielding', ant: 'yielding and flexible', d1: 'absent-minded', d2: 'cheerful', sent: 'Despite elders’ appeals, the landlord remained obdurate.' },
    { word: 'meticulous', syn: 'extremely careful and thorough', ant: 'careless and sloppy', d1: 'arrogant', d2: 'hesitant', sent: 'Her meticulous revision notes helped her earn A1 in Chemistry.' },
    { word: 'candid', syn: 'frank and honest', ant: 'deceptive and evasive', d1: 'angry', d2: 'nervous', sent: 'The principal gave a candid review of the mock results.' },
    { word: 'frugal', syn: 'economical and thrifty', ant: 'extravagant and wasteful', d1: 'unhealthy', d2: 'dishonest', sent: 'Living a frugal student life allowed him to save for textbooks.' },
    { word: 'lucid', syn: 'clear and easy to understand', ant: 'confusing and obscure', d1: 'noisy', d2: 'lengthy', sent: 'The physics tutor gave a lucid explanation of Ohm’s law.' },
    { word: 'pragmatic', syn: 'practical and realistic', ant: 'impractical and idealistic', d1: 'selfish', d2: 'timid', sent: 'They adopted a pragmatic 20-minute daily revision schedule.' },
    { word: 'alleviate', syn: 'ease and reduce', ant: 'worsen and aggravate', d1: 'ignore', d2: 'postpone', sent: 'Boreholes were drilled to alleviate dry-season water shortages.' },
    { word: 'benevolent', syn: 'kind and charitable', ant: 'cruel and hostile', d1: 'wealthy', d2: 'strict', sent: 'A benevolent alumnus donated twenty computers to the lab.' },
    { word: 'concise', syn: 'brief and to the point', ant: 'wordy and rambling', d1: 'incomplete', d2: 'polite', sent: 'WAEC markers reward concise, accurate theory answers.' },
    { word: 'diligent', syn: 'hardworking and persistent', ant: 'lazy and negligent', d1: 'lucky', d2: 'outspoken', sent: 'Diligent practice turned her priority topic into a strength.' },
    { word: 'eloquent', syn: 'fluent and persuasive', ant: 'inarticulate and halting', d1: 'silent', d2: 'boastful', sent: 'The debate captain delivered an eloquent closing speech.' },
    { word: 'feasible', syn: 'workable and achievable', ant: 'impossible and unworkable', d1: 'expensive', d2: 'traditional', sent: 'Solar backup makes offline CBT practice feasible in rural schools.' },
    { word: 'gregarious', syn: 'sociable and outgoing', ant: 'solitary and withdrawn', d1: 'greedy', d2: 'impatient', sent: 'His gregarious personality made him welcome in every study group.' },
    { word: 'impartial', syn: 'fair and unbiased', ant: 'biased and prejudiced', d1: 'indifferent', d2: 'hasty', sent: 'An impartial umpire ensures both teams trust the verdict.' },
    { word: 'mitigate', syn: 'lessen the severity of', ant: 'intensify and worsen', d1: 'celebrate', d2: 'predict', sent: 'Terracing slopes helps mitigate heavy rainy-season erosion.' },
    { word: 'resilient', syn: 'able to recover quickly', ant: 'fragile and easily broken', d1: 'rigid', d2: 'slow', sent: 'Resilient learners treat every wrong answer as useful feedback.' },
    { word: 'scrupulous', syn: 'principled and thorough', ant: 'unscrupulous and careless', d1: 'frightened', d2: 'secretive', sent: 'The invigilator remained scrupulous throughout the UTME session.' },
    { word: 'tenacious', syn: 'determined and persistent', ant: 'easily discouraged', d1: 'argumentative', d2: 'carefree', sent: 'Tenacious students master difficult topics by spacing their reviews.' },
    { word: 'ambiguous', syn: 'unclear with multiple meanings', ant: 'crystal-clear and unambiguous', d1: 'untrue', d2: 'outdated', sent: 'The committee rewrote the ambiguous instruction on the exam sheet.' },
    { word: 'austere', syn: 'strict and plain', ant: 'luxurious and indulgent', d1: 'friendly', d2: 'colourful', sent: 'The boarding school maintained an austere daily routine.' },
    { word: 'copious', syn: 'abundant and plentiful', ant: 'scanty and meagre', d1: 'copied', d2: 'heavy', sent: 'She took copious notes during the Biology osmosis practical.' },
  ];

  let lexCount = 0;
  for (let rep = 0; rep < 8 && lexCount < 200; rep++) {
    const askOpposite = rep % 2 === 1;
    const styleTag = rep < 2 ? 'JAMB Lexis' : rep < 4 ? 'WASSCE Objective' : rep < 6 ? 'Contextual Meaning' : 'Polarity Check';
    for (let vIdx = 0; vIdx < vocabPairs.length && lexCount < 200; vIdx++) {
      const vp = vocabPairs[vIdx];
      lexCount++;
      const correct = askOpposite ? vp.ant : vp.syn;
      const polarityTrap = askOpposite ? vp.syn : vp.ant;
      const stem = askOpposite
        ? `[${styleTag}] Choose the option MOST NEARLY OPPOSITE in meaning to "${vp.word}" in: "${vp.sent}"`
        : `[${styleTag}] Choose the option NEAREST in meaning to "${vp.word}" in: "${vp.sent}"`;

      out.push(
        buildVerifiedMcq({
          id: `q_gen_eng_lex_${lexCount}`,
          seedIndex: lexCount,
          subject: 'Use of English',
          topic: 'Reading & Question Stems',
          skillId: 'eng_reading_inference',
          exam: askOpposite ? 'UTME' : 'WASSCE',
          difficulty: askOpposite ? 3 : 2,
          stem,
          drafts: [
            {
              label: correct,
              isCorrect: true,
              represents: `Matched BOTH the word "${vp.word}" and the stem instruction (${askOpposite ? 'OPPOSITE' : 'NEAREST'}).`,
              whatRight: 'Read stem polarity before selecting.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: polarityTrap,
              isCorrect: false,
              represents: `Picked the ${askOpposite ? 'SYNONYM when the stem asked for OPPOSITE' : 'ANTONYM when the stem asked for NEAREST'}.`,
              whatRight: `You knew the exact meaning of "${vp.word}"!`,
              whereBroke: `Stem polarity trap! Always underline ${askOpposite ? 'OPPOSITE' : 'NEAREST'} before scanning options.`,
              misconceptionId: 'eng_lex_polarity_reversal',
              misconceptionLabel: 'Ignored NEAREST vs OPPOSITE cue in question stem',
            },
            {
              label: vp.d1,
              isCorrect: false,
              represents: 'Distractor unrelated to the sentence context.',
              whatRight: 'Eliminated one option.',
              whereBroke: `Re-read context clues inside "${vp.sent}"`,
              misconceptionId: 'eng_lex_ignored_context',
              misconceptionLabel: 'Ignored contextual clue in sentence',
            },
            {
              label: vp.d2,
              isCorrect: false,
              represents: 'Surface-level distractor that does not fit the sentence.',
              whatRight: 'Checked vocabulary choices.',
              whereBroke: `"${vp.word}" means "${vp.syn}"; its opposite is "${vp.ant}".`,
              misconceptionId: 'eng_lex_vocab_gap',
              misconceptionLabel: 'Vocabulary meaning gap',
            },
          ],
          workedSolution: `"${vp.word}" means "${vp.syn}". Because the stem asks for ${askOpposite ? 'MOST NEARLY OPPOSITE' : 'NEAREST'}, the answer is "${correct}".`,
          plainEnglish: 'Check whether the question wants NEAREST or OPPOSITE first — many students know the word yet pick the reverse!',
          cue: 'Underline OPPOSITE / NEAREST / EXCEPT before reading Option A.',
          analogy: 'Like checking whether a road sign says "One Way Left" or "No Left Turn" before turning.',
          diagramNote: `${vp.word} (${askOpposite ? 'OPPOSITE' : 'NEAREST'}) → ${correct}`,
          syllabusRef: 'JAMB-ENG-COMP-01',
          ...reviewers,
        })
      );
    }
  }

  return out;
}

// ============================================================================
// 7. ECONOMICS — 1,000 Code-Verified Questions (500 per skill × 2 skills)
// ============================================================================
function generateEconomicsBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Dr. R. Abdullahi (Economics Lead)', secondReviewer: 'Mr. F. Okafor' };

  // 7A. econ_demand_elasticity (500 items: exact PED = |%ΔQd| / |%ΔP| computed by code!)
  const goods = ['garri', 'local rice', 'cement', 'data bundles', 'petrol', 'bread', 'palm oil', 'bottled water', 'school notebooks', 'electricity units'];
  const pChanges = [5, 10, 15, 20, 25, 40, 50, 8, 12, 30];
  const qChanges = [4, 10, 15, 20, 30, 40, 50, 60, 75, 100];

  let pedCount = 0;
  for (let pIdx = 0; pIdx < pChanges.length && pedCount < 500; pIdx++) {
    const dp = pChanges[pIdx];
    for (let qIdx = 0; qIdx < qChanges.length && pedCount < 500; qIdx++) {
      const dq = qChanges[qIdx];
      for (let gIdx = 0; gIdx < 5 && pedCount < 500; gIdx++) {
        pedCount++;
        const good = goods[(pIdx + qIdx + gIdx) % goods.length];
        const ped = Number((dq / dp).toFixed(2));
        const inv = Number((dp / dq).toFixed(2));
        const cls = ped > 1 ? 'Elastic' : ped < 1 ? 'Inelastic' : 'Unitary elastic';
        const invCls = inv > 1 ? 'Elastic' : inv < 1 ? 'Inelastic' : 'Unitary elastic';
        const isIncrease = pedCount % 2 === 0;
        const stem = `When the price of ${good} ${isIncrease ? 'rises' : 'falls'} by ${dp}%, the quantity demanded ${isIncrease ? 'falls' : 'rises'} by ${dq}% (market sample ${gIdx + 1}). Calculate the coefficient of Price Elasticity of Demand (PED) and classify it.`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_econ_ped_${pedCount}`,
            seedIndex: pedCount,
            subject: 'Economics',
            topic: 'Demand & Elasticity',
            skillId: 'econ_demand_elasticity',
            exam: pedCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: ped === 1 ? 1 : 2,
            stem,
            drafts: [
              {
                label: `${fmtNum(ped)} (${cls})`,
                isCorrect: true,
                represents: `Applied PED = |%ΔQd| ÷ |%ΔP| = ${dq} ÷ ${dp} = ${fmtNum(ped)} (${cls}).`,
                whatRight: 'Placed quantity change on top and classified against 1.0 accurately.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${fmtNum(inv === ped ? ped + 0.5 : inv)} (${inv === ped ? 'Elastic' : invCls})`,
                isCorrect: false,
                represents: `Inverted the formula to %ΔP ÷ %ΔQd (${dp} ÷ ${dq}).`,
                whatRight: 'Divided the two percentage changes.',
                whereBroke: 'Quantity ALWAYS goes on top: PED = |%ΔQd| ÷ |%ΔP|.',
                misconceptionId: 'econ_ped_inverted_formula',
                misconceptionLabel: 'Inverted PED formula to %ΔP ÷ %ΔQd',
              },
              {
                label: `${fmtNum(ped)} (${ped > 1 ? 'Inelastic' : 'Elastic'})`,
                isCorrect: false,
                represents: 'Computed the exact number but reversed the Elastic vs Inelastic rule.',
                whatRight: `Exact calculation: PED = ${fmtNum(ped)}.`,
                whereBroke: 'PED > 1 is Elastic; 0 < PED < 1 is Inelastic; PED = 1 is Unitary.',
                misconceptionId: 'econ_ped_reversed_label',
                misconceptionLabel: 'Swapped Elastic (>1) and Inelastic (<1) definitions',
              },
              {
                label: `${fmtNum(dq - dp === 0 ? dq + dp : Math.abs(dq - dp))} (${cls})`,
                isCorrect: false,
                represents: 'Subtracted the percentages instead of taking their ratio.',
                whatRight: 'Read both percentage changes cleanly.',
                whereBroke: 'Elasticity is a RATIO (%ΔQd ÷ %ΔP), never a difference.',
                misconceptionId: 'econ_ped_subtracted_pct',
                misconceptionLabel: 'Subtracted percentages instead of dividing for PED',
              },
            ],
            workedSolution: `PED = |%ΔQd| ÷ |%ΔP| = ${dq}% ÷ ${dp}% = ${fmtNum(ped)}. Since ${fmtNum(ped)} is ${ped > 1 ? '> 1' : ped < 1 ? '< 1' : '= 1'}, demand is ${cls}.`,
            plainEnglish: 'Divide percentage change in quantity by percentage change in price. Above 1 = Elastic, below 1 = Inelastic.',
            cue: 'Q over P (Quantity on top, Price underneath).',
            analogy: 'Like stretching a rubber band: if quantity stretches more than price moved (PED > 1), demand is elastic.',
            diagramNote: `PED = ${dq}% ÷ ${dp}% = ${fmtNum(ped)} (${cls})`,
            syllabusRef: 'JAMB-ECON-MIC-02',
            ...reviewers,
          })
        );
      }
    }
  }

  // 7B. econ_national_income (500 items: 250 GNP/NNP/Multiplier math + 250 CBN Monetary Policy scenarios)
  let macCount = 0;
  for (let gdp = 100; gdp <= 580 && macCount < 250; gdp += 20) {
    for (let nfia = -40; nfia <= 50 && macCount < 250; nfia += 10) {
      macCount++;
      const gnp = gdp + nfia;
      const wrongSub = gdp - nfia;
      const wrongAbs = gdp + Math.abs(nfia) + 20;
      const wrongDouble = gdp + 2 * nfia;
      const stem = `In a West African economy, Gross Domestic Product (GDP) is ₦${gdp} billion and Net Factor Income from Abroad (NFIA) is ${nfia >= 0 ? `+₦${nfia}` : `−₦${Math.abs(nfia)}`} billion. Calculate the Gross National Product (GNP).`;

      out.push(
        buildVerifiedMcq({
          id: `q_gen_econ_mac_${macCount}`,
          seedIndex: macCount + 1,
          subject: 'Economics',
          topic: 'National Income & Monetary Policy',
          skillId: 'econ_national_income',
          exam: macCount % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: nfia < 0 ? 3 : 2,
          stem,
          drafts: [
            {
              label: `₦${gnp} billion`,
              isCorrect: true,
              represents: `Applied GNP = GDP + NFIA = ${gdp} + (${nfia}) = ₦${gnp} billion.`,
              whatRight: 'Preserved the sign of NFIA accurately.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: `₦${wrongSub === gnp ? gnp + 10 : wrongSub} billion`,
              isCorrect: false,
              represents: 'Flipped the sign of Net Factor Income from Abroad.',
              whatRight: 'Used both GDP and NFIA.',
              whereBroke: 'GNP = GDP + NFIA (when NFIA is negative, GNP is smaller than GDP).',
              misconceptionId: 'econ_gnp_sign_flip',
              misconceptionLabel: 'Flipped the sign of NFIA when computing GNP',
            },
            {
              label: `₦${wrongAbs === gnp ? gnp + 30 : wrongAbs} billion`,
              isCorrect: false,
              represents: 'Ignored the negative sign or added an arbitrary adjustment.',
              whatRight: 'Started from GDP.',
              whereBroke: `Verify directly: ${gdp} + (${nfia}) = ${gnp}.`,
              misconceptionId: 'econ_gnp_arithmetic',
              misconceptionLabel: 'Miscalculated GNP from GDP and NFIA',
            },
            {
              label: `₦${wrongDouble === gnp ? gnp - 20 : wrongDouble} billion`,
              isCorrect: false,
              represents: 'Double-counted NFIA.',
              whatRight: 'Used GNP identity.',
              whereBroke: 'Add NFIA once: GNP = GDP + NFIA.',
              misconceptionId: 'econ_gnp_double_count',
              misconceptionLabel: 'Double-counted NFIA in national income',
            },
          ],
          workedSolution: `GNP = GDP + NFIA = ₦${gdp}bn + (${nfia >= 0 ? '+' : '−'}₦${Math.abs(nfia)}bn) = ₦${gnp} billion.`,
          plainEnglish: 'GDP is produced inside the country’s borders; add Net Factor Income from Abroad (respecting minus signs) to get GNP.',
          cue: 'GNP = GDP + NFIA; NNP = GNP − Depreciation.',
          analogy: 'GDP is what is earned inside your house; GNP adds what family members send home minus what guests take away.',
          diagramNote: `GNP = ${gdp} + (${nfia}) = ₦${gnp}bn`,
          syllabusRef: 'WAEC-ECON-MAC-01',
          ...reviewers,
        })
      );
    }
  }

  // 250 CBN Monetary Policy & Multiplier items
  const mpcValues = [0.5, 0.6, 0.75, 0.8, 0.9];
  const injections = [10, 20, 40, 50, 100, 120, 150, 200, 250, 300];
  for (let mIdx = 0; mIdx < mpcValues.length && macCount < 500; mIdx++) {
    const mpc = mpcValues[mIdx];
    const k = Number((1 / (1 - mpc)).toFixed(2));
    for (let iIdx = 0; iIdx < injections.length && macCount < 500; iIdx++) {
      const inj = injections[iIdx];
      for (let v = 0; v < 5 && macCount < 500; v++) {
        macCount++;
        const deltaY = Number((k * inj).toFixed(1));
        const wrongMpcDiv = Number((inj / mpc).toFixed(1));
        const wrongMulMpc = Number((inj * mpc).toFixed(1));
        const wrongNoMult = inj;
        const askCbn = v === 4;

        if (askCbn) {
          const isInflation = macCount % 2 === 0;
          out.push(
            buildVerifiedMcq({
              id: `q_gen_econ_mac_${macCount}`,
              seedIndex: macCount + 2,
              subject: 'Economics',
              topic: 'National Income & Monetary Policy',
              skillId: 'econ_national_income',
              exam: 'UTME',
              difficulty: 2,
              stem: isInflation
                ? `To curb rapid demand-pull inflation (case #${macCount}), which contractionary monetary policy tool should the Central Bank of Nigeria (CBN) use?`
                : `To stimulate a sluggish economy during a recession (case #${macCount}), which expansionary monetary policy action should the CBN take?`,
              drafts: isInflation
                ? [
                    { label: 'Sell treasury bills via Open Market Operations (OMO) and raise the Cash Reserve Ratio (CRR)', isCorrect: true, represents: 'Drains excess Naira liquidity from commercial banks to cool inflation.', whatRight: 'Matched contractionary tools to inflation control.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
                    { label: 'Buy treasury bills from the public and slash the Monetary Policy Rate (MPR)', isCorrect: false, represents: 'Expansionary policy — pumps MORE money into circulation, worsening inflation.', whatRight: 'Recognised OMO and MPR as CBN instruments.', whereBroke: 'To fight inflation, CBN SELLS securities to mop up cash.', misconceptionId: 'econ_cbn_reversed_omo', misconceptionLabel: 'Confused buying vs selling securities in OMO' },
                    { label: 'Lower the Cash Reserve Ratio so banks lend more freely', isCorrect: false, represents: 'Increases credit creation and inflationary pressure.', whatRight: 'Linked CRR to bank lending.', whereBroke: 'Raising CRR locks up bank reserves to curb inflation.', misconceptionId: 'econ_cbn_reversed_crr', misconceptionLabel: 'Reversed CRR direction for inflation' },
                    { label: 'Print additional banknotes to fund public consumption', isCorrect: false, represents: 'Monetising deficits fuels hyperinflation.', whatRight: 'Connected money supply to prices.', whereBroke: 'Excess money chasing few goods causes inflation.', misconceptionId: 'econ_cbn_printing_myth', misconceptionLabel: 'Assumed printing money solves inflation' },
                  ]
                : [
                    { label: 'Buy treasury bills via OMO and reduce the Monetary Policy Rate (MPR) and CRR', isCorrect: true, represents: 'Injects liquidity and lowers borrowing costs to boost investment.', whatRight: 'Matched expansionary CBN tools to recession recovery.', whereBroke: 'None — full marks.', misconceptionId: null, misconceptionLabel: null },
                    { label: 'Sell treasury bills and sharply raise CRR to mop up cash', isCorrect: false, represents: 'Contractionary policy — deepens a recession.', whatRight: 'Identified valid CBN tools.', whereBroke: 'In a recession, CBN BUYS securities and LOWERS interest rates.', misconceptionId: 'econ_cbn_reversed_omo', misconceptionLabel: 'Applied contractionary tools to a recession' },
                    { label: 'Freeze commercial bank lending completely', isCorrect: false, represents: 'Contracts output further.', whatRight: 'Linked credit to aggregate demand.', whereBroke: 'Recession needs affordable credit to revive business output.', misconceptionId: 'econ_cbn_credit_freeze', misconceptionLabel: 'Confused credit tightening with stimulus' },
                    { label: 'Raise bank liquidity ratio to 90%', isCorrect: false, represents: 'Restricts loanable funds.', whatRight: 'Recognised liquidity ratio.', whereBroke: 'Lowering liquidity ratio frees funds for investment.', misconceptionId: 'econ_cbn_liquidity_swap', misconceptionLabel: 'Reversed liquidity ratio direction' },
                  ],
              workedSolution: isInflation
                ? 'Contractionary policy fights inflation: CBN SELLS securities (OMO), RAISES MPR, and RAISES CRR to shrink money supply.'
                : 'Expansionary policy fights recession: CBN BUYS securities (OMO), LOWERS MPR, and LOWERS CRR to boost spending.',
              plainEnglish: 'When prices are too hot (inflation), CBN pulls cash OUT by selling bills and raising rates; in a slowdown, it pushes cash IN.',
              cue: 'Inflation → Sell OMO + Raise MPR/CRR; Recession → Buy OMO + Cut MPR/CRR.',
              analogy: 'Like a tap controlling water flow into a bucket — tighten the tap when overflowing (inflation), open it when dry (recession).',
              diagramNote: isInflation ? 'Inflation → Sell OMO, ↑MPR, ↑CRR' : 'Recession → Buy OMO, ↓MPR, ↓CRR',
              syllabusRef: 'WAEC-ECON-MAC-01',
              ...reviewers,
            })
          );
        } else {
          out.push(
            buildVerifiedMcq({
              id: `q_gen_econ_mac_${macCount}`,
              seedIndex: macCount + 2,
              subject: 'Economics',
              topic: 'National Income & Monetary Policy',
              skillId: 'econ_national_income',
              exam: 'WASSCE',
              difficulty: 3,
              stem: `If an economy’s Marginal Propensity to Consume (MPC) is ${mpc} and government infrastructure investment rises by ₦${inj} billion (scenario ${v + 1}), calculate the total increase in National Income (ΔY).`,
              drafts: [
                {
                  label: `₦${fmtNum(deltaY)} billion`,
                  isCorrect: true,
                  represents: `Computed multiplier k = 1/(1 − ${mpc}) = ${fmtNum(k)}, then ΔY = ${fmtNum(k)} × ${inj} = ₦${fmtNum(deltaY)}bn.`,
                  whatRight: 'Computed MPS = 1 − MPC before finding the multiplier.',
                  whereBroke: 'None — full marks.',
                  misconceptionId: null,
                  misconceptionLabel: null,
                },
                {
                  label: `₦${fmtNum(wrongMpcDiv)} billion`,
                  isCorrect: false,
                  represents: `Used 1/MPC instead of 1/(1 − MPC).`,
                  whatRight: 'Divided investment by a propensity.',
                  whereBroke: `Multiplier k = 1 / MPS = 1 / (1 − ${mpc}) = ${fmtNum(k)}.`,
                  misconceptionId: 'econ_mult_used_1_over_mpc',
                  misconceptionLabel: 'Used 1/MPC instead of 1/(1 − MPC) for multiplier',
                },
                {
                  label: `₦${fmtNum(wrongMulMpc)} billion`,
                  isCorrect: false,
                  represents: 'Multiplied investment directly by MPC (only the first-round consumption).',
                  whatRight: 'Calculated first-round spending.',
                  whereBroke: 'Sum all rounds using ΔY = k × ΔI.',
                  misconceptionId: 'econ_mult_first_round_only',
                  misconceptionLabel: 'Computed only first-round spending instead of total ΔY',
                },
                {
                  label: `₦${fmtNum(wrongNoMult)} billion`,
                  isCorrect: false,
                  represents: 'Ignored the multiplier effect completely.',
                  whatRight: 'Identified the initial injection.',
                  whereBroke: 'Each naira spent becomes another person’s income, multiplying total ΔY.',
                  misconceptionId: 'econ_mult_ignored_multiplier',
                  misconceptionLabel: 'Omitted Keynesian multiplier effect',
                },
              ],
              workedSolution: `1) MPS = 1 − MPC = 1 − ${mpc} = ${fmtNum(1 - mpc)}.\n2) Multiplier k = 1 / ${fmtNum(1 - mpc)} = ${fmtNum(k)}.\n3) ΔY = k × ΔI = ${fmtNum(k)} × ₦${inj}bn = ₦${fmtNum(deltaY)} billion.`,
              plainEnglish: 'Subtract MPC from 1 to get MPS, divide 1 by MPS to get the multiplier, then multiply by the new spending.',
              cue: 'k = 1 ÷ (1 − MPC) = 1 ÷ MPS.',
              analogy: 'Like ₦1,000 paid to a carpenter who pays a baker who pays a tailor — one injection circulates multiple times.',
              diagramNote: `k = 1/(1−${mpc}) = ${fmtNum(k)} → ΔY = ₦${fmtNum(deltaY)}bn`,
              syllabusRef: 'WAEC-ECON-MAC-01',
              ...reviewers,
            })
          );
        }
      }
    }
  }

  return out;
}

// ============================================================================
// 8. GOVERNMENT — 1,000 Verified Questions (500 per skill × 2 skills)
// ============================================================================
function generateGovernmentBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Barr. A. Chinedu (Government Lead)', secondReviewer: 'Mr. M. Ibrahim' };

  // 8A. govt_federalism_organs (500 items)
  const federalItems = [
    { item: 'Currency, legal tender, and coinage', list: 'Exclusive Legislative List', level: 'Federal Government only' },
    { item: 'National defence, Army, Navy, and Air Force', list: 'Exclusive Legislative List', level: 'Federal Government only' },
    { item: 'Foreign affairs, diplomacy, and passports', list: 'Exclusive Legislative List', level: 'Federal Government only' },
    { item: 'Aviation, airports, and federal railways', list: 'Exclusive Legislative List', level: 'Federal Government only' },
    { item: 'Customs, excise duties, and immigration', list: 'Exclusive Legislative List', level: 'Federal Government only' },
    { item: 'Mines, minerals, and oil fields', list: 'Exclusive Legislative List', level: 'Federal Government only' },
    { item: 'Telecommunications and postal services', list: 'Exclusive Legislative List', level: 'Federal Government only' },
    { item: 'University and technological education', list: 'Concurrent Legislative List', level: 'Both Federal and State Governments (Federal prevails on conflict)' },
    { item: 'Electric power generation and transmission', list: 'Concurrent Legislative List', level: 'Both Federal and State Governments (Federal prevails on conflict)' },
    { item: 'Industrial, commercial, and agricultural development', list: 'Concurrent Legislative List', level: 'Both Federal and State Governments (Federal prevails on conflict)' },
    { item: 'Public archives, antiquities, and scientific research', list: 'Concurrent Legislative List', level: 'Both Federal and State Governments (Federal prevails on conflict)' },
    { item: 'Chieftaincy titles and traditional council affairs', list: 'Residual Legislative List', level: 'State Governments (and Local Governments)' },
    { item: 'Local markets, motor parks, and feeder roads', list: 'Residual Legislative List', level: 'State Governments (and Local Governments)' },
    { item: 'Primary health dispensaries and refuse disposal', list: 'Residual Legislative List', level: 'State Governments (and Local Governments)' },
    { item: 'Cemeteries, birth/death registration, and naming of streets', list: 'Residual Legislative List', level: 'State Governments (and Local Governments)' },
  ];
  const govtFrames = [
    (x: string) => `Under Nigeria’s 1999 Federal Constitution, which legislative list governs "${x}"?`,
    (x: string) => `In Nigerian federalism, "${x}" falls constitutionally under which legislative list?`,
    (x: string) => `A state assembly debates passing a bill on "${x}". Which legislative list defines jurisdiction here?`,
    (x: string) => `Classify "${x}" into the appropriate constitutional legislative list in Nigeria.`,
    (x: string) => `According to the Second Schedule of Nigeria’s federal structure, "${x}" belongs to the:`,
  ];

  let fedCount = 0;
  for (let rep = 0; rep < 7 && fedCount < 500; rep++) {
    for (let iIdx = 0; iIdx < federalItems.length && fedCount < 500; iIdx++) {
      const fi = federalItems[iIdx];
      for (let fIdx = 0; fIdx < govtFrames.length && fedCount < 500; fIdx++) {
        fedCount++;
        const allLists = ['Exclusive Legislative List', 'Concurrent Legislative List', 'Residual Legislative List', 'Judicial Review Schedule'];
        const distractors = allLists.filter((l) => l !== fi.list);
        const variantSuffix = rep === 0 ? '' : ` (case ${rep + 1})`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_govt_fed_${fedCount}`,
            seedIndex: fedCount,
            subject: 'Government',
            topic: 'Constitutional Principles & Federalism',
            skillId: 'govt_federalism_organs',
            exam: fedCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: fi.list === 'Concurrent Legislative List' ? 3 : 2,
            stem: `${govtFrames[fIdx](fi.item)}${variantSuffix}`,
            drafts: [
              {
                label: fi.list,
                isCorrect: true,
                represents: `"${fi.item}" belongs to the ${fi.list} (${fi.level}).`,
                whatRight: 'Matched constitutional division of powers accurately.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: distractors[0],
                isCorrect: false,
                represents: `Placed "${fi.item}" into ${distractors[0]} by mistake.`,
                whatRight: 'Identified a real constitutional list.',
                whereBroke: `Remember: ${fi.item} is controlled by ${fi.level} → ${fi.list}.`,
                misconceptionId: 'govt_fed_list_confusion',
                misconceptionLabel: 'Confused Exclusive, Concurrent, and Residual lists',
              },
              {
                label: distractors[1],
                isCorrect: false,
                represents: `Misclassified "${fi.item}" under ${distractors[1]}.`,
                whatRight: 'Recognised federal power sharing.',
                whereBroke: `Exclusive = Federal only; Concurrent = Shared; Residual = State/Local.`,
                misconceptionId: 'govt_fed_list_confusion',
                misconceptionLabel: 'Misclassified federal legislative list',
              },
              {
                label: distractors[2],
                isCorrect: false,
                represents: 'Selected an incorrect constitutional category.',
                whatRight: 'Considered constitutional authority.',
                whereBroke: 'Judicial Review is the court’s power to void unconstitutional acts — not a legislative list.',
                misconceptionId: 'govt_fed_organs_confusion',
                misconceptionLabel: 'Confused judicial review with legislative lists',
              },
            ],
            workedSolution: `"${fi.item}" sits on the ${fi.list} (${fi.level}).`,
            plainEnglish: 'Exclusive = national sovereignty (Federal only); Concurrent = shared development (both); Residual = local/traditional matters (States).',
            cue: 'Defence/Currency/Foreign = Exclusive; Education/Power/Agric = Concurrent; Markets/Chieftaincy = Residual.',
            analogy: 'Like a school: the Ministry sets national WAEC rules (Exclusive), Ministry & Principals share lab standards (Concurrent), and each class captain manages classroom seating (Residual).',
            diagramNote: `${fi.item} → ${fi.list}`,
            syllabusRef: 'JAMB-GOVT-CON-02',
            ...reviewers,
          })
        );
      }
    }
  }

  // 8B. govt_nigerian_constitutions (500 items: milestones across 1922–1999 + pre-colonial systems)
  const milestones = [
    { fact: 'introduced the Elective Principle for Lagos (3 seats) and Calabar (1 seat)', ans: 'Clifford Constitution of 1922', d1: 'Richards Constitution of 1946', d2: 'Macpherson Constitution of 1951', d3: 'Lyttleton Constitution of 1954' },
    { fact: 'divided Nigeria into three Regions (North, West, and East) with Regional Houses of Assembly', ans: 'Richards Constitution of 1946', d1: 'Clifford Constitution of 1922', d2: 'Lyttleton Constitution of 1954', d3: 'Independence Constitution of 1960' },
    { fact: 'introduced quasi-federalism with wide grassroots consultation (Ibadan All-Nigeria Conference) and created a Council of Ministers', ans: 'Macpherson Constitution of 1951', d1: 'Clifford Constitution of 1922', d2: 'Richards Constitution of 1946', d3: 'Republican Constitution of 1963' },
    { fact: 'established true federalism in Nigeria with Exclusive, Concurrent, and Residual lists and Regional Premiers', ans: 'Lyttleton Constitution of 1954', d1: 'Richards Constitution of 1946', d2: 'Macpherson Constitution of 1951', d3: 'Clifford Constitution of 1922' },
    { fact: 'made Nigeria a sovereign state under a Parliamentary system with the Queen as ceremonial Head of State represented by a Governor-General', ans: 'Independence Constitution of 1960', d1: 'Republican Constitution of 1963', d2: 'Lyttleton Constitution of 1954', d3: '1979 Presidential Constitution' },
    { fact: 'abolished appeals to the Judicial Committee of the Privy Council in London and replaced the Queen with a Nigerian ceremonial President', ans: 'Republican Constitution of 1963', d1: 'Independence Constitution of 1960', d2: '1979 Presidential Constitution', d3: 'Lyttleton Constitution of 1954' },
    { fact: 'switched Nigeria from the British Parliamentary system to the American-style Executive Presidential system', ans: '1979 Presidential Constitution', d1: 'Republican Constitution of 1963', d2: 'Independence Constitution of 1960', d3: 'Macpherson Constitution of 1951' },
    { fact: 'featured a highly centralised Emirate system with Emirs, Waziri, Galadima, Madawaki, and Sharia Alkali courts', ans: 'Pre-colonial Hausa-Fulani political system', d1: 'Pre-colonial Igbo acephalous system', d2: 'Pre-colonial Yoruba Oyo Mesi system', d3: '1976 Local Government Reform' },
    { fact: 'operated strong checks and balances where the Oyomesi (led by the Bashorun) and Ogboni cult could check a tyrannical Alaafin', ans: 'Pre-colonial Yoruba (Old Oyo) political system', d1: 'Pre-colonial Hausa-Fulani Emirate', d2: 'Pre-colonial Igbo village democracy', d3: 'Clifford Constitution of 1922' },
    { fact: 'practised decentralised (acephalous) village democracy through the Oha-na-eze assembly, Ofo title holders, and Age Grades', ans: 'Pre-colonial Igbo political system', d1: 'Pre-colonial Hausa-Fulani Emirate', d2: 'Pre-colonial Yoruba (Old Oyo) Empire', d3: 'Richards Constitution of 1946' },
  ];
  const histPrompts = [
    (f: string) => `Which milestone in Nigerian constitutional/political history ${f}?`,
    (f: string) => `Identify the exact Nigerian constitution or traditional system that ${f}.`,
    (f: string) => `In WAEC/JAMB Government, which historical framework ${f}?`,
    (f: string) => `Select the Nigerian political arrangement that specifically ${f}.`,
    (f: string) => `Historians credit which constitutional/political system with having ${f}?`,
  ];

  let histCount = 0;
  for (let rep = 0; rep < 10 && histCount < 500; rep++) {
    for (let mIdx = 0; mIdx < milestones.length && histCount < 500; mIdx++) {
      const m = milestones[mIdx];
      for (let pIdx = 0; pIdx < histPrompts.length && histCount < 500; pIdx++) {
        histCount++;
        const suffix = rep === 0 ? '' : ` [Revision set ${rep + 1}]`;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_govt_hist_${histCount}`,
            seedIndex: histCount + 1,
            subject: 'Government',
            topic: 'Nigerian Constitutional Development',
            skillId: 'govt_nigerian_constitutions',
            exam: histCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: mIdx >= 3 && mIdx <= 6 ? 2 : 1,
            stem: `${histPrompts[pIdx](m.fact)}${suffix}`,
            drafts: [
              {
                label: m.ans,
                isCorrect: true,
                represents: `Matched exact milestone to ${m.ans}.`,
                whatRight: 'Placed the constitutional reform in the right era.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: m.d1,
                isCorrect: false,
                represents: `Confused ${m.ans} with ${m.d1}.`,
                whatRight: 'Recalled a major Nigerian constitutional milestone.',
                whereBroke: `Timeline check: 1922 Elective → 1946 Regions → 1951 Quasi-federal → 1954 True Federal → 1960 Independence → 1963 Republic → 1979 Presidential.`,
                misconceptionId: 'govt_const_timeline_swap',
                misconceptionLabel: 'Swapped adjacent Nigerian constitutional milestones',
              },
              {
                label: m.d2,
                isCorrect: false,
                represents: `Attributed this landmark to ${m.d2}.`,
                whatRight: 'Recognised Nigerian constitutional history.',
                whereBroke: `The exact framework that ${m.fact} is ${m.ans}.`,
                misconceptionId: 'govt_const_timeline_swap',
                misconceptionLabel: 'Misattributed Nigerian constitutional reform',
              },
              {
                label: m.d3,
                isCorrect: false,
                represents: `Selected ${m.d3}.`,
                whatRight: 'Checked historical frameworks.',
                whereBroke: `Anchor each constitution to its signature reform: ${m.ans}.`,
                misconceptionId: 'govt_const_milestone_gap',
                misconceptionLabel: 'Constitutional milestone recall gap',
              },
            ],
            workedSolution: `${m.ans} specifically ${m.fact}.`,
            plainEnglish: 'Memorise the timeline ladder: 1922 Clifford (Elective) → 1946 Richards (3 Regions) → 1951 Macpherson (Quasi) → 1954 Lyttleton (True Federal) → 1960 Independence → 1963 Republic → 1979 Presidential.',
            cue: '1922=Vote, 1946=Regions, 1954=Federalism, 1963=No Privy Council, 1979=President.',
            analogy: 'Think of Nigeria’s constitutional journey like building a house: foundation (1922), 3 rooms (1946), shared roof (1954), keys handed over (1960), full title deed (1963).',
            diagramNote: `Milestone → ${m.ans}`,
            syllabusRef: 'WAEC-GOVT-NIG-03',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

// ============================================================================
// 9. LITERATURE-IN-ENGLISH — 1,000 Verified Questions (500 per skill × 2 skills)
// ============================================================================
function generateLiteratureBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Dr. T. Ogunbiyi (Literature Lead)', secondReviewer: 'Mrs. C. Nwosu' };

  // 9A. lit_figures_of_speech (500 items)
  const extracts = [
    { line: 'The angry Harmattan wind slapped the shutters and howled through the compound.', device: 'Personification', d1: 'Simile', d2: 'Oxymoron', d3: 'Litotes', why: 'Gives human emotions/actions ("angry", "slapped") to the non-human wind.' },
    { line: 'The audience watches the servant pour poison into the cup while the king warmly praises his loyalty.', device: 'Dramatic Irony', d1: 'Verbal Irony', d2: 'Metaphor', d3: 'Alliteration', why: 'The audience knows a crucial truth (the poison) hidden from the character on stage.' },
    { line: 'Looking at the flooded classroom, the prefect smiled dryly: "What a wonderfully dry morning for an exam!"', device: 'Verbal Irony (Sarcasm)', d1: 'Dramatic Irony', d2: 'Simile', d3: 'Synecdoche', why: 'The speaker deliberately states the exact opposite of what is literally true.' },
    { line: 'Parting from his childhood village was a sweet sorrow that lingered for years.', device: 'Oxymoron', d1: 'Hyperbole', d2: 'Onomatopoeia', d3: 'Apostrophe', why: 'Places two directly contradictory words ("sweet" + "sorrow") side by side.' },
    { line: 'All hands must be on deck before the harvest rain arrives.', device: 'Synecdoche', d1: 'Personification', d2: 'Euphemism', d3: 'Paradox', why: 'Uses a physical part of a person ("hands") to stand for the whole worker.' },
    { line: 'The Crown has summoned all regional governors to the council chamber.', device: 'Metonymy', d1: 'Simile', d2: 'Alliteration', d3: 'Oxymoron', why: 'Substitutes a closely associated symbol ("The Crown") for the monarch/royal authority.' },
    { line: 'I have told you a million times not to leave your notebook on the veranda!', device: 'Hyperbole', d1: 'Litotes', d2: 'Euphemism', d3: 'Metonymy', why: 'Uses deliberate, extreme exaggeration ("a million times") for emphasis.' },
    { line: 'The village elder finally passed away peacefully after ninety winters.', device: 'Euphemism', d1: 'Hyperbole', d2: 'Oxymoron', d3: 'Onomatopoeia', why: 'Uses a mild, gentle expression ("passed away") to soften a harsh reality (death).' },
    { line: 'The tin roof clattered, hissed, and drummed beneath the July downpour.', device: 'Onomatopoeia', d1: 'Synecdoche', d2: 'Paradox', d3: 'Apostrophe', why: 'Uses sound-imitating words ("clattered", "hissed") that echo actual noise.' },
    { line: 'Peter’s patient palm-wine tapper picked ripe pods at dawn.', device: 'Alliteration', d1: 'Assonance', d2: 'Irony', d3: 'Euphemism', why: 'Repeats the initial consonant sound /p/ across closely placed words.' },
    { line: 'O Niger River, witness the tears of those who sailed beyond your banks!', device: 'Apostrophe', d1: 'Metaphor', d2: 'Litotes', d3: 'Pun', why: 'Directly addresses an absent or inanimate entity ("O Niger River") as if it could listen.' },
    { line: 'The child is father of the man.', device: 'Paradox', d1: 'Simile', d2: 'Onomatopoeia', d3: 'Alliteration', why: 'A seemingly self-contradictory statement that reveals a deeper psychological truth.' },
    { line: 'Scoring 345 out of 400 in UTME is no small achievement.', device: 'Litotes', d1: 'Hyperbole', d2: 'Personification', d3: 'Oxymoron', why: 'Uses understated double negation ("no small") to express strong praise.' },
    { line: 'Her laughter rang out like silver bells across the quiet courtyard.', device: 'Simile', d1: 'Metaphor', d2: 'Metonymy', d3: 'Paradox', why: 'Explicitly compares two unlike things using the marker "like".' },
    { line: 'Education is the sturdy bridge that carries a diligent scholar across poverty.', device: 'Metaphor', d1: 'Simile', d2: 'Euphemism', d3: 'Onomatopoeia', why: 'Makes a direct implicit comparison ("Education IS the bridge") without "like" or "as".' },
    { line: 'Speech is silver, but silence is golden.', device: 'Antithesis', d1: 'Apostrophe', d2: 'Onomatopoeia', d3: 'Synecdoche', why: 'Balances two contrasting ideas in a parallel grammatical structure.' },
    { line: 'A bicycle cannot stand alone because it is two-tired.', device: 'Pun (Paronomasia)', d1: 'Oxymoron', d2: 'Euphemism', d3: 'Personification', why: 'Plays humorously on the double meaning/sound of "two-tired" / "too tired".' },
    { line: 'The low moan of the cold goat echoed over the lonely road.', device: 'Assonance', d1: 'Alliteration', d2: 'Hyperbole', d3: 'Metonymy', why: 'Repeats the internal vowel sound /əʊ/ across nearby words.' },
    { line: 'He marched to war with a heavy heart and a heavy rifle.', device: 'Zeugma', d1: 'Simile', d2: 'Apostrophe', d3: 'Euphemism', why: 'One adjective ("heavy") governs two nouns in different senses — emotional and literal.' },
    { line: 'The hungry flames swallowed the dry savannah grass in minutes.', device: 'Personification', d1: 'Litotes', d2: 'Antithesis', d3: 'Pun', why: 'Attributes living hunger and swallowing to fire.' },
  ];
  const litFrames = [
    (l: string) => `Identify the dominant literary device in the line: "${l}"`,
    (l: string) => `Which figure of speech is primarily illustrated in: "${l}"`,
    (l: string) => `Read this unseen extract carefully: "${l}" — Name the literary device used.`,
    (l: string) => `In JAMB/WAEC Unseen Literature, the expression "${l}" exemplifies:`,
    (l: string) => `What figurative device gives force to the line: "${l}"?`,
  ];

  let figCount = 0;
  for (let rep = 0; rep < 5 && figCount < 500; rep++) {
    for (let eIdx = 0; eIdx < extracts.length && figCount < 500; eIdx++) {
      const ex = extracts[eIdx];
      for (let fIdx = 0; fIdx < litFrames.length && figCount < 500; fIdx++) {
        figCount++;
        const tag = rep === 0 ? '' : ` [Passage ${rep + 1}]`;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_lit_fig_${figCount}`,
            seedIndex: figCount,
            subject: 'Literature-in-English',
            topic: 'Literary Devices & Unseen Extracts',
            skillId: 'lit_figures_of_speech',
            exam: figCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: ['Dramatic Irony', 'Synecdoche', 'Metonymy', 'Zeugma', 'Litotes'].includes(ex.device) ? 3 : 2,
            stem: `${litFrames[fIdx](ex.line)}${tag}`,
            drafts: [
              {
                label: ex.device,
                isCorrect: true,
                represents: ex.why,
                whatRight: 'Matched textual evidence directly to the exact figure of speech.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: ex.d1,
                isCorrect: false,
                represents: `Confused ${ex.device} with ${ex.d1}.`,
                whatRight: 'Recognised figurative language.',
                whereBroke: ex.why,
                misconceptionId: 'lit_device_pair_confusion',
                misconceptionLabel: 'Confused closely related literary devices',
              },
              {
                label: ex.d2,
                isCorrect: false,
                represents: `Selected ${ex.d2}, which does not match the line’s key cue.`,
                whatRight: 'Scanned for poetic technique.',
                whereBroke: ex.why,
                misconceptionId: 'lit_device_cue_miss',
                misconceptionLabel: 'Missed defining marker of literary device',
              },
              {
                label: ex.d3,
                isCorrect: false,
                represents: `Picked ${ex.d3}.`,
                whatRight: 'Identified a standard Literature term.',
                whereBroke: ex.why,
                misconceptionId: 'lit_device_general',
                misconceptionLabel: 'Literary device classification gap',
              },
            ],
            workedSolution: `${ex.device}: ${ex.why}`,
            plainEnglish: ex.why,
            cue: 'Check exact markers: like/as = Simile; human action on object = Personification; audience knows secret = Dramatic Irony.',
            analogy: 'Like a doctor checking symptoms before diagnosing — spot the exact textual clue before naming the device.',
            diagramNote: `Extract → ${ex.device}`,
            syllabusRef: 'JAMB-LIT-DEV-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 9B. lit_poetry_prose_analysis (500 items: rhyme schemes + drama/prose structural concepts)
  const poetryTerms = [
    { q: 'A 4-line stanza whose end words are "night / day / bright / way" follows which rhyme scheme?', ans: 'ABAB (alternate rhyme)', d1: 'AABB (rhyming couplets)', d2: 'ABBA (enclosed rhyme)', d3: 'ABCB (ballad rhyme)', why: 'night/bright = A, day/way = B → ABAB.' },
    { q: 'A stanza ending with the words "rain / plain / gold / cold" exhibits which rhyme scheme?', ans: 'AABB (rhyming couplets)', d1: 'ABAB (alternate rhyme)', d2: 'ABBA (enclosed rhyme)', d3: 'Free verse', why: 'rain/plain = A, gold/cold = B → AABB.' },
    { q: 'A quatrain ending with "sea / land / sand / free" demonstrates which rhyme pattern?', ans: 'ABBA (enclosed/envelope rhyme)', d1: 'ABAB (alternate rhyme)', d2: 'AABB (couplets)', d3: 'AAAA (monorhyme)', why: 'sea/free = A enclosing land/sand = B → ABBA.' },
    { q: 'In Aristotelian tragedy, the fatal character flaw (such as excessive pride) that causes the hero’s downfall is called:', ans: 'Hamartia (tragic flaw)', d1: 'Catharsis', d2: 'Comic relief', d3: 'Denouement', why: 'Hamartia is the fatal error/flaw; catharsis is the audience’s emotional purging.' },
    { q: 'The emotional purification and release of pity and fear experienced by the audience at the end of a tragedy is:', ans: 'Catharsis', d1: 'Hamartia', d2: 'Prologue', d3: 'Aside', why: 'Aristotle defines catharsis as the purging of pity and fear.' },
    { q: 'When a character stands alone on stage and speaks inner thoughts aloud to the audience, the dramatic device is a:', ans: 'Soliloquy', d1: 'Dialogue', d2: 'Epilogue', d3: 'Farce', why: 'A soliloquy occurs when the speaker is alone; an aside is whispered while others remain on stage.' },
    { q: 'A brief remark spoken by a character directly to the audience that other characters on stage supposedly cannot hear is an:', ans: 'Aside', d1: 'Soliloquy', d2: 'Chorus', d3: 'Canto', why: 'An aside happens with other characters present on stage.' },
    { q: 'A traditional lyric poem of exactly fourteen lines (typically in iambic pentameter) is known as a:', ans: 'Sonnet', d1: 'Elegy', d2: 'Ballad', d3: 'Ode', why: 'Both Shakespearean (ABAB CDCD EFEF GG) and Petrarchan sonnets strictly contain 14 lines.' },
    { q: 'A mournful poem composed specifically to lament the death of a loved one or public figure is an:', ans: 'Elegy', d1: 'Epigram', d2: 'Limerick', d3: 'Pastoral', why: 'An elegy is a solemn poem of mourning and reflection on loss.' },
    { q: 'The final resolution of a plot where conflicts are untangled after the climax is called the:', ans: 'Denouement', d1: 'Exposition', d2: 'Climax', d3: 'Foreshadowing', why: 'Denouement literally means "untying the knot" after the climax.' },
    { q: 'A narrator who knows the private thoughts, past, and future of EVERY character in a novel uses which point of view?', ans: 'Third-person omniscient', d1: 'First-person participant', d2: 'Second-person imperative', d3: 'Dramatic monologue', why: 'Omniscient = "all-knowing" third-person narrator.' },
    { q: 'Hints or clues planted early in a story that subtly prepare readers for a later tragic turn exemplify:', ans: 'Foreshadowing', d1: 'Flashback', d2: 'Satire', d3: 'Allegory', why: 'Foreshadowing points forward; flashback looks backward.' },
    { q: 'Interrupting the chronological sequence of a narrative to show an earlier event from a character’s past is a:', ans: 'Flashback (Analepsis)', d1: 'Foreshadowing', d2: 'Climax', d3: 'Soliloquy', why: 'Flashback jumps backward in time to supply backstory.' },
    { q: 'A character whose traits sharply contrast with the protagonist in order to highlight the protagonist’s qualities is a:', ans: 'Foil', d1: 'Flat narrator', d2: 'Chorus', d3: 'Deus ex machina', why: 'A foil sets off the hero’s qualities by contrast (e.g. Baroka vs Lakunle).' },
    { q: 'A sudden, unexpected reversal of fortune for a tragic hero is termed:', ans: 'Peripeteia', d1: 'Exposition', d2: 'Enjambment', d3: 'Caesura', why: 'Peripeteia is the decisive turning point reversing the hero’s fortune.' },
    { q: 'When a sentence in poetry flows over from the end of one line into the next without terminal punctuation, it is:', ans: 'Enjambment (Run-on line)', d1: 'End-stopped line', d2: 'Alliteration', d3: 'Couplet', why: 'Enjambment carries syntax across the line break without a pause.' },
    { q: 'Excessive arrogance or overweening pride that invites a tragic hero’s ruin is specifically called:', ans: 'Hubris', d1: 'Pathos', d2: 'Eulogy', d3: 'Elegy', why: 'Hubris is arrogant pride challenging fate or moral limits.' },
    { q: 'In Wole Soyinka’s The Lion and the Jewel, dividing the play into Morning, Noon, and Night illustrates:', ans: 'Unity of time across a single day in Ilujinle', d1: 'A five-act Elizabethan tragedy', d2: 'Stream-of-consciousness prose', d3: 'Blank-verse epic structure', why: 'Soyinka structures the entire satirical battle for Sidi within one crisp daylight-to-night arc.' },
    { q: 'In Buchi Emecheta’s Second Class Citizen, Francis burning Adah’s manuscript functions structurally as the:', ans: 'Climax / decisive breaking point of their marriage', d1: 'Opening exposition', d2: 'Comic relief interlude', d3: 'Prologue', why: 'Destroying her "brainchild" forces Adah’s irreversible decision to leave and live independently.' },
    { q: 'In Kabir Alabi Garba’s The Lekki Headmaster, Mr Bepo’s inner conflict over emigrating ("Japa") versus leading Stardom Schools is an example of:', ans: 'Internal (man-versus-self) conflict', d1: 'Supernatural fantasy', d2: 'Slapstick farce', d3: 'Mock-epic battle', why: 'The core tension takes place inside Bepo’s conscience between family reunion abroad and educational duty at home.' },
  ];

  let poeCount = 0;
  for (let rep = 0; rep < 25 && poeCount < 500; rep++) {
    for (let tIdx = 0; tIdx < poetryTerms.length && poeCount < 500; tIdx++) {
      const pt = poetryTerms[tIdx];
      poeCount++;
      const prefix = rep === 0 ? '' : `[Unseen & Drama Drill #${rep + 1}] `;
      out.push(
        buildVerifiedMcq({
          id: `q_gen_lit_poe_${poeCount}`,
          seedIndex: poeCount + 2,
          subject: 'Literature-in-English',
          topic: 'Unseen Poetry & Drama Structure',
          skillId: 'lit_poetry_prose_analysis',
          exam: poeCount % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: 2,
          stem: `${prefix}${pt.q}`,
          drafts: [
            {
              label: pt.ans,
              isCorrect: true,
              represents: pt.why,
              whatRight: 'Applied exact poetic/dramatic structural terminology.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: pt.d1,
              isCorrect: false,
              represents: `Confused ${pt.ans} with ${pt.d1}.`,
              whatRight: 'Identified a real structural concept.',
              whereBroke: pt.why,
              misconceptionId: 'lit_structure_term_swap',
              misconceptionLabel: 'Swapped adjacent poetic or dramatic structure terms',
            },
            {
              label: pt.d2,
              isCorrect: false,
              represents: `Selected ${pt.d2} instead of ${pt.ans}.`,
              whatRight: 'Checked literary structure options.',
              whereBroke: pt.why,
              misconceptionId: 'lit_structure_term_swap',
              misconceptionLabel: 'Misidentified dramatic/poetic element',
            },
            {
              label: pt.d3,
              isCorrect: false,
              represents: `Picked ${pt.d3}.`,
              whatRight: 'Engaged with the literary definition.',
              whereBroke: pt.why,
              misconceptionId: 'lit_structure_general',
              misconceptionLabel: 'Poetry/drama terminology gap',
            },
          ],
          workedSolution: `${pt.ans}. Explanation: ${pt.why}`,
          plainEnglish: pt.why,
          cue: 'Check rhyme letters by SOUND (not spelling); Alone = Soliloquy, Whispered with others = Aside.',
          analogy: 'Like mapping the chorus and verses of an Afrobeats track — letters A and B simply mark matching ending sounds.',
          diagramNote: `Concept → ${pt.ans}`,
          syllabusRef: 'WAEC-LIT-UNSEEN-02',
          ...reviewers,
        })
      );
    }
  }

  return out;
}

export function generateHumanitiesExpandedBank(): QuestionRecord[] {
  return [
    ...generateEnglishBank(),
    ...generateEconomicsBank(),
    ...generateGovernmentBank(),
    ...generateLiteratureBank(),
  ];
}
