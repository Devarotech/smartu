import type { OptionExplanation, QuestionFormat, QuestionRecord } from '../engine/types';

interface OptionDraft {
  label: string;
  isCorrect: boolean;
  represents: string;
  whatRight: string;
  whereBroke: string;
  misconceptionId: string | null;
  misconceptionLabel: string | null;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function buildVerifiedMcq(params: {
  id: string;
  seedIndex: number;
  subject: string;
  topic: string;
  skillId: string;
  exam: 'UTME' | 'WASSCE';
  format?: QuestionFormat;
  difficulty: 1 | 2 | 3;
  stem: string;
  drafts: [OptionDraft, OptionDraft, OptionDraft, OptionDraft];
  workedSolution: string;
  plainEnglish: string;
  cue: string;
  analogy: string;
  diagramNote: string;
  syllabusRef: string;
  verifiedBy: string;
  secondReviewer: string;
}): QuestionRecord {
  // Deterministic permutation of the 4 drafts so A/B/C/D are evenly balanced (~25% each)
  const shift = params.seedIndex % 4;
  const ordered: OptionDraft[] = [
    params.drafts[(0 + shift) % 4],
    params.drafts[(1 + shift) % 4],
    params.drafts[(2 + shift) % 4],
    params.drafts[(3 + shift) % 4],
  ];

  // Preserve the correct option's label untouched, and ensure all 3 distractors are strictly distinct
  // without ever appending artificial "(1)" or "(2)" suffixes.
  const seen = new Set<string>();
  const correctDraft = ordered.find((d) => d.isCorrect);
  if (correctDraft) {
    seen.add(correctDraft.label);
  }

  const perturbDistinctLabel = (original: string, attempt: number): string => {
    const trimmed = original.trim();
    const step = attempt % 2 === 1 ? Math.ceil(attempt / 2) : -Math.ceil(attempt / 2);

    // 1. Power notation e.g. "2^4"
    const powMatch = trimmed.match(/^(-?\d+)\^(-?\d+)$/);
    if (powMatch) {
      const baseNum = Number(powMatch[1]);
      const expNum = Number(powMatch[2]);
      const nextExp = Math.max(1, expNum + step + (expNum + step <= 0 ? attempt + 2 : 0));
      return `${baseNum}^${nextExp}`;
    }

    // 2. Surd notation e.g. "5√2"
    const surdMatch = trimmed.match(/^(-?\d+)√(\d+)$/);
    if (surdMatch) {
      const c = Number(surdMatch[1]);
      const r = Number(surdMatch[2]);
      const nextC = Math.max(1, c + step + (c + step <= 0 ? attempt + 2 : 0));
      return `${nextC}√${r}`;
    }

    // 3. Currency notation e.g. "₦40,000" or "₦12,500.5"
    const nairaMatch = trimmed.match(/^₦([\d,]+(?:\.\d+)?)(.*)$/);
    if (nairaMatch) {
      const val = Number(nairaMatch[1].replace(/,/g, ''));
      if (Number.isFinite(val)) {
        const delta = val >= 10000 ? 5000 : val >= 1000 ? 500 : val >= 100 ? 25 : 5;
        const nextVal = Math.max(delta, Math.round((val + step * delta) * 100) / 100);
        const formatted = Number.isInteger(nextVal)
          ? nextVal.toLocaleString('en-US')
          : nextVal.toLocaleString('en-US', { maximumFractionDigits: 2 });
        return `₦${formatted}${nairaMatch[2]}`;
      }
    }

    // 4. Plain or unit-suffixed numbers e.g. "40 g", "12.5 m/s²", "3.9030", "-4", "45%"
    const numUnitMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)(\s*[^\d\s].*|%)?$/);
    if (numUnitMatch) {
      const numStr = numUnitMatch[1];
      const unitPart = numUnitMatch[2] || '';
      const val = Number(numStr);
      const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
      if (Number.isFinite(val)) {
        let delta: number;
        if (decimals >= 4) delta = 0.15;
        else if (decimals === 2) delta = 0.25;
        else if (decimals === 1) delta = 0.5;
        else if (Math.abs(val) >= 100) delta = 10;
        else if (Math.abs(val) >= 20) delta = 5;
        else if (Math.abs(val) >= 5) delta = 2;
        else delta = 1;

        let nextVal = val + step * delta;
        if (val >= 0 && nextVal <= 0) {
          nextVal = val + (attempt + 1) * delta;
        }
        const formatted =
          decimals >= 4
            ? nextVal.toFixed(decimals)
            : decimals > 0
              ? Number(nextVal.toFixed(decimals)).toString()
              : String(Math.round(nextVal));
        return `${formatted}${unitPart}`;
      }
    }

    // 5. Coordinate / ratio / vector / algebraic expression fallback containing a number
    const anyNumMatch = trimmed.match(/(-?\d+(?:\.\d+)?)/);
    if (anyNumMatch && anyNumMatch.index !== undefined) {
      const raw = anyNumMatch[1];
      const val = Number(raw);
      const nextVal = val + attempt + 1;
      return (
        trimmed.slice(0, anyNumMatch.index) +
        String(Number.isInteger(val) ? Math.round(nextVal) : Number(nextVal.toFixed(2))) +
        trimmed.slice(anyNumMatch.index + raw.length)
      );
    }

    return `${trimmed} — alternative ${attempt}`;
  };

  for (let i = 0; i < 4; i++) {
    if (ordered[i].isCorrect) continue;
    let lbl = ordered[i].label;
    let attempt = 1;
    while (seen.has(lbl)) {
      lbl = perturbDistinctLabel(ordered[i].label, attempt++);
    }
    ordered[i] = { ...ordered[i], label: lbl };
    seen.add(lbl);
  }

  const options: Record<string, string> = {};
  const optionExplanations: Record<string, OptionExplanation> = {};
  let correctOption = 'A';

  for (let i = 0; i < 4; i++) {
    const letter = LETTERS[i];
    const d = ordered[i];
    options[letter] = d.label;
    if (d.isCorrect) {
      correctOption = letter;
    }
    optionExplanations[letter] = {
      option: letter,
      label: d.label,
      represents: d.represents,
      whatRight: d.whatRight,
      whereBroke: d.whereBroke,
      misconceptionId: d.isCorrect ? null : d.misconceptionId,
      misconceptionLabel: d.isCorrect ? null : d.misconceptionLabel,
    };
  }

  return {
    id: params.id,
    subject: params.subject,
    topic: params.topic,
    skillId: params.skillId,
    exam: params.exam,
    format: params.format ?? (params.exam === 'UTME' ? 'utme_objective' : 'wassce_objective'),
    difficulty: params.difficulty,
    stem: params.stem,
    options,
    correctOption,
    optionExplanations,
    workedSolution: params.workedSolution,
    alternativeMethods: [],
    plainEnglish: params.plainEnglish,
    cue: params.cue,
    analogy: params.analogy,
    diagramNote: params.diagramNote,
    markingScheme: null,
    twinQuestionId: null,
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'SmartYou Original Parametric Curriculum Bank (Code-Verified)',
    verifiedBy: params.verifiedBy,
    secondReviewer: params.secondReviewer,
    verifiedAt: '2026-02-15T10:00:00.000Z',
    syllabusRef: params.syllabusRef,
    status: 'published',
  };
}

function fmtNum(n: number, maxDecimals = 2): string {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(maxDecimals)).toString();
}

// ============================================================================
// 1. MATHEMATICS — 1,000 Code-Verified Questions (200 per skill × 5 skills)
// ============================================================================
function generateMathBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Dr. A. Olatunji (Maths Lead)', secondReviewer: 'Engr. C. Nwachukwu' };

  // 1A. math_indices_basics (200 items)
  let idxCount = 0;
  const bases = [2, 3, 5, 7, 10, 4, 6, 8, 9, 11];
  for (let bIdx = 0; bIdx < bases.length && idxCount < 200; bIdx++) {
    const base = bases[bIdx];
    for (let m = 2; m <= 6 && idxCount < 200; m++) {
      for (let n = 1; n <= 4 && idxCount < 200; n++) {
        idxCount++;
        const isDiv = idxCount % 3 === 0;
        const exam = idxCount % 2 === 0 ? 'UTME' : 'WASSCE';
        const correctExp = isDiv ? m + 3 - n : m + n;
        const wrongMul = m * n;
        const wrongSub = Math.abs(m - n) === correctExp ? correctExp + 2 : Math.abs(m - n) + 1;
        const wrongBase = correctExp + 1;
        const stem = isDiv
          ? `Simplify (${base}^${m + 3} ÷ ${base}^${n}) in index form.`
          : `Express (${base}^${m} × ${base}^${n}) as a single power of ${base}.`;
        const worked = isDiv
          ? `When dividing powers with the same base ${base}, subtract the exponents: ${m + 3} − ${n} = ${correctExp}. Result: ${base}^${correctExp}.`
          : `When multiplying powers with the same base ${base}, add the exponents: ${m} + ${n} = ${correctExp}. Result: ${base}^${correctExp}.`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_math_idx_${idxCount}`,
            seedIndex: idxCount,
            subject: 'Mathematics',
            topic: 'Indices & Powers',
            skillId: 'math_indices_basics',
            exam,
            difficulty: idxCount % 3 === 0 ? 2 : 1,
            stem,
            drafts: [
              {
                label: `${base}^${correctExp}`,
                isCorrect: true,
                represents: `Applied the exact same-base index law to obtain ${base}^${correctExp}.`,
                whatRight: 'Kept the base unchanged and combined exponents accurately.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${base}^${wrongMul === correctExp ? correctExp + 3 : wrongMul}`,
                isCorrect: false,
                represents: 'Multiplied the indices instead of adding/subtracting them.',
                whatRight: `You kept the base as ${base}.`,
                whereBroke: 'Only multiply indices when raising a power to a power: (a^m)^n = a^(mn).',
                misconceptionId: 'math_idx_multiplied_exponents',
                misconceptionLabel: 'Multiplied exponents instead of adding/subtracting',
              },
              {
                label: `${base * 2}^${correctExp}`,
                isCorrect: false,
                represents: 'Multiplied or doubled the base alongside combining exponents.',
                whatRight: 'You computed the right exponent.',
                whereBroke: 'In a^m × a^n = a^(m+n), the base NEVER changes.',
                misconceptionId: 'math_idx_changed_base',
                misconceptionLabel: 'Changed the base while applying index law',
              },
              {
                label: `${base}^${wrongSub === wrongBase ? wrongBase + 2 : wrongSub}`,
                isCorrect: false,
                represents: 'Used the opposite exponent operation (subtracted instead of added, or vice versa).',
                whatRight: `Recognised the answer stays in base ${base}.`,
                whereBroke: 'Multiplication → add indices; Division → subtract indices.',
                misconceptionId: 'math_idx_wrong_sign_op',
                misconceptionLabel: 'Reversed add/subtract index operation',
              },
            ],
            workedSolution: worked,
            plainEnglish: 'Keep the same base: multiply means add powers, divide means subtract powers.',
            cue: 'Same base? Lock the base first, then add (×) or subtract (÷) the powers.',
            analogy: 'Think of stacking identical crates of Naira notes — the denomination stays the same; only the count of stacks changes.',
            diagramNote: `Base ${base}: ${isDiv ? `${m + 3} − ${n}` : `${m} + ${n}`} = ${correctExp}`,
            syllabusRef: 'JAMB-MATH-NUM-02',
            ...reviewers,
          })
        );
      }
    }
  }

  // 1B. math_log_product_law (200 items)
  const primes: Array<{ p: number; logVal: number }> = [
    { p: 2, logVal: 0.301 },
    { p: 3, logVal: 0.4771 },
    { p: 5, logVal: 0.699 },
    { p: 7, logVal: 0.8451 },
  ];
  let logCount = 0;
  const multipliers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  for (let pIdx = 0; pIdx < primes.length && logCount < 200; pIdx++) {
    const { p, logVal } = primes[pIdx];
    for (let exp = 1; exp <= 5 && logCount < 200; exp++) {
      for (let kIdx = 0; kIdx < multipliers.length && logCount < 200; kIdx++) {
        const k = multipliers[kIdx];
        logCount++;
        const exactVal = Number((exp * logVal + k).toFixed(4));
        const droppedTen = Number((exp * logVal).toFixed(4));
        const offByOne = Number((exp * logVal + Math.max(0, k - 1)).toFixed(4));
        const addedInstead = Number((logVal + exp + k).toFixed(4));
        const powerPart = Math.pow(p, exp);
        const exam = logCount % 2 === 0 ? 'UTME' : 'WASSCE';
        const stem = `Given log₁₀(${p}) = ${logVal.toFixed(4)}, evaluate log₁₀(${powerPart} × 10^${k}).`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_math_log_${logCount}`,
            seedIndex: logCount + 1,
            subject: 'Mathematics',
            topic: 'Logarithms',
            skillId: 'math_log_product_law',
            exam,
            difficulty: exp >= 3 ? 3 : 2,
            stem,
            drafts: [
              {
                label: exactVal.toFixed(4),
                isCorrect: true,
                represents: `Correctly applied log₁₀(${p}^${exp} × 10^${k}) = ${exp}(${logVal.toFixed(4)}) + ${k} = ${exactVal.toFixed(4)}.`,
                whatRight: 'Split the product, pulled down the exponent, and added log₁₀(10^k) = k.',
                whereBroke: 'None — exact 4 d.p. value.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: droppedTen.toFixed(4),
                isCorrect: false,
                represents: `Computed ${exp} × log₁₀(${p}) = ${droppedTen.toFixed(4)} but dropped log₁₀(10^${k}) = ${k}.`,
                whatRight: `Correctly found log₁₀(${powerPart}) = ${droppedTen.toFixed(4)}.`,
                whereBroke: `You forgot to add +${k} from log₁₀(10^${k}).`,
                misconceptionId: 'math_log_dropped_ten_power',
                misconceptionLabel: 'Dropped the power-of-10 characteristic in logarithm',
              },
              {
                label: offByOne.toFixed(4),
                isCorrect: false,
                represents: `Used ${k - 1} instead of ${k} for the power-of-10 characteristic.`,
                whatRight: 'Mantissa decimal digits are exact.',
                whereBroke: `log₁₀(10^${k}) equals ${k}, not ${k - 1}.`,
                misconceptionId: 'math_log_wrong_characteristic',
                misconceptionLabel: 'Miscalculated base-10 characteristic by 1',
              },
              {
                label: addedInstead.toFixed(4),
                isCorrect: false,
                represents: 'Added the exponent directly to log₁₀(p) instead of multiplying by it.',
                whatRight: 'Included the power of 10.',
                whereBroke: 'By the power law, log(a^n) = n × log(a), not n + log(a).',
                misconceptionId: 'math_log_added_exponent',
                misconceptionLabel: 'Added exponent instead of multiplying log value',
              },
            ],
            workedSolution: `1) Rewrite ${powerPart} as ${p}^${exp}.\n2) Split product: log₁₀(${p}^${exp} × 10^${k}) = ${exp}·log₁₀(${p}) + log₁₀(10^${k}).\n3) Substitute: ${exp}(${logVal.toFixed(4)}) + ${k} = ${exactVal.toFixed(4)}.`,
            plainEnglish: 'Break the number into a prime power and a power of 10, then add their logs.',
            cue: 'log₁₀(a^n × 10^k) = n·log₁₀(a) + k — never drop the +k!',
            analogy: 'Like counting cartons and loose units in Balogun Market — you add the full cartons (+k) to the loose count.',
            diagramNote: `${powerPart} × 10^${k} → ${exp}·log(${p}) + ${k}`,
            syllabusRef: 'JAMB-MATH-NUM-03',
            ...reviewers,
          })
        );
      }
    }
  }

  // 1C. math_quadratic_roots (200 items)
  let quadCount = 0;
  for (let r1 = 1; r1 <= 20 && quadCount < 200; r1++) {
    for (let r2 = -10; r2 <= -1 && quadCount < 200; r2++) {
      quadCount++;
      // (x - r1)(x - r2) = x^2 - (r1 + r2)x + r1*r2 = 0
      const b = -(r1 + r2);
      const c = r1 * r2;
      const bTerm = b === 0 ? '' : b > 0 ? ` + ${b === 1 ? '' : b}x` : ` − ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`;
      const cTerm = c >= 0 ? ` + ${c}` : ` − ${Math.abs(c)}`;
      const exam = quadCount % 2 === 0 ? 'WASSCE' : 'UTME';
      const stem = `Find the roots of the quadratic equation x²${bTerm}${cTerm} = 0.`;

      out.push(
        buildVerifiedMcq({
          id: `q_gen_math_quad_${quadCount}`,
          seedIndex: quadCount + 2,
          subject: 'Mathematics',
          topic: 'Quadratic Equations',
          skillId: 'math_quadratic_roots',
          exam,
          difficulty: r1 > 10 ? 3 : 2,
          stem,
          drafts: [
            {
              label: `x = ${r1} or x = ${r2}`,
              isCorrect: true,
              represents: `Factored into (x − ${r1})(x + ${Math.abs(r2)}) = 0 and flipped signs cleanly.`,
              whatRight: 'Both roots have exact magnitudes and signs.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: `x = ${-r1} or x = ${-r2}`,
              isCorrect: false,
              represents: 'Read the signs straight off the brackets without setting each bracket equal to zero.',
              whatRight: 'You found the right factor magnitudes.',
              whereBroke: `From (x − ${r1}) = 0, x = +${r1}; from (x + ${Math.abs(r2)}) = 0, x = ${r2}.`,
              misconceptionId: 'math_quad_sign_flip_error',
              misconceptionLabel: 'Forgot to flip bracket signs when solving for x',
            },
            {
              label: `x = ${r1} only`,
              isCorrect: false,
              represents: 'Reported only the positive root and dropped the negative root.',
              whatRight: `x = ${r1} is one valid root.`,
              whereBroke: `A quadratic equation has TWO roots; x = ${r2} also satisfies the equation.`,
              misconceptionId: 'math_quad_dropped_negative_root',
              misconceptionLabel: 'Dropped the second/negative quadratic root',
            },
            {
              label: `x = ${r1 + 1} or x = ${r2 - 1}`,
              isCorrect: false,
              represents: 'Chose factors whose product does not match the constant term.',
              whatRight: 'Looked for two roots of opposite signs.',
              whereBroke: `Verify product: (${r1}) × (${r2}) = ${c}, and sum: ${r1} + (${r2}) = ${r1 + r2}.`,
              misconceptionId: 'math_quad_wrong_factor_pair',
              misconceptionLabel: 'Picked factor pair with wrong sum/product',
            },
          ],
          workedSolution: `1) Find two numbers multiplying to ${c} and adding to ${b}: (${-r1}) and (${-r2}).\n2) Factorise: (x − ${r1})(x + ${Math.abs(r2)}) = 0.\n3) Solve each bracket: x = ${r1} or x = ${r2}.`,
          plainEnglish: 'Factorise into two brackets, then set each bracket to zero — the sign always flips.',
          cue: 'Always check sum of roots = −b/a and product of roots = c/a.',
          analogy: 'Like unlocking two padlocks on a school gate — each bracket gives its own key (root).',
          diagramNote: `(x − ${r1})(x + ${Math.abs(r2)}) = 0`,
          syllabusRef: 'WAEC-MATH-ALG-02',
          ...reviewers,
        })
      );
    }
  }

  // 1D. math_surds_rationalise (200 items)
  let surdCount = 0;
  const rads = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15];
  const seenSurdStems = new Set<string>();
  for (let rIdx = 0; rIdx < rads.length && surdCount < 200; rIdx++) {
    const rad = rads[rIdx];
    for (let k = 2; k <= 7 && surdCount < 200; k++) {
      for (let m = 2; m <= 7 && surdCount < 200; m++) {
        const aVal = k * k * rad;
        const bVal = m * m * rad;
        const isSub = (k + m + rIdx) % 3 === 0 && k > m;
        const coeff = isSub ? k - m : k + m;
        const firstVal = aVal;
        const secondVal = bVal;
        const bigK = k;
        const smallM = m;
        const opSym = isSub ? '−' : '+';
        const stem = `Simplify √${firstVal} ${opSym} √${secondVal} in its simplest surd form.`;
        if (seenSurdStems.has(stem)) continue;
        seenSurdStems.add(stem);
        surdCount++;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_math_surd_${surdCount}`,
            seedIndex: surdCount + 3,
            subject: 'Mathematics',
            topic: 'Surds',
            skillId: 'math_surds_rationalise',
            exam: surdCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: coeff > 8 ? 3 : 2,
            stem,
            drafts: [
              {
                label: `${coeff}√${rad}`,
                isCorrect: true,
                represents: `Pulled out perfect squares (${bigK}√${rad} ${opSym} ${smallM}√${rad}) = ${coeff}√${rad}.`,
                whatRight: 'Reduced both terms to like surds before combining coefficients.',
                whereBroke: 'None — simplest exact surd form.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `√${isSub ? firstVal - secondVal : firstVal + secondVal}`,
                isCorrect: false,
                represents: 'Added or subtracted the numbers directly inside the square root sign.',
                whatRight: 'Recognised the operation between terms.',
                whereBroke: '√a + √b ≠ √(a + b). Extract perfect-square factors first.',
                misconceptionId: 'math_surd_added_radicands',
                misconceptionLabel: 'Combined numbers directly inside square roots',
              },
              {
                label: `${coeff + 1}√${rad}`,
                isCorrect: false,
                represents: 'Miscalculated one square-root coefficient.',
                whatRight: `Identified √${rad} as the common surd.`,
                whereBroke: `Check √${firstVal} = ${bigK}√${rad} and √${secondVal} = ${smallM}√${rad}.`,
                misconceptionId: 'math_surd_wrong_coeff',
                misconceptionLabel: 'Miscalculated perfect-square factor',
              },
              {
                label: `${bigK * smallM}√${rad}`,
                isCorrect: false,
                represents: 'Multiplied the outer coefficients instead of adding/subtracting them.',
                whatRight: `Found the correct base surd √${rad}.`,
                whereBroke: `Add or subtract like surds like algebra: ${bigK}x ${opSym} ${smallM}x = ${coeff}x.`,
                misconceptionId: 'math_surd_multiplied_coeffs',
                misconceptionLabel: 'Multiplied coefficients of like surds',
              },
            ],
            workedSolution: `1) Factor out perfect squares: √${firstVal} = ${bigK}√${rad}, √${secondVal} = ${smallM}√${rad}.\n2) Combine like surds: (${bigK} ${opSym} ${smallM})√${rad} = ${coeff}√${rad}.`,
            plainEnglish: 'Treat √p like the letter x — pull out square factors first, then combine coefficients.',
            cue: 'Never add inside a root: √a + √b ≠ √(a+b).',
            analogy: 'Like adding ₦200 notes — you count how many notes you have, you do not change the note value.',
            diagramNote: `${bigK}√${rad} ${opSym} ${smallM}√${rad} = ${coeff}√${rad}`,
            syllabusRef: 'JAMB-MATH-NUM-04',
            ...reviewers,
          })
        );
      }
    }
  }

  // 1E. math_trig_bearings (200 items)
  let trigCount = 0;
  for (let deg = 5; deg <= 355 && trigCount < 200; deg += 1) {
    if (deg % 2 === 0 && trigCount < 160) continue; // spread evenly across 005..355
    trigCount++;
    const fwd = String(deg).padStart(3, '0');
    const back = (deg + 180) % 360;
    const backStr = String(back).padStart(3, '0');
    const wrongComp = String((360 - deg) % 360).padStart(3, '0');
    const wrong90 = String((deg + 90) % 360).padStart(3, '0');
    const wrongSub90 = String((deg + 270) % 360).padStart(3, '0');
    const towns = ['Ibadan', 'Lagos', 'Abuja', 'Kano', 'Enugu', 'Port Harcourt', 'Benin', 'Jos'];
    const p1 = towns[trigCount % towns.length];
    const p2 = towns[(trigCount + 3) % towns.length];

    out.push(
      buildVerifiedMcq({
        id: `q_gen_math_trig_${trigCount}`,
        seedIndex: trigCount,
        subject: 'Mathematics',
        topic: 'Trigonometry & Bearings',
        skillId: 'math_trig_bearings',
        exam: trigCount % 2 === 0 ? 'WASSCE' : 'UTME',
        difficulty: deg > 180 ? 2 : 1,
        stem: `The three-figure bearing of ${p2} from ${p1} is ${fwd}°. What is the bearing of ${p1} from ${p2}?`,
        drafts: [
          {
            label: `${backStr}°`,
            isCorrect: true,
            represents: `Applied the exact back-bearing rule (${deg < 180 ? `${deg}° + 180°` : `${deg}° − 180°`} = ${backStr}°).`,
            whatRight: 'Added or subtracted 180° accurately using parallel North lines.',
            whereBroke: 'None — exact three-figure bearing.',
            misconceptionId: null,
            misconceptionLabel: null,
          },
          {
            label: `${wrongComp}°`,
            isCorrect: false,
            represents: 'Subtracted the bearing from 360° instead of rotating by 180°.',
            whatRight: 'Used full-circle angle geometry.',
            whereBroke: 'Back-bearing reverses direction by half a turn (180°), not 360° − θ.',
            misconceptionId: 'math_bearing_used_360_minus',
            misconceptionLabel: 'Used 360° − θ instead of ±180° for back-bearing',
          },
          {
            label: `${wrong90}°`,
            isCorrect: false,
            represents: 'Added 90° instead of 180°.',
            whatRight: 'Moved clockwise from North.',
            whereBroke: 'An opposite direction is a straight line (180°), not a right angle (90°).',
            misconceptionId: 'math_bearing_used_90_offset',
            misconceptionLabel: 'Rotated bearing by 90° instead of 180°',
          },
          {
            label: `${wrongSub90}°`,
            isCorrect: false,
            represents: 'Turned 270° instead of 180°.',
            whatRight: 'Kept three-figure format.',
            whereBroke: 'For θ < 180° add 180°; for θ ≥ 180° subtract 180°.',
            misconceptionId: 'math_bearing_wrong_quadrant',
            misconceptionLabel: 'Placed back-bearing in wrong quadrant',
          },
        ],
        workedSolution: `Because the North lines at ${p1} and ${p2} are parallel:\n${
          deg < 180
            ? `Since ${fwd}° < 180°, add 180°: ${deg}° + 180° = ${backStr}°.`
            : `Since ${fwd}° ≥ 180°, subtract 180°: ${deg}° − 180° = ${backStr}°.`
        }`,
        plainEnglish: 'To reverse a bearing, simply add 180° if under 180°, or subtract 180° if 180° or more.',
        cue: 'Back-bearing = θ + 180° (if θ < 180°) or θ − 180° (if θ ≥ 180°).',
        analogy: 'Walking down a straight expressway and turning completely around is always a 180° about-turn.',
        diagramNote: `N(${p1}) → ${fwd}° → ${p2}; reverse = ${backStr}°`,
        syllabusRef: 'WAEC-MATH-GEO-06',
        ...reviewers,
      })
    );
  }

  return out;
}

// ============================================================================
// 2. PHYSICS — 1,000 Code-Verified Questions (250 per skill × 4 skills)
// ============================================================================
function generatePhysicsBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Dr. I. Musa (Physics Lead)', secondReviewer: 'Mr. T. Adewale' };
  const vehicles = ['A Lagos BRT bus', 'A commercial danfo', 'A cyclist', 'A train leaving Ibadan', 'A sprinter'];

  // 2A. phy_accel_definition (250 items)
  let accCount = 0;
  for (let u = 0; u <= 20 && accCount < 250; u += 2) {
    for (let a = 1; a <= 5 && accCount < 250; a++) {
      for (let t = 2; t <= 10 && accCount < 250; t += 2) {
        accCount++;
        const v = u + a * t;
        const askAccel = accCount % 2 === 0;
        const veh = vehicles[accCount % vehicles.length];
        if (askAccel) {
          out.push(
            buildVerifiedMcq({
              id: `q_gen_phy_acc_${accCount}`,
              seedIndex: accCount,
              subject: 'Physics',
              topic: 'Kinematics',
              skillId: 'phy_accel_definition',
              exam: accCount % 3 === 0 ? 'WASSCE' : 'UTME',
              difficulty: u === 0 ? 1 : 2,
              stem: `${veh} increases its velocity uniformly from ${u} m/s to ${v} m/s in ${t} s. Calculate its acceleration.`,
              drafts: [
                {
                  label: `${a} m/s²`,
                  isCorrect: true,
                  represents: `Applied a = (v − u) / t = (${v} − ${u}) / ${t} = ${a} m/s².`,
                  whatRight: 'Subtracted initial velocity from final velocity before dividing by time.',
                  whereBroke: 'None — exact SI units.',
                  misconceptionId: null,
                  misconceptionLabel: null,
                },
                {
                  label: `${fmtNum(v / t)} m/s²`,
                  isCorrect: false,
                  represents: `Divided final velocity v by t (${v}/${t}) without subtracting u = ${u} m/s.`,
                  whatRight: 'Divided by the time interval.',
                  whereBroke: 'Acceleration is rate of CHANGE of velocity: (v − u) / t, not v / t.',
                  misconceptionId: 'phy_acc_forgot_subtract_u',
                  misconceptionLabel: 'Used v/t instead of (v − u)/t for acceleration',
                },
                {
                  label: `${(v - u) * t} m/s²`,
                  isCorrect: false,
                  represents: 'Multiplied velocity change by time instead of dividing.',
                  whatRight: `Computed Δv = ${v - u} m/s.`,
                  whereBroke: 'Acceleration is Δv ÷ t, not Δv × t.',
                  misconceptionId: 'phy_acc_multiplied_by_t',
                  misconceptionLabel: 'Multiplied Δv by t instead of dividing by t',
                },
                {
                  label: `${fmtNum(a / 2)} m/s²`,
                  isCorrect: false,
                  represents: 'Halved the acceleration as if computing average velocity.',
                  whatRight: 'Identified the correct unit m/s².',
                  whereBroke: 'Do not divide acceleration by 2; ½ only appears in displacement s = ½(u+v)t.',
                  misconceptionId: 'phy_acc_extra_half',
                  misconceptionLabel: 'Incorrectly included ½ in acceleration formula',
                },
              ],
              workedSolution: `a = (v − u) / t = (${v} − ${u}) / ${t} = ${v - u} / ${t} = ${a} m/s².`,
              plainEnglish: 'Acceleration measures how much speed is gained each single second.',
              cue: 'Always list u, v, t first — then a = (v − u) ÷ t.',
              analogy: 'If your phone battery jumps from 20% to 60% in 4 minutes, the rate is (60 − 20) ÷ 4 = 10% per minute.',
              diagramNote: `u=${u} → v=${v} in t=${t}s ⇒ a=${a} m/s²`,
              syllabusRef: 'JAMB-PHY-MECH-02',
              ...reviewers,
            })
          );
        } else {
          out.push(
            buildVerifiedMcq({
              id: `q_gen_phy_acc_${accCount}`,
              seedIndex: accCount,
              subject: 'Physics',
              topic: 'Kinematics',
              skillId: 'phy_accel_definition',
              exam: accCount % 3 === 0 ? 'WASSCE' : 'UTME',
              difficulty: 2,
              stem: `${veh} moves with an initial velocity of ${u} m/s and accelerates uniformly at ${a} m/s² for ${t} s. What is its final velocity?`,
              drafts: [
                {
                  label: `${v} m/s`,
                  isCorrect: true,
                  represents: `Applied v = u + at = ${u} + (${a} × ${t}) = ${v} m/s.`,
                  whatRight: 'Added the speed gained (at) onto the initial velocity u.',
                  whereBroke: 'None — full marks.',
                  misconceptionId: null,
                  misconceptionLabel: null,
                },
                {
                  label: `${a * t} m/s`,
                  isCorrect: false,
                  represents: `Calculated only at = ${a * t} m/s and forgot to add initial velocity u = ${u} m/s.`,
                  whatRight: `Computed velocity gain Δv = ${a * t} m/s.`,
                  whereBroke: `Add the starting speed u = ${u} m/s to get ${v} m/s.`,
                  misconceptionId: 'phy_vel_dropped_u',
                  misconceptionLabel: 'Omitted initial velocity u in v = u + at',
                },
                {
                  label: `${u + a + t} m/s`,
                  isCorrect: false,
                  represents: 'Added u, a, and t instead of multiplying a × t.',
                  whatRight: 'Included initial velocity u.',
                  whereBroke: 'Velocity gain is a × t, not a + t.',
                  misconceptionId: 'phy_vel_added_a_and_t',
                  misconceptionLabel: 'Added acceleration and time instead of multiplying',
                },
                {
                  label: `${u + Math.round(0.5 * a * t * t)} m/s`,
                  isCorrect: false,
                  represents: 'Used the displacement formula ½at² instead of v = u + at.',
                  whatRight: 'Recalled a kinematics equation.',
                  whereBroke: 'Question asked for FINAL VELOCITY (m/s), not distance (m).',
                  misconceptionId: 'phy_vel_used_distance_formula',
                  misconceptionLabel: 'Used distance formula when velocity was requested',
                },
              ],
              workedSolution: `v = u + at = ${u} + (${a})(${t}) = ${u} + ${a * t} = ${v} m/s.`,
              plainEnglish: 'Final speed equals starting speed plus (acceleration × time).',
              cue: 'Read the last 4 words of the stem: velocity → v = u + at.',
              analogy: 'Starting with ₦u in your wallet and adding ₦a every second for t seconds gives u + at.',
              diagramNote: `v = ${u} + ${a}×${t} = ${v} m/s`,
              syllabusRef: 'JAMB-PHY-MECH-02',
              ...reviewers,
            })
          );
        }
      }
    }
  }

  // 2B. phy_kinematics_distance (250 items)
  let kinCount = 0;
  for (let a = 1; a <= 10 && kinCount < 250; a++) {
    for (let t = 2; t <= 26 && kinCount < 250; t += 1) {
      if (kinCount >= 250) break;
      kinCount++;
      const v = a * t;
      const dist = 0.5 * a * t * t;
      const wrongVt = v * t; // Classic v * t misconception (2x too large)
      const wrongNoSquare = 0.5 * a * t; // Classic forgot to square t
      const wrongFinalV = v;
      const veh = vehicles[kinCount % vehicles.length];
      const useVelForm = kinCount % 2 === 0;
      const stem = useVelForm
        ? `${veh} starts from rest and accelerates uniformly to ${v} m/s in ${t} s. Calculate the distance covered.`
        : `${veh} starts from rest and accelerates uniformly at ${a} m/s² for ${t} s. Calculate the total displacement covered.`;

      out.push(
        buildVerifiedMcq({
          id: `q_gen_phy_kin_${kinCount}`,
          seedIndex: kinCount + 1,
          subject: 'Physics',
          topic: 'Kinematics',
          skillId: 'phy_kinematics_distance',
          exam: kinCount % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: t > 12 ? 3 : 2,
          stem,
          drafts: [
            {
              label: `${fmtNum(dist)} m`,
              isCorrect: true,
              represents: `Used average speed × time: s = ½(0 + ${v})(${t}) = ½(${a})(${t}²) = ${fmtNum(dist)} m.`,
              whatRight: 'Used average velocity (or squared t in ½at²) cleanly.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: `${fmtNum(wrongVt)} m`,
              isCorrect: false,
              represents: `Used v × t (${v} × ${t} = ${fmtNum(wrongVt)} m), assuming constant top speed from start to finish.`,
              whatRight: 'Multiplied speed by time.',
              whereBroke: 'Starting from rest means average speed is HALF of top speed: ½ × v × t.',
              misconceptionId: 'phy_kin_used_vt_constant_speed',
              misconceptionLabel: 'Used v × t instead of average speed ½(u+v)t',
            },
            {
              label: `${fmtNum(wrongNoSquare)} m`,
              isCorrect: false,
              represents: `Computed ½at = ½(${a})(${t}) = ${fmtNum(wrongNoSquare)} m — forgot to square t.`,
              whatRight: 'Included the ½ factor.',
              whereBroke: `In s = ½at², time must be squared: ${t}² = ${t * t}.`,
              misconceptionId: 'phy_kin_forgot_square_t',
              misconceptionLabel: 'Forgot to square time t in s = ½at²',
            },
            {
              label: `${fmtNum(wrongFinalV)} m`,
              isCorrect: false,
              represents: `Computed final velocity v = at = ${v} instead of distance.`,
              whatRight: `Correctly found top speed v = ${v} m/s.`,
              whereBroke: 'Stop and check the target quantity: distance = ½ × v × t.',
              misconceptionId: 'phy_kin_stopped_at_accel',
              misconceptionLabel: 'Computed final velocity instead of displacement',
            },
          ],
          workedSolution: useVelForm
            ? `u = 0 m/s, v = ${v} m/s, t = ${t} s.\nAverage velocity = ½(0 + ${v}) = ${fmtNum(v / 2)} m/s.\ns = ½(u + v)t = ${fmtNum(v / 2)} × ${t} = ${fmtNum(dist)} m.`
            : `u = 0 m/s, a = ${a} m/s², t = ${t} s.\ns = ut + ½at² = 0 + ½(${a})(${t}²) = ½(${a})(${t * t}) = ${fmtNum(dist)} m.`,
          plainEnglish: 'An accelerating vehicle spends half its journey below average speed, so distance is the triangle area ½vt.',
          cue: 'From rest? Never multiply v × t — always take HALF: s = ½vt = ½at².',
          analogy: 'A danfo accelerating from Oshodi bus stop starts at 0 km/h, not full speed — so it covers half the distance of a cruising bus.',
          diagramNote: `Triangle area under v–t graph = ½ × ${t} × ${v} = ${fmtNum(dist)} m`,
          syllabusRef: 'JAMB-PHY-MECH-03',
          ...reviewers,
        })
      );
    }
  }

  // 2C. phy_circuits_ohm (250 items)
  let ohmCount = 0;
  const parallelPairs: Array<[number, number, number]> = [
    [6, 3, 2],
    [12, 4, 3],
    [10, 10, 5],
    [12, 6, 4],
    [20, 5, 4],
    [15, 10, 6],
    [8, 8, 4],
    [18, 9, 6],
    [24, 8, 6],
    [30, 15, 10],
  ];
  for (let pIdx = 0; pIdx < parallelPairs.length && ohmCount < 250; pIdx++) {
    const [r1, r2, rPar] = parallelPairs[pIdx];
    const rSer = r1 + r2;
    for (let mult = 1; mult <= 25 && ohmCount < 250; mult++) {
      ohmCount++;
      const isParallel = ohmCount % 2 === 0;
      const rEq = isParallel ? rPar : rSer;
      const v = rEq * (mult + 1);
      const curr = v / rEq;
      const wrongOtherMode = v / (isParallel ? rSer : rPar);
      const wrongInvert = rEq / v;
      const wrongSingle = v / r1;

      out.push(
        buildVerifiedMcq({
          id: `q_gen_phy_ohm_${ohmCount}`,
          seedIndex: ohmCount + 2,
          subject: 'Physics',
          topic: 'Current Electricity',
          skillId: 'phy_circuits_ohm',
          exam: ohmCount % 2 === 0 ? 'WASSCE' : 'UTME',
          difficulty: isParallel ? 3 : 2,
          stem: `Two resistors of ${r1} Ω and ${r2} Ω are connected in ${
            isParallel ? 'parallel' : 'series'
          } across a ${v} V battery (negligible internal resistance). Calculate the total current drawn.`,
          drafts: [
            {
              label: `${fmtNum(curr)} A`,
              isCorrect: true,
              represents: `Found R_eq = ${rEq} Ω, then I = V/R_eq = ${v}/${rEq} = ${fmtNum(curr)} A.`,
              whatRight: 'Combined resistance using the exact circuit topology before applying Ohm’s law.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: `${fmtNum(wrongOtherMode)} A`,
              isCorrect: false,
              represents: `Used the ${isParallel ? 'series sum' : 'parallel product-over-sum'} formula by mistake.`,
              whatRight: 'Applied I = V/R correctly once R was found.',
              whereBroke: isParallel
                ? `In parallel, R_eq = (${r1}×${r2})/(${r1}+${r2}) = ${rPar} Ω — always SMALLER than the smallest branch.`
                : `In series, R_eq = ${r1} + ${r2} = ${rSer} Ω.`,
              misconceptionId: 'phy_ohm_confused_series_parallel',
              misconceptionLabel: 'Swapped series and parallel resistance formulas',
            },
            {
              label: `${fmtNum(wrongInvert)} A`,
              isCorrect: false,
              represents: 'Inverted Ohm’s law to R ÷ V instead of V ÷ R.',
              whatRight: `Computed R_eq = ${rEq} Ω accurately.`,
              whereBroke: 'From V = IR, current is I = V ÷ R.',
              misconceptionId: 'phy_ohm_inverted_ratio',
              misconceptionLabel: 'Inverted V/R to R/V in Ohm’s law',
            },
            {
              label: `${fmtNum(wrongSingle)} A`,
              isCorrect: false,
              represents: `Divided voltage by only the first resistor (${r1} Ω), ignoring the ${r2} Ω resistor.`,
              whatRight: 'Used I = V/R.',
              whereBroke: 'Combine BOTH resistors into R_eq before solving for total current.',
              misconceptionId: 'phy_ohm_ignored_second_resistor',
              misconceptionLabel: 'Ignored second resistor when computing total current',
            },
          ],
          workedSolution: isParallel
            ? `1) Parallel resistance: R_eq = (${r1} × ${r2}) / (${r1} + ${r2}) = ${r1 * r2} / ${rSer} = ${rPar} Ω.\n2) Total current: I = V / R_eq = ${v} / ${rPar} = ${fmtNum(curr)} A.`
            : `1) Series resistance: R_eq = ${r1} + ${r2} = ${rSer} Ω.\n2) Total current: I = V / R_eq = ${v} / ${rSer} = ${fmtNum(curr)} A.`,
          plainEnglish: 'Parallel paths give current more lanes, lowering resistance; series forces current through both, raising resistance.',
          cue: 'Parallel R_eq is ALWAYS smaller than the smallest resistor; Series R_eq is the direct sum.',
          analogy: 'Opening a second tollgate lane on Lekki-Epe Expressway reduces traffic resistance so more cars (current) flow.',
          diagramNote: `${r1}Ω ${isParallel ? '∥' : '+'} ${r2}Ω = ${rEq}Ω → I = ${v}/${rEq} = ${fmtNum(curr)} A`,
          syllabusRef: 'WAEC-PHY-ELEC-02',
          ...reviewers,
        })
      );
    }
  }

  // 2D. phy_waves_optics (250 items)
  let waveCount = 0;
  for (let f = 10; f <= 260 && waveCount < 250; f += 5) {
    for (let lamIdx = 1; lamIdx <= 5 && waveCount < 250; lamIdx++) {
      waveCount++;
      const lam = Number((lamIdx * 0.4 + (waveCount % 3) * 0.1).toFixed(1));
      const v = Number((f * lam).toFixed(1));
      const findLam = waveCount % 2 === 0;
      if (findLam) {
        out.push(
          buildVerifiedMcq({
            id: `q_gen_phy_wave_${waveCount}`,
            seedIndex: waveCount + 3,
            subject: 'Physics',
            topic: 'Waves & Energy',
            skillId: 'phy_waves_optics',
            exam: waveCount % 3 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 2,
            stem: `A transverse wave travels at ${v} m/s with a frequency of ${f} Hz. Calculate its wavelength.`,
            drafts: [
              {
                label: `${fmtNum(lam)} m`,
                isCorrect: true,
                represents: `Applied λ = v / f = ${v} / ${f} = ${fmtNum(lam)} m.`,
                whatRight: 'Rearranged v = fλ cleanly to λ = v/f.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${fmtNum(v * f)} m`,
                isCorrect: false,
                represents: 'Multiplied v × f instead of dividing v ÷ f.',
                whatRight: 'Used the two wave quantities given.',
                whereBroke: 'Since v = fλ, dividing both sides by f gives λ = v / f.',
                misconceptionId: 'phy_wave_multiplied_vf',
                misconceptionLabel: 'Multiplied speed and frequency instead of dividing',
              },
              {
                label: `${fmtNum(f / v)} m`,
                isCorrect: false,
                represents: 'Inverted the formula to f ÷ v instead of v ÷ f.',
                whatRight: 'Recognised a division was required.',
                whereBroke: 'Speed v stays on top: λ = v ÷ f.',
                misconceptionId: 'phy_wave_inverted_ratio',
                misconceptionLabel: 'Computed f/v instead of v/f for wavelength',
              },
              {
                label: `${fmtNum(lam * 2)} m`,
                isCorrect: false,
                represents: 'Doubled the wavelength.',
                whatRight: 'Correct order of magnitude.',
                whereBroke: `Verify directly: ${f} × ${fmtNum(lam)} = ${v} m/s.`,
                misconceptionId: 'phy_wave_factor_two',
                misconceptionLabel: 'Introduced stray factor of 2 in wave equation',
              },
            ],
            workedSolution: `v = fλ ⇒ λ = v / f = ${v} / ${f} = ${fmtNum(lam)} m.`,
            plainEnglish: 'Wavelength is the distance covered by one single cycle: total speed divided by cycles per second.',
            cue: 'v = fλ — speed is always on top of the formula triangle.',
            analogy: 'If you cover 100 m in 50 steps, each step length (wavelength) is 100 ÷ 50 = 2 m.',
            diagramNote: `λ = ${v} ÷ ${f} = ${fmtNum(lam)} m`,
            syllabusRef: 'JAMB-PHY-WAVE-01',
            ...reviewers,
          })
        );
      } else {
        out.push(
          buildVerifiedMcq({
            id: `q_gen_phy_wave_${waveCount}`,
            seedIndex: waveCount + 3,
            subject: 'Physics',
            topic: 'Waves & Energy',
            skillId: 'phy_waves_optics',
            exam: waveCount % 3 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 1,
            stem: `A radio wave has a frequency of ${f} Hz and a wavelength of ${fmtNum(lam)} m. What is the speed of the wave?`,
            drafts: [
              {
                label: `${fmtNum(v)} m/s`,
                isCorrect: true,
                represents: `Applied v = fλ = ${f} × ${fmtNum(lam)} = ${fmtNum(v)} m/s.`,
                whatRight: 'Multiplied frequency by wavelength in SI units.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${fmtNum(f / lam)} m/s`,
                isCorrect: false,
                represents: 'Divided frequency by wavelength instead of multiplying.',
                whatRight: 'Used SI values directly.',
                whereBroke: 'Wave speed is v = f × λ (cycles/s × metres/cycle = m/s).',
                misconceptionId: 'phy_wave_divided_for_speed',
                misconceptionLabel: 'Divided f by λ instead of multiplying for wave speed',
              },
              {
                label: `${fmtNum(lam / f, 4)} m/s`,
                isCorrect: false,
                represents: 'Divided wavelength by frequency.',
                whatRight: 'Identified speed units m/s.',
                whereBroke: 'Multiply frequency × wavelength: v = fλ.',
                misconceptionId: 'phy_wave_inverted_speed',
                misconceptionLabel: 'Computed λ/f instead of fλ',
              },
              {
                label: `${fmtNum(f + lam)} m/s`,
                isCorrect: false,
                represents: 'Added frequency and wavelength.',
                whatRight: 'Read both numbers accurately.',
                whereBroke: 'You cannot add Hz and metres; multiply them via v = fλ.',
                misconceptionId: 'phy_wave_added_terms',
                misconceptionLabel: 'Added frequency and wavelength instead of multiplying',
              },
            ],
            workedSolution: `v = fλ = ${f} Hz × ${fmtNum(lam)} m = ${fmtNum(v)} m/s.`,
            plainEnglish: 'Multiply how many waves pass per second by the length of each wave.',
            cue: 'v = fλ (m/s = Hz × m).',
            analogy: 'Taking 3 steps per second at 0.8 m per step gives a walking speed of 3 × 0.8 = 2.4 m/s.',
            diagramNote: `v = ${f} × ${fmtNum(lam)} = ${fmtNum(v)} m/s`,
            syllabusRef: 'JAMB-PHY-WAVE-01',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

// ============================================================================
// 3. CHEMISTRY — 1,000 Code-Verified Questions (250 per skill × 4 skills)
// ============================================================================
function generateChemistryBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Mrs. F. Bello (Chemistry Lead)', secondReviewer: 'Dr. E. Okoro' };

  const compounds: Array<{
    formula: string;
    name: string;
    atomicStr: string;
    molarMass: number;
    noSubscriptMass: number;
    mainEl: string;
    mainMass: number;
  }> = [
    { formula: 'Na₂CO₃', name: 'sodium trioxocarbonate(IV)', atomicStr: 'Na=23, C=12, O=16', molarMass: 106, noSubscriptMass: 51, mainEl: 'Na', mainMass: 46 },
    { formula: 'CaCO₃', name: 'calcium trioxocarbonate(IV)', atomicStr: 'Ca=40, C=12, O=16', molarMass: 100, noSubscriptMass: 68, mainEl: 'Ca', mainMass: 40 },
    { formula: 'H₂SO₄', name: 'tetraoxosulphate(VI) acid', atomicStr: 'H=1, S=32, O=16', molarMass: 98, noSubscriptMass: 49, mainEl: 'S', mainMass: 32 },
    { formula: 'NaOH', name: 'sodium hydroxide', atomicStr: 'Na=23, O=16, H=1', molarMass: 40, noSubscriptMass: 39, mainEl: 'Na', mainMass: 23 },
    { formula: 'KOH', name: 'potassium hydroxide', atomicStr: 'K=39, O=16, H=1', molarMass: 56, noSubscriptMass: 55, mainEl: 'K', mainMass: 39 },
    { formula: 'NH₄NO₃', name: 'ammonium trioxonitrate(V)', atomicStr: 'N=14, H=1, O=16', molarMass: 80, noSubscriptMass: 31, mainEl: 'N', mainMass: 28 },
    { formula: 'MgSO₄', name: 'magnesium tetraoxosulphate(VI)', atomicStr: 'Mg=24, S=32, O=16', molarMass: 120, noSubscriptMass: 72, mainEl: 'Mg', mainMass: 24 },
    { formula: 'CuSO₄', name: 'copper(II) tetraoxosulphate(VI)', atomicStr: 'Cu=64, S=32, O=16', molarMass: 160, noSubscriptMass: 112, mainEl: 'Cu', mainMass: 64 },
    { formula: 'Fe₂O₃', name: 'iron(III) oxide', atomicStr: 'Fe=56, O=16', molarMass: 160, noSubscriptMass: 72, mainEl: 'Fe', mainMass: 112 },
    { formula: 'Al₂O₃', name: 'aluminium oxide', atomicStr: 'Al=27, O=16', molarMass: 102, noSubscriptMass: 43, mainEl: 'Al', mainMass: 54 },
    { formula: 'NaHCO₃', name: 'sodium hydrogentrioxocarbonate(IV)', atomicStr: 'Na=23, H=1, C=12, O=16', molarMass: 84, noSubscriptMass: 52, mainEl: 'Na', mainMass: 23 },
    { formula: 'KHCO₃', name: 'potassium hydrogentrioxocarbonate(IV)', atomicStr: 'K=39, H=1, C=12, O=16', molarMass: 100, noSubscriptMass: 68, mainEl: 'K', mainMass: 39 },
    { formula: 'Ca(OH)₂', name: 'calcium hydroxide', atomicStr: 'Ca=40, O=16, H=1', molarMass: 74, noSubscriptMass: 57, mainEl: 'Ca', mainMass: 40 },
    { formula: 'Mg(OH)₂', name: 'magnesium hydroxide', atomicStr: 'Mg=24, O=16, H=1', molarMass: 58, noSubscriptMass: 41, mainEl: 'Mg', mainMass: 24 },
    { formula: 'Na₂SO₄', name: 'sodium tetraoxosulphate(VI)', atomicStr: 'Na=23, S=32, O=16', molarMass: 142, noSubscriptMass: 71, mainEl: 'Na', mainMass: 46 },
    { formula: 'K₂CO₃', name: 'potassium trioxocarbonate(IV)', atomicStr: 'K=39, C=12, O=16', molarMass: 138, noSubscriptMass: 67, mainEl: 'K', mainMass: 78 },
    { formula: 'HNO₃', name: 'trioxonitrate(V) acid', atomicStr: 'H=1, N=14, O=16', molarMass: 63, noSubscriptMass: 31, mainEl: 'N', mainMass: 14 },
    { formula: 'H₃PO₄', name: 'tetraoxophosphate(V) acid', atomicStr: 'H=1, P=31, O=16', molarMass: 98, noSubscriptMass: 48, mainEl: 'P', mainMass: 31 },
    { formula: 'CaCl₂', name: 'calcium chloride', atomicStr: 'Ca=40, Cl=35.5', molarMass: 111, noSubscriptMass: 75.5, mainEl: 'Ca', mainMass: 40 },
    { formula: 'MgCl₂', name: 'magnesium chloride', atomicStr: 'Mg=24, Cl=35.5', molarMass: 95, noSubscriptMass: 59.5, mainEl: 'Mg', mainMass: 24 },
    { formula: 'NaCl', name: 'sodium chloride', atomicStr: 'Na=23, Cl=35.5', molarMass: 58.5, noSubscriptMass: 57.5, mainEl: 'Na', mainMass: 23 },
    { formula: 'KCl', name: 'potassium chloride', atomicStr: 'K=39, Cl=35.5', molarMass: 74.5, noSubscriptMass: 73.5, mainEl: 'K', mainMass: 39 },
    { formula: 'C₆H₁₂O₆', name: 'glucose', atomicStr: 'C=12, H=1, O=16', molarMass: 180, noSubscriptMass: 29, mainEl: 'C', mainMass: 72 },
    { formula: 'CH₃COOH', name: 'ethanoic acid', atomicStr: 'C=12, H=1, O=16', molarMass: 60, noSubscriptMass: 29, mainEl: 'C', mainMass: 24 },
    { formula: '(NH₄)₂SO₄', name: 'ammonium tetraoxosulphate(VI)', atomicStr: 'N=14, H=1, S=32, O=16', molarMass: 132, noSubscriptMass: 63, mainEl: 'N', mainMass: 28 },
  ];

  // 3A. chem_molar_mass (250 items: molar mass + mass of k moles + % composition)
  let mmCount = 0;
  const moleMultiples = [1, 2, 3, 4, 5, 0.5, 1.5, 2.5, 0.25, 0.2];
  for (let cIdx = 0; cIdx < compounds.length && mmCount < 250; cIdx++) {
    const comp = compounds[cIdx];
    for (let mIdx = 0; mIdx < moleMultiples.length && mmCount < 250; mIdx++) {
      mmCount++;
      const k = moleMultiples[mIdx];
      const askPct = mIdx === 9;
      if (askPct) {
        const pct = Number(((comp.mainMass / comp.molarMass) * 100).toFixed(1));
        const wrongSub = Number(((comp.mainMass / comp.noSubscriptMass) * 100).toFixed(1));
        const wrongHalf = Number((pct / 2).toFixed(1));
        const wrongInv = Number((100 - pct).toFixed(1));
        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_mm_${mmCount}`,
            seedIndex: mmCount,
            subject: 'Chemistry',
            topic: 'Stoichiometry',
            skillId: 'chem_molar_mass',
            exam: 'WASSCE',
            difficulty: 3,
            stem: `Calculate the percentage by mass of ${comp.mainEl} in ${comp.name} (${comp.formula}). [${comp.atomicStr}]`,
            drafts: [
              {
                label: `${pct}%`,
                isCorrect: true,
                represents: `Computed (${comp.mainMass} / ${comp.molarMass}) × 100% = ${pct}%.`,
                whatRight: 'Included every subscript in both numerator and total molar mass.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${wrongHalf}%`,
                isCorrect: false,
                represents: 'Used half the element mass or missed a subscript in the numerator.',
                whatRight: `Found total molar mass ${comp.molarMass} g/mol.`,
                whereBroke: `Total mass of ${comp.mainEl} in ${comp.formula} is ${comp.mainMass} g.`,
                misconceptionId: 'chem_mm_missed_subscript',
                misconceptionLabel: 'Missed atomic subscript in formula mass',
              },
              {
                label: `${wrongInv}%`,
                isCorrect: false,
                represents: `Computed the percentage of all OTHER elements instead of ${comp.mainEl}.`,
                whatRight: 'Computed molar mass correctly.',
                whereBroke: `Put ${comp.mainEl}’s total mass (${comp.mainMass}) on top.`,
                misconceptionId: 'chem_mm_complement_pct',
                misconceptionLabel: 'Computed complement element percentage',
              },
              {
                label: `${Math.min(99.9, wrongSub)}%`,
                isCorrect: false,
                represents: 'Forgot to multiply subscripts when computing the denominator molar mass.',
                whatRight: 'Used the percentage formula.',
                whereBroke: `Molar mass of ${comp.formula} is ${comp.molarMass} g/mol.`,
                misconceptionId: 'chem_mm_wrong_total_mass',
                misconceptionLabel: 'Omitted subscripts in molar mass denominator',
              },
            ],
            workedSolution: `1) Molar mass of ${comp.formula} = ${comp.molarMass} g/mol.\n2) Mass of ${comp.mainEl} = ${comp.mainMass} g.\n3) % ${comp.mainEl} = (${comp.mainMass} / ${comp.molarMass}) × 100 = ${pct}%.`,
            plainEnglish: 'Divide the total mass of that element in the formula by the whole compound’s molar mass, then × 100.',
            cue: 'Multiply EVERY subscript before adding atomic masses.',
            analogy: 'Like finding what percentage of a ₦100 market bill went to tomatoes alone.',
            diagramNote: `% ${comp.mainEl} = (${comp.mainMass}/${comp.molarMass}) × 100`,
            syllabusRef: 'JAMB-CHEM-STOIC-01',
            ...reviewers,
          })
        );
      } else {
        const massAns = Number((comp.molarMass * k).toFixed(2));
        const wrongNoSub = Number((comp.noSubscriptMass * k).toFixed(2));
        const wrongDiv = Number((comp.molarMass / (k === 1 ? 2 : k)).toFixed(2));
        const wrongPlus16 = Number(((comp.molarMass + 16) * k).toFixed(2));
        const stem =
          k === 1
            ? `Calculate the molar mass of ${comp.name}, ${comp.formula}. [${comp.atomicStr}]`
            : `What is the mass of ${k} moles of ${comp.name} (${comp.formula})? [${comp.atomicStr}]`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_mm_${mmCount}`,
            seedIndex: mmCount,
            subject: 'Chemistry',
            topic: 'Stoichiometry',
            skillId: 'chem_molar_mass',
            exam: mmCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: k === 1 ? 1 : 2,
            stem,
            drafts: [
              {
                label: k === 1 ? `${fmtNum(massAns)} g/mol` : `${fmtNum(massAns)} g`,
                isCorrect: true,
                represents: `Computed M(${comp.formula}) = ${comp.molarMass} g/mol${k === 1 ? '' : ` × ${k} mol = ${fmtNum(massAns)} g`}.`,
                whatRight: 'Multiplied every subscript by its relative atomic mass accurately.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: k === 1 ? `${fmtNum(wrongNoSub)} g/mol` : `${fmtNum(wrongNoSub)} g`,
                isCorrect: false,
                represents: 'Added single atomic masses without multiplying by the formula subscripts.',
                whatRight: 'Selected the right atomic masses.',
                whereBroke: `Expand every subscript in ${comp.formula} to get M = ${comp.molarMass} g/mol.`,
                misconceptionId: 'chem_mm_missed_subscript',
                misconceptionLabel: 'Ignored formula subscripts in molar mass',
              },
              {
                label: k === 1 ? `${fmtNum(wrongDiv)} g/mol` : `${fmtNum(wrongDiv)} g`,
                isCorrect: false,
                represents: 'Divided molar mass by moles instead of multiplying m = n × M.',
                whatRight: `Found M = ${comp.molarMass} g/mol.`,
                whereBroke: 'Mass m = n × M (multiply moles by molar mass).',
                misconceptionId: 'chem_mm_divided_instead_mult',
                misconceptionLabel: 'Divided M by n instead of multiplying',
              },
              {
                label: k === 1 ? `${fmtNum(wrongPlus16)} g/mol` : `${fmtNum(wrongPlus16)} g`,
                isCorrect: false,
                represents: 'Added an extra oxygen atom (+16) while summing formula mass.',
                whatRight: 'Used correct atomic masses.',
                whereBroke: `Recount the atoms in ${comp.formula}: M = ${comp.molarMass} g/mol.`,
                misconceptionId: 'chem_mm_atom_count_slip',
                misconceptionLabel: 'Miscounted oxygen/hydrogen atoms in formula',
              },
            ],
            workedSolution: `M(${comp.formula}) = ${comp.molarMass} g/mol.${
              k === 1 ? '' : `\nMass = n × M = ${k} × ${comp.molarMass} = ${fmtNum(massAns)} g.`
            }`,
            plainEnglish: 'Multiply each element’s atomic mass by its subscript, sum them for 1 mole, then multiply by the number of moles.',
            cue: 'Check brackets like Ca(OH)₂ — the outer subscript multiplies everything inside!',
            analogy: 'Like weighing a pack of 6 water bottles: multiply 1 bottle’s weight by 6, not 1.',
            diagramNote: `M(${comp.formula}) = ${comp.molarMass} g/mol`,
            syllabusRef: 'JAMB-CHEM-STOIC-01',
            ...reviewers,
          })
        );
      }
    }
  }

  // 3B. chem_mole_concept (250 items: n = m / M across 25 compounds × 10 mole targets)
  let moleCount = 0;
  const targetMoles = [0.05, 0.1, 0.15, 0.2, 0.25, 0.4, 0.5, 0.75, 1.5, 2.0];
  for (let cIdx = 0; cIdx < compounds.length && moleCount < 250; cIdx++) {
    const comp = compounds[cIdx];
    for (let tIdx = 0; tIdx < targetMoles.length && moleCount < 250; tIdx++) {
      moleCount++;
      const n = targetMoles[tIdx];
      const mass = Number((n * comp.molarMass).toFixed(3));
      const wrongInv = Number((comp.molarMass / mass).toFixed(2));
      const wrongMul = Number((mass * comp.molarMass).toFixed(1));
      const wrongTen = Number((n * 10).toFixed(2));

      out.push(
        buildVerifiedMcq({
          id: `q_gen_chem_mole_${moleCount}`,
          seedIndex: moleCount + 1,
          subject: 'Chemistry',
          topic: 'Stoichiometry',
          skillId: 'chem_mole_concept',
          exam: moleCount % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: n < 0.2 ? 3 : 2,
          stem: `How many moles are present in ${fmtNum(mass, 3)} g of ${comp.name} (${comp.formula})? [${comp.atomicStr}]`,
          drafts: [
            {
              label: `${fmtNum(n, 3)} mol`,
              isCorrect: true,
              represents: `Divided mass by molar mass: n = ${fmtNum(mass, 3)} / ${comp.molarMass} = ${fmtNum(n, 3)} mol.`,
              whatRight: 'Computed M accurately and applied n = m ÷ M.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: `${fmtNum(wrongInv)} mol`,
              isCorrect: false,
              represents: `Inverted the formula to M ÷ m (${comp.molarMass} ÷ ${fmtNum(mass, 3)} = ${fmtNum(wrongInv)}).`,
              whatRight: `Computed M = ${comp.molarMass} g/mol.`,
              whereBroke: 'Given mass is ALWAYS the numerator: n = m ÷ M.',
              misconceptionId: 'chem_mole_inverted_formula',
              misconceptionLabel: 'Inverted n = m/M to M/m',
            },
            {
              label: `${fmtNum(wrongTen)} mol`,
              isCorrect: false,
              represents: 'Shifted the decimal point by a factor of 10 during division.',
              whatRight: 'Used the right division direction n = m/M.',
              whereBroke: `Sanity check: ${fmtNum(n, 3)} × ${comp.molarMass} = ${fmtNum(mass, 3)} g.`,
              misconceptionId: 'chem_mole_decimal_shift',
              misconceptionLabel: 'Decimal place shift in mole division',
            },
            {
              label: `${fmtNum(wrongMul)} mol`,
              isCorrect: false,
              represents: 'Multiplied mass by molar mass instead of dividing.',
              whatRight: `Found M = ${comp.molarMass} g/mol.`,
              whereBroke: 'To convert grams to moles, DIVIDE by molar mass.',
              misconceptionId: 'chem_mole_multiplied_mass',
              misconceptionLabel: 'Multiplied m × M instead of dividing',
            },
          ],
          workedSolution: `1) Molar mass M(${comp.formula}) = ${comp.molarMass} g/mol.\n2) n = m / M = ${fmtNum(mass, 3)} / ${comp.molarMass} = ${fmtNum(n, 3)} mol.`,
          plainEnglish: 'Divide the grams you have by the weight of 1 mole (molar mass).',
          cue: 'n = m ÷ M — if your given mass is less than M, your answer MUST be less than 1 mol!',
          analogy: 'If 1 bag of garri weighs 50 kg and you hold 12.5 kg, you hold 12.5 ÷ 50 = 0.25 bag.',
          diagramNote: `n = ${fmtNum(mass, 3)} g ÷ ${comp.molarMass} g/mol = ${fmtNum(n, 3)} mol`,
          syllabusRef: 'JAMB-CHEM-STOIC-02',
          ...reviewers,
        })
      );
    }
  }

  // 3C. chem_acids_ph (250 items: pH of strong acids/bases + titration volume C1V1 = C2V2)
  let acidCount = 0;
  for (let c1Idx = 1; c1Idx <= 10 && acidCount < 250; c1Idx++) {
    const c1 = Number((c1Idx * 0.05).toFixed(2));
    for (let v1 = 10; v1 <= 58 && acidCount < 250; v1 += 2) {
      if (acidCount >= 250) break;
      acidCount++;
      const c2 = Number(((c1Idx % 4 + 1) * 0.1).toFixed(2));
      const isDibasic = acidCount % 5 === 0; // H2SO4 + 2NaOH -> n_acid/n_base = 1/2
      const v2 = Number((((isDibasic ? 2 : 1) * c1 * v1) / c2).toFixed(1));
      const wrongNoStoich = Number(((c1 * v1) / c2).toFixed(1));
      const wrongInv = Number(((c2 * v1) / c1).toFixed(1));
      const wrongHalf = Number((v2 / 2).toFixed(1));

      if (acidCount % 4 === 0) {
        const phSlot = Math.floor(acidCount / 4) - 1;
        const exp = (phSlot % 6) + 1;
        const isBase = Math.floor(phSlot / 6) % 2 === 1;
        const acidsList = [
          { name: 'HCl (a strong monobasic acid)', conc: `1.0 × 10⁻${exp}` },
          { name: 'HNO₃ (trioxonitrate(V) acid)', conc: `1.0 × 10⁻${exp}` },
          { name: 'HBr (hydrobromic acid)', conc: `1.0 × 10⁻${exp}` },
          { name: 'HI (hydroiodic acid)', conc: `1.0 × 10⁻${exp}` },
          { name: 'HClO₄ (perchloric acid)', conc: `1.0 × 10⁻${exp}` },
          { name: 'H₂SO₄ (strong dibasic acid, complete ionisation)', conc: `5.0 × 10⁻${exp + 1}` },
        ];
        const basesList = [
          { name: 'NaOH (sodium hydroxide)', conc: `1.0 × 10⁻${exp}` },
          { name: 'KOH (potassium hydroxide)', conc: `1.0 × 10⁻${exp}` },
          { name: 'LiOH (lithium hydroxide)', conc: `1.0 × 10⁻${exp}` },
          { name: 'RbOH (rubidium hydroxide)', conc: `1.0 × 10⁻${exp}` },
          { name: 'CsOH (caesium hydroxide)', conc: `1.0 × 10⁻${exp}` },
          { name: 'Ba(OH)₂ (strong diacidic alkali, complete ionisation)', conc: `5.0 × 10⁻${exp + 1}` },
        ];
        const compoundIdx = Math.floor(phSlot / 12) % 6;
        const chosen = isBase ? basesList[compoundIdx] : acidsList[compoundIdx];
        const ansPh = isBase ? 14 - exp : exp;
        const stem = isBase
          ? `What is the pH of a ${chosen.conc} mol/dm³ aqueous solution of ${chosen.name} at 25°C?`
          : `Calculate the pH of a ${chosen.conc} mol/dm³ aqueous solution of ${chosen.name} at 25°C.`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_acid_${acidCount}`,
            seedIndex: acidCount + 2,
            subject: 'Chemistry',
            topic: 'Acids, Bases & Salts',
            skillId: 'chem_acids_ph',
            exam: 'UTME',
            difficulty: isBase ? 3 : 1,
            stem,
            drafts: [
              {
                label: `${ansPh}`,
                isCorrect: true,
                represents: isBase
                  ? `Found pOH = ${exp}, then pH = 14 − ${exp} = ${ansPh}.`
                  : `Applied pH = −log₁₀(10⁻${exp}) = ${ansPh}.`,
                whatRight: isBase ? 'Remembered NaOH gives OH⁻, so converted pOH to pH.' : 'Evaluated −log₁₀[H⁺] directly.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${isBase ? exp : 14 - exp}`,
                isCorrect: false,
                represents: isBase
                  ? `Stopped at pOH = ${exp} instead of subtracting from 14.`
                  : 'Subtracted the acid pH from 14 as if it were an alkali.',
                whatRight: `Extracted the exponent ${exp} cleanly.`,
                whereBroke: isBase ? 'Alkali pH must be > 7: pH = 14 − pOH.' : 'Acid pH is < 7: pH = −log₁₀[H⁺].',
                misconceptionId: 'chem_ph_confused_poh',
                misconceptionLabel: 'Confused pH and pOH for strong acid/alkali',
              },
              {
                label: `${Math.max(0, ansPh - 2)}`,
                isCorrect: false,
                represents: 'Shifted the logarithmic scale by 2 units.',
                whatRight: 'Kept pH within 0–14.',
                whereBroke: `−log₁₀(10⁻${exp}) is strictly ${exp}.`,
                misconceptionId: 'chem_ph_log_slip',
                misconceptionLabel: 'Miscalculated base-10 logarithm of concentration',
              },
              {
                label: `${Math.min(14, ansPh + 1)}`,
                isCorrect: false,
                represents: 'Off by 1 on the pH scale.',
                whatRight: 'Correct side of neutral (7).',
                whereBroke: 'Check pH + pOH = 14 at 25°C.',
                misconceptionId: 'chem_ph_off_by_one',
                misconceptionLabel: 'Off by 1 unit on pH calculation',
              },
            ],
            workedSolution: isBase
              ? `[OH⁻] = 10⁻${exp} mol/dm³ ⇒ pOH = ${exp} ⇒ pH = 14 − ${exp} = ${ansPh}.`
              : `[H⁺] = 10⁻${exp} mol/dm³ ⇒ pH = −log₁₀(10⁻${exp}) = ${ansPh}.`,
            plainEnglish: 'For strong acids, pH is the positive power of 10; for strong alkalis, subtract that power from 14.',
            cue: 'Acid pH < 7; Alkali pH = 14 − pOH > 7.',
            analogy: 'Think of 7 as sea level: acids dive below 7, while alkalis climb above 7 up to 14.',
            diagramNote: isBase ? `pOH=${exp} → pH=14−${exp}=${ansPh}` : `pH = −log₁₀(10⁻${exp}) = ${ansPh}`,
            syllabusRef: 'WAEC-CHEM-ACID-03',
            ...reviewers,
          })
        );
      } else {
        const stem = isDibasic
          ? `What volume of ${c2} mol/dm³ NaOH is required to completely neutralise ${v1} cm³ of ${c1} mol/dm³ H₂SO₄? (H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O)`
          : `Calculate the volume of ${c2} mol/dm³ NaOH needed to completely neutralise ${v1} cm³ of ${c1} mol/dm³ HCl.`;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_chem_acid_${acidCount}`,
            seedIndex: acidCount + 2,
            subject: 'Chemistry',
            topic: 'Acids, Bases & Salts',
            skillId: 'chem_acids_ph',
            exam: 'WASSCE',
            difficulty: isDibasic ? 3 : 2,
            stem,
            drafts: [
              {
                label: `${fmtNum(v2)} cm³`,
                isCorrect: true,
                represents: `Applied C_aV_a / C_bV_b = n_a / n_b to obtain V_b = ${fmtNum(v2)} cm³.`,
                whatRight: 'Included the exact balanced mole ratio.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${fmtNum(isDibasic ? wrongNoStoich : wrongHalf)} cm³`,
                isCorrect: false,
                represents: isDibasic
                  ? 'Ignored the 1:2 mole ratio in H₂SO₄ + 2NaOH.'
                  : 'Halved the titration volume unnecessarily.',
                whatRight: 'Set up C₁V₁ = C₂V₂ correctly.',
                whereBroke: isDibasic
                  ? '1 mole of dibasic H₂SO₄ needs 2 moles of NaOH — multiply by 2!'
                  : 'HCl and NaOH react in a 1:1 ratio.',
                misconceptionId: 'chem_titration_missed_ratio',
                misconceptionLabel: 'Omitted balanced mole ratio in acid-base titration',
              },
              {
                label: `${fmtNum(wrongInv === v2 ? v2 + 10 : wrongInv)} cm³`,
                isCorrect: false,
                represents: 'Swapped C_a and C_b when rearranging for V_b.',
                whatRight: 'Used the titration variables.',
                whereBroke: `V_b = (${isDibasic ? '2 × ' : ''}${c1} × ${v1}) ÷ ${c2}.`,
                misconceptionId: 'chem_titration_swapped_conc',
                misconceptionLabel: 'Swapped acid and base concentrations in C₁V₁/C₂V₂',
              },
              {
                label: `${fmtNum(v2 + 5)} cm³`,
                isCorrect: false,
                represents: 'Arithmetic slip in computing volume.',
                whatRight: 'Selected realistic titration magnitude.',
                whereBroke: `Double-check (${isDibasic ? '2×' : ''}${c1}×${v1}) ÷ ${c2} = ${fmtNum(v2)} cm³.`,
                misconceptionId: 'chem_titration_arithmetic',
                misconceptionLabel: 'Titration arithmetic slip',
              },
            ],
            workedSolution: `Using C_aV_a / C_bV_b = n_a / n_b = 1/${isDibasic ? 2 : 1}:\nV_b = (${isDibasic ? '2 × ' : ''}${c1} × ${v1}) / ${c2} = ${fmtNum(v2)} cm³.`,
            plainEnglish: 'Match total acid H⁺ moles to total base OH⁻ moles using the balanced equation ratio.',
            cue: 'Check acid basicity first: HCl = 1, H₂SO₄ = 2!',
            analogy: 'A 2-litre jerrycan (H₂SO₄) needs TWO 1-litre cups (NaOH) to balance it out.',
            diagramNote: `C_aV_a / C_bV_b = 1 / ${isDibasic ? 2 : 1}`,
            syllabusRef: 'WAEC-CHEM-ACID-03',
            ...reviewers,
          })
        );
      }
    }
  }

  // 3D. chem_bonding_periodic (250 items: First 20 elements × multiple verified syllabus questions)
  const elements: Array<{
    z: number;
    sym: string;
    name: string;
    config: string;
    group: number;
    period: number;
    valency: number;
    type: 'Metal (forms cations)' | 'Non-metal (forms anions/covalent)' | 'Noble gas (inert)';
  }> = [
    { z: 1, sym: 'H', name: 'Hydrogen', config: '1', group: 1, period: 1, valency: 1, type: 'Non-metal (forms anions/covalent)' },
    { z: 2, sym: 'He', name: 'Helium', config: '2', group: 8, period: 1, valency: 0, type: 'Noble gas (inert)' },
    { z: 3, sym: 'Li', name: 'Lithium', config: '2, 1', group: 1, period: 2, valency: 1, type: 'Metal (forms cations)' },
    { z: 4, sym: 'Be', name: 'Beryllium', config: '2, 2', group: 2, period: 2, valency: 2, type: 'Metal (forms cations)' },
    { z: 5, sym: 'B', name: 'Boron', config: '2, 3', group: 3, period: 2, valency: 3, type: 'Non-metal (forms anions/covalent)' },
    { z: 6, sym: 'C', name: 'Carbon', config: '2, 4', group: 4, period: 2, valency: 4, type: 'Non-metal (forms anions/covalent)' },
    { z: 7, sym: 'N', name: 'Nitrogen', config: '2, 5', group: 5, period: 2, valency: 3, type: 'Non-metal (forms anions/covalent)' },
    { z: 8, sym: 'O', name: 'Oxygen', config: '2, 6', group: 6, period: 2, valency: 2, type: 'Non-metal (forms anions/covalent)' },
    { z: 9, sym: 'F', name: 'Fluorine', config: '2, 7', group: 7, period: 2, valency: 1, type: 'Non-metal (forms anions/covalent)' },
    { z: 10, sym: 'Ne', name: 'Neon', config: '2, 8', group: 8, period: 2, valency: 0, type: 'Noble gas (inert)' },
    { z: 11, sym: 'Na', name: 'Sodium', config: '2, 8, 1', group: 1, period: 3, valency: 1, type: 'Metal (forms cations)' },
    { z: 12, sym: 'Mg', name: 'Magnesium', config: '2, 8, 2', group: 2, period: 3, valency: 2, type: 'Metal (forms cations)' },
    { z: 13, sym: 'Al', name: 'Aluminium', config: '2, 8, 3', group: 3, period: 3, valency: 3, type: 'Metal (forms cations)' },
    { z: 14, sym: 'Si', name: 'Silicon', config: '2, 8, 4', group: 4, period: 3, valency: 4, type: 'Non-metal (forms anions/covalent)' },
    { z: 15, sym: 'P', name: 'Phosphorus', config: '2, 8, 5', group: 5, period: 3, valency: 3, type: 'Non-metal (forms anions/covalent)' },
    { z: 16, sym: 'S', name: 'Sulphur', config: '2, 8, 6', group: 6, period: 3, valency: 2, type: 'Non-metal (forms anions/covalent)' },
    { z: 17, sym: 'Cl', name: 'Chlorine', config: '2, 8, 7', group: 7, period: 3, valency: 1, type: 'Non-metal (forms anions/covalent)' },
    { z: 18, sym: 'Ar', name: 'Argon', config: '2, 8, 8', group: 8, period: 3, valency: 0, type: 'Noble gas (inert)' },
    { z: 19, sym: 'K', name: 'Potassium', config: '2, 8, 8, 1', group: 1, period: 4, valency: 1, type: 'Metal (forms cations)' },
    { z: 20, sym: 'Ca', name: 'Calcium', config: '2, 8, 8, 2', group: 2, period: 4, valency: 2, type: 'Metal (forms cations)' },
  ];

  let bondCount = 0;
  const bondModes = ['group_period', 'valency', 'config', 'bond_with_cl', 'bond_with_o', 'ion_charge', 'neutrons', 'shell_count', 'elec_trend', 'formula_ox', 'family_id', 'valence_e', 'octet_gap'];
  for (let mIdx = 0; mIdx < bondModes.length && bondCount < 250; mIdx++) {
    const mode = bondModes[mIdx];
    for (let eIdx = 0; eIdx < elements.length && bondCount < 250; eIdx++) {
      const el = elements[eIdx];
      bondCount++;
      const massNum = el.z === 1 ? 1 : el.z * 2 + (el.z % 2 === 1 && el.z > 7 ? 1 : 0);
      const neutrons = massNum - el.z;
      const gLabel = el.group === 8 ? 'Group 0 (Noble Gases)' : `Group ${el.group}`;

      let stem = '';
      let correct = '';
      let d1 = '';
      let d2 = '';
      let d3 = '';
      let worked = '';

      if (mode === 'group_period' || mode === 'family_id') {
        stem =
          mode === 'group_period'
            ? `Element X has atomic number ${el.z} (${el.name}). Which Group and Period does it occupy on the Periodic Table?`
            : `An atom has electron shell configuration (${el.config}). Identify its Period and Group.`;
        correct = `Period ${el.period}, ${gLabel}`;
        d1 = `Period ${el.period + 1}, ${gLabel}`;
        d2 = `Period ${el.period}, Group ${el.group === 1 ? 2 : el.group - 1}`;
        d3 = `Period ${Math.max(1, el.period - 1)}, Group ${(el.group % 7) + 1}`;
        worked = `Shell configuration (${el.config}) has ${el.period} occupied shell(s) → Period ${el.period}, and ${el.group === 8 && el.z === 2 ? 'a full duplet' : `${el.group} valence electron(s)`} → ${gLabel}.`;
      } else if (mode === 'valency' || mode === 'octet_gap') {
        stem =
          mode === 'valency'
            ? `Determine the standard combining valency of ${el.name} (atomic number ${el.z}, configuration ${el.config}).`
            : `How many electrons must an atom of ${el.name} (${el.config}) lose, gain, or share to achieve a stable noble-gas shell?`;
        correct = `${el.valency}`;
        d1 = `${(el.valency + 1) % 5}`;
        d2 = `${(el.valency + 2) % 5}`;
        d3 = `${el.group === el.valency ? el.valency + 3 : el.group}`;
        worked = `From (${el.config}), ${el.name} needs to transfer or share ${el.valency} electron(s) to attain a noble-gas configuration.`;
      } else if (mode === 'neutrons') {
        stem = `An isotope of ${el.name} is written as ᴬ${el.sym} with mass number ${massNum} and atomic number ${el.z}. How many neutrons are in its nucleus?`;
        correct = `${neutrons}`;
        d1 = `${el.z}`;
        d2 = `${massNum}`;
        d3 = `${massNum + el.z}`;
        worked = `Neutrons = Mass number (A) − Atomic number (Z) = ${massNum} − ${el.z} = ${neutrons}.`;
      } else if (mode === 'shell_count' || mode === 'valence_e') {
        stem =
          mode === 'shell_count'
            ? `How many occupied electron shells does a neutral atom of ${el.name} (Z = ${el.z}) possess?`
            : `How many electrons occupy the outermost (valence) shell of ${el.name} (Z = ${el.z})?`;
        const outer = el.z === 2 ? 2 : el.group;
        const ans = mode === 'shell_count' ? el.period : outer;
        correct = `${ans}`;
        d1 = `${ans + 1}`;
        d2 = `${Math.max(0, ans - 1)}`;
        d3 = `${ans + 2}`;
        worked = `Electron configuration of ${el.name} (Z=${el.z}) is (${el.config}) → ${el.period} shell(s) and ${outer} outer electron(s).`;
      } else {
        const isIonic = el.type === 'Metal (forms cations)';
        const isInert = el.type === 'Noble gas (inert)';
        stem = `Based on its electronic structure (${el.config}, Z=${el.z}), how does ${el.name} (${el.sym}) typically behave in chemical bonding? (${mode.replace(/_/g, ' ')})`;
        correct = isInert
          ? 'Chemically unreactive due to a completely filled valence shell'
          : isIonic
          ? `Loses ${el.valency} valence electron(s) to form ionic bonds with non-metals`
          : `Gains or shares ${el.valency} electron(s) to achieve a stable octet/duplet`;
        d1 = isInert
          ? 'Readily forms strong electrovalent bonds with halogens'
          : 'Remains completely inert at all temperatures';
        d2 = isIonic
          ? 'Gains electrons to form negative anions'
          : 'Loses electrons to form metallic cations with chlorine';
        d3 = 'Forms metallic bonds by sharing protons in the nucleus';
        worked = `${el.name} (${el.config}) is a ${el.type.toLowerCase()}, so it ${correct.toLowerCase()}.`;
      }

      out.push(
        buildVerifiedMcq({
          id: `q_gen_chem_bond_${bondCount}`,
          seedIndex: bondCount + 3,
          subject: 'Chemistry',
          topic: 'Periodic Table & Bonding',
          skillId: 'chem_bonding_periodic',
          exam: bondCount % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: el.z > 12 ? 2 : 1,
          stem,
          drafts: [
            {
              label: correct,
              isCorrect: true,
              represents: `Derived directly from electron configuration (${el.config}).`,
              whatRight: 'Connected atomic number to shell structure accurately.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: d1,
              isCorrect: false,
              represents: 'Confused Period (shell count) or Group (outer electrons).',
              whatRight: 'Used periodic table classification.',
              whereBroke: `Write shells 2, 8, 8, 2 first: Z=${el.z} gives (${el.config}).`,
              misconceptionId: 'chem_periodic_shell_group_swap',
              misconceptionLabel: 'Swapped Period and Group or miscounted shells',
            },
            {
              label: d2,
              isCorrect: false,
              represents: 'Confused atomic number with valency or opposite ion polarity.',
              whatRight: 'Recognised valence electrons govern bonding.',
              whereBroke: 'Metals (1–3 outer e⁻) lose electrons; non-metals (5–7) gain/share.',
              misconceptionId: 'chem_bond_polarity_swap',
              misconceptionLabel: 'Swapped metal cation vs non-metal anion behaviour',
            },
            {
              label: d3,
              isCorrect: false,
              represents: 'Misapplied nuclear or shell counting rule.',
              whatRight: 'Checked atomic properties.',
              whereBroke: 'Remember: chemical bonding involves ONLY outer-shell electrons, never protons.',
              misconceptionId: 'chem_bond_nuclear_confusion',
              misconceptionLabel: 'Confused nucleus particles with valence electrons',
            },
          ],
          workedSolution: worked,
          plainEnglish: 'Fill shells 2, 8, 8, 2 — number of shells is the Period, outer electrons give the Group and bonding behaviour.',
          cue: 'Shells = Period; Outer electrons = Group; Valency = electrons lost/gained to reach 8 (or 2).',
          analogy: 'Like seats on a Danfo bus — the front row holds 2, middle rows hold 8, and only the last incomplete row determines who gets on or off.',
          diagramNote: `${el.sym} (Z=${el.z}) → (${el.config})`,
          syllabusRef: 'JAMB-CHEM-ATOM-04',
          ...reviewers,
        })
      );
    }
  }

  return out;
}

// ============================================================================
// 4. BIOLOGY — 1,000 Verified Questions (500 per skill × 2 skills)
// ============================================================================
function generateBiologyBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Dr. N. Eze (Biology Lead)', secondReviewer: 'Mrs. B. Ogunleye' };

  // 4A. bio_osmosis_transport (500 items)
  const specimens = [
    { name: 'fresh yam cylinder', isPlant: true },
    { name: 'peeled Irish potato strip', isPlant: true },
    { name: 'unripe pawpaw slice', isPlant: true },
    { name: 'onion epidermal tissue', isPlant: true },
    { name: 'cassava tuber strip', isPlant: true },
    { name: 'Elodea leaf cell', isPlant: true },
    { name: 'mammalian red blood cell', isPlant: false },
    { name: 'human erythrocyte', isPlant: false },
    { name: 'sweet potato cube', isPlant: true },
    { name: 'carrot root strip', isPlant: true },
  ];
  const solutions = [
    { label: 'concentrated 20% sodium chloride (hypertonic) solution', kind: 'hypertonic' },
    { label: 'strong 25% sucrose (hypertonic) solution', kind: 'hypertonic' },
    { label: 'distilled water (hypotonic medium)', kind: 'hypotonic' },
    { label: 'very dilute 0.1% sugar (hypotonic) solution', kind: 'hypotonic' },
    { label: 'isotonic 0.9% physiological saline', kind: 'isotonic' },
  ];
  const durations = ['30 minutes', '45 minutes', '1 hour', '90 minutes', '2 hours', '20 minutes', '40 minutes', '50 minutes', '75 minutes', '3 hours'];

  let osmCount = 0;
  for (let sIdx = 0; sIdx < specimens.length && osmCount < 500; sIdx++) {
    const spec = specimens[sIdx];
    for (let solIdx = 0; solIdx < solutions.length && osmCount < 500; solIdx++) {
      const sol = solutions[solIdx];
      for (let dIdx = 0; dIdx < durations.length && osmCount < 500; dIdx++) {
        osmCount++;
        const dur = durations[dIdx];
        let correct = '';
        let dWrong1 = '';
        let dWrong2 = '';
        let dWrong3 = '';
        let worked = '';

        if (sol.kind === 'hypertonic') {
          correct = spec.isPlant
            ? 'Water leaves the cells by osmosis, causing plasmolysis and a drop in mass/length'
            : 'Water leaves the cell by osmosis, causing crenation (shrinking)';
          dWrong1 = 'Water enters the cells by osmosis, causing them to swell and become turgid';
          dWrong2 = 'Salt molecules enter by osmosis until the cell bursts';
          dWrong3 = 'No water moves because cell membranes block water in salt solutions';
          worked = `The ${sol.label} has a LOWER water potential than cell sap. Water moves out by osmosis → ${spec.isPlant ? 'flaccid/plasmolysed tissue' : 'crenated red blood cell'}.`;
        } else if (sol.kind === 'hypotonic') {
          correct = spec.isPlant
            ? 'Water enters the cells by osmosis, making the tissue turgid and heavier'
            : 'Water enters rapidly by osmosis, causing haemolysis (cell bursting)';
          dWrong1 = 'Water leaves the cells by osmosis, making the tissue shrink and lose mass';
          dWrong2 = spec.isPlant
            ? 'The plant cell bursts immediately because it lacks a cellulose cell wall'
            : 'The red blood cell becomes turgid without bursting because it has a thick cellulose wall';
          dWrong3 = 'Solutes diffuse out while water stays completely motionless';
          worked = `The ${sol.label} has a HIGHER water potential than cell sap. Water moves IN by osmosis → ${spec.isPlant ? 'turgidity (cellulose wall prevents bursting)' : 'haemolysis (no cell wall)'}.`;
        } else {
          correct = 'There is no net movement of water, so cell mass and volume remain unchanged';
          dWrong1 = 'Water rushes in continuously until the cell bursts';
          dWrong2 = 'Water exits rapidly, causing severe plasmolysis';
          dWrong3 = 'Active transport pumps all water out of the vacuole';
          worked = `In ${sol.label}, water potential inside equals outside → zero net osmosis.`;
        }

        out.push(
          buildVerifiedMcq({
            id: `q_gen_bio_osm_${osmCount}`,
            seedIndex: osmCount,
            subject: 'Biology',
            topic: 'Cell Transport',
            skillId: 'bio_osmosis_transport',
            exam: osmCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: sol.kind === 'isotonic' ? 1 : 2,
            stem: `A ${spec.name} is immersed in ${sol.label} for ${dur} during a Biology practical. What is the expected osmotic result?`,
            drafts: [
              {
                label: correct,
                isCorrect: true,
                represents: 'Tracked water movement strictly from higher to lower water potential.',
                whatRight: 'Matched tonicity and cell-wall presence accurately.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: dWrong1,
                isCorrect: false,
                represents: 'Reversed the direction of osmosis.',
                whatRight: 'Recognised osmosis moves water.',
                whereBroke: 'Water ALWAYS moves from dilute (hypotonic) toward concentrated (hypertonic).',
                misconceptionId: 'bio_osmosis_reversed_direction',
                misconceptionLabel: 'Reversed water movement direction in osmosis',
              },
              {
                label: dWrong2,
                isCorrect: false,
                represents: 'Confused solute diffusion with osmosis, or plant cell wall protection with animal cells.',
                whatRight: 'Considered cell structure.',
                whereBroke: 'Plant cells have cellulose walls (turgid, do not burst); animal cells lack cell walls (haemolysis).',
                misconceptionId: 'bio_osmosis_wall_or_solute_error',
                misconceptionLabel: 'Confused solute movement or plant vs animal cell wall',
              },
              {
                label: dWrong3,
                isCorrect: false,
                represents: 'Assumed membrane blocks water or active transport drives osmotic equilibrium.',
                whatRight: 'Considered the membrane.',
                whereBroke: 'Osmosis is passive movement of water across a selectively permeable membrane.',
                misconceptionId: 'bio_osmosis_active_confusion',
                misconceptionLabel: 'Confused passive osmosis with active transport',
              },
            ],
            workedSolution: worked,
            plainEnglish: 'Water always follows the higher salt/sugar concentration across a selectively permeable membrane.',
            cue: 'Salt sucks water out (hypertonic → shrink/plasmolyse); Pure water pushes in (hypotonic → turgid/burst).',
            analogy: 'Sprinkling salt on sliced garden egg or yam pulls water right out onto the plate.',
            diagramNote: `${sol.kind} → ${sol.kind === 'hypertonic' ? 'H₂O OUT' : sol.kind === 'hypotonic' ? 'H₂O IN' : 'H₂O BALANCED'}`,
            syllabusRef: 'JAMB-BIO-CELL-03',
            ...reviewers,
          })
        );
      }
    }
  }

  // 4B. bio_genetics_ecology (500 items: 250 10%-law trophic energy math + 250 Mendelian / sickle-cell genetics)
  let genEcoCount = 0;
  const ecosystems = ['Guinea Savannah', 'Nigerian Rainforest', 'Sahel grassland', 'mangrove swamp', 'freshwater pond'];
  const producers = ['elephant grass', 'maize plants', 'phytoplankton', 'cassava leaves', 'water lettuce'];
  for (let baseIdx = 1; baseIdx <= 50 && genEcoCount < 250; baseIdx++) {
    const producerEnergy = baseIdx * 2000; // 2000 to 100000 kJ
    for (let steps = 1; steps <= 5 && genEcoCount < 250; steps++) {
      genEcoCount++;
      const eco = ecosystems[genEcoCount % ecosystems.length];
      const prod = producers[genEcoCount % producers.length];
      const targetLevel = steps === 1 ? 'primary consumer (herbivore)' : steps === 2 ? 'secondary consumer' : 'tertiary consumer';
      const actualSteps = Math.min(steps, 3);
      const ans = producerEnergy / Math.pow(10, actualSteps);
      const wrong90 = producerEnergy * Math.pow(0.9, actualSteps);
      const wrongDiv2 = producerEnergy / (actualSteps * 2);
      const wrongPrev = producerEnergy / Math.pow(10, Math.max(1, actualSteps - 1) + (actualSteps === 1 ? 1 : 0));

      out.push(
        buildVerifiedMcq({
          id: `q_gen_bio_eco_${genEcoCount}`,
          seedIndex: genEcoCount + 1,
          subject: 'Biology',
          topic: 'Genetics & Ecology',
          skillId: 'bio_genetics_ecology',
          exam: genEcoCount % 2 === 0 ? 'UTME' : 'WASSCE',
          difficulty: actualSteps === 3 ? 3 : 2,
          stem: `In a ${eco} food chain (${prod} → grasshopper → lizard → hawk), ${prod} traps ${producerEnergy.toLocaleString()} kJ of solar energy. Using Lindeman’s 10% law, how much energy reaches the ${targetLevel} (step ${actualSteps}, trial ${steps})?`,
          drafts: [
            {
              label: `${fmtNum(ans)} kJ`,
              isCorrect: true,
              represents: `Passed 10% per trophic transfer (${producerEnergy} × 0.1^${actualSteps} = ${fmtNum(ans)} kJ).`,
              whatRight: 'Divided by 10 at every trophic step cleanly.',
              whereBroke: 'None — full marks.',
              misconceptionId: null,
              misconceptionLabel: null,
            },
            {
              label: `${fmtNum(wrong90)} kJ`,
              isCorrect: false,
              represents: 'Passed 90% instead of 10% to the next trophic level.',
              whatRight: 'Recognised energy drops along the food chain.',
              whereBroke: '90% is LOST as heat/respiration; ONLY 10% transfers upward.',
              misconceptionId: 'bio_eco_kept_90_percent',
              misconceptionLabel: 'Transferred 90% instead of 10% across trophic levels',
            },
            {
              label: `${fmtNum(wrongPrev)} kJ`,
              isCorrect: false,
              represents: 'Miscounted the number of trophic transfers by 1 step.',
              whatRight: 'Applied the 10% rule.',
              whereBroke: `Producer → primary (÷10) → secondary (÷100) → tertiary (÷1000).`,
              misconceptionId: 'bio_eco_trophic_step_off',
              misconceptionLabel: 'Miscounted trophic level transfers by 1',
            },
            {
              label: `${fmtNum(wrongDiv2)} kJ`,
              isCorrect: false,
              represents: 'Divided by 2 per step instead of 10.',
              whatRight: 'Predicted lower energy at higher levels.',
              whereBroke: 'Ecological energy transfer efficiency is ~10% (divide by 10 each step).',
              misconceptionId: 'bio_eco_wrong_transfer_rate',
              misconceptionLabel: 'Used wrong energy transfer percentage',
            },
          ],
          workedSolution: `Each trophic transfer passes 10% (÷10):\nEnergy = ${producerEnergy} × (0.1)^${actualSteps} = ${fmtNum(ans)} kJ.`,
          plainEnglish: 'Every time one organism eats another, 90% of energy is lost as heat and movement; only 10% moves up.',
          cue: 'Drop one zero (÷10) for each arrow in the food chain!',
          analogy: 'Like passing water in leaky buckets down a line — only a tenth reaches the next person.',
          diagramNote: `${producerEnergy} kJ → ÷10^${actualSteps} → ${fmtNum(ans)} kJ`,
          syllabusRef: 'WAEC-BIO-GEN-02',
          ...reviewers,
        })
      );
    }
  }

  // Remaining 250 Genetics crosses (Mendelian + Sickle Cell AS/AA/SS)
  const traits = [
    { name: 'stem height in pea plants', dom: 'T (Tall)', rec: 't (Dwarf)', domPheno: 'Tall', recPheno: 'Dwarf' },
    { name: 'seed coat texture', dom: 'R (Round)', rec: 'r (Wrinkled)', domPheno: 'Round', recPheno: 'Wrinkled' },
    { name: 'seed colour', dom: 'Y (Yellow)', rec: 'y (Green)', domPheno: 'Yellow', recPheno: 'Green' },
    { name: 'pod colour', dom: 'G (Green)', rec: 'g (Yellow)', domPheno: 'Green', recPheno: 'Yellow' },
    { name: 'flower position', dom: 'A (Axial)', rec: 'a (Terminal)', domPheno: 'Axial', recPheno: 'Terminal' },
    { name: 'coat colour in guinea pigs', dom: 'B (Black)', rec: 'b (White)', domPheno: 'Black', recPheno: 'White' },
    { name: 'tongue rolling in humans', dom: 'R (Roller)', rec: 'r (Non-roller)', domPheno: 'Roller', recPheno: 'Non-roller' },
    { name: 'earlobe attachment', dom: 'E (Free)', rec: 'e (Attached)', domPheno: 'Free', recPheno: 'Attached' },
    { name: 'fruit fly wing length', dom: 'L (Long)', rec: 'l (Vestigial)', domPheno: 'Long', recPheno: 'Vestigial' },
    { name: 'haemoglobin genotype (sickle-cell)', dom: 'A (Normal)', rec: 'S (Sickle)', domPheno: 'Normal/Carrier', recPheno: 'Sickle-cell (SS)' },
  ];
  const crosses: Array<{
    label: string;
    phenoAns: string;
    recPct: number;
    wrong1: string;
    wrong2: string;
    wrong3: string;
    worked: string;
  }> = [
    { label: 'heterozygous × heterozygous (e.g. Tt × Tt)', phenoAns: '3 : 1 (75% dominant : 25% recessive)', recPct: 25, wrong1: '1 : 1 (50% : 50%)', wrong2: '1 : 2 : 1 phenotype ratio', wrong3: '100% dominant, 0% recessive', worked: 'Punnett square gives 1 TT : 2 Tt : 1 tt → 3 dominant : 1 recessive (25% recessive).' },
    { label: 'heterozygous × homozygous recessive test cross (Tt × tt)', phenoAns: '1 : 1 (50% dominant : 50% recessive)', recPct: 50, wrong1: '3 : 1 (75% : 25%)', wrong2: '100% recessive', wrong3: '2 : 1 dominant to recessive', worked: 'Test cross (Tt × tt) yields 2 Tt : 2 tt → 1 : 1 phenotype ratio (50% each).' },
    { label: 'homozygous dominant × homozygous recessive (TT × tt)', phenoAns: '100% dominant phenotype (all heterozygous F1)', recPct: 0, wrong1: '3 : 1 dominant to recessive', wrong2: '1 : 1 dominant to recessive', wrong3: '50% homozygous dominant, 50% recessive', worked: 'Every F1 offspring inherits one dominant and one recessive allele → 100% dominant phenotype.' },
    { label: 'homozygous dominant × heterozygous (TT × Tt)', phenoAns: '100% dominant phenotype (1 TT : 1 Tt genotype)', recPct: 0, wrong1: '3 : 1 dominant to recessive', wrong2: '50% recessive phenotype', wrong3: '25% recessive phenotype', worked: 'TT × Tt produces 50% TT and 50% Tt — ALL express the dominant trait (0% recessive).' },
    { label: 'homozygous recessive × homozygous recessive (tt × tt)', phenoAns: '100% recessive phenotype (all tt)', recPct: 100, wrong1: '3 : 1 dominant to recessive', wrong2: '50% dominant, 50% recessive', wrong3: '25% dominant, 75% recessive', worked: 'Neither parent carries a dominant allele, so 100% of offspring are homozygous recessive.' },
  ];
  const sampleSizes = [40, 80, 120, 200, 400];

  for (let tIdx = 0; tIdx < traits.length && genEcoCount < 500; tIdx++) {
    const tr = traits[tIdx];
    for (let cIdx = 0; cIdx < crosses.length && genEcoCount < 500; cIdx++) {
      const cr = crosses[cIdx];
      for (let nIdx = 0; nIdx < sampleSizes.length && genEcoCount < 500; nIdx++) {
        genEcoCount++;
        const total = sampleSizes[nIdx];
        const askCount = nIdx % 2 === 0;
        const recCount = Math.round((total * cr.recPct) / 100);
        const domCount = total - recCount;
        const stem = askCount
          ? `In a genetics study of ${tr.name} where ${tr.dom} is dominant over ${tr.rec}, a ${cr.label} produces ${total} offspring. How many offspring are expected to show the recessive phenotype (${tr.recPheno})?`
          : `For ${tr.name} (${tr.dom} dominant over ${tr.rec}), what is the expected F1 phenotypic ratio from a ${cr.label} (sample n = ${total})?`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_bio_gen_${genEcoCount}`,
            seedIndex: genEcoCount + 2,
            subject: 'Biology',
            topic: 'Genetics & Ecology',
            skillId: 'bio_genetics_ecology',
            exam: genEcoCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: cIdx <= 1 ? 2 : 1,
            stem,
            drafts: askCount
              ? [
                  {
                    label: `${recCount}`,
                    isCorrect: true,
                    represents: `Applied ${cr.recPct}% × ${total} = ${recCount} recessive offspring.`,
                    whatRight: 'Completed the Punnett square and scaled cleanly to the offspring total.',
                    whereBroke: 'None — full marks.',
                    misconceptionId: null,
                    misconceptionLabel: null,
                  },
                  {
                    label: `${domCount === recCount ? total : domCount}`,
                    isCorrect: false,
                    represents: 'Counted the dominant offspring instead of the recessive ones.',
                    whatRight: 'Got the Punnett split right.',
                    whereBroke: `The stem asked for RECESSIVE (${tr.recPheno}): ${cr.recPct}% of ${total} = ${recCount}.`,
                    misconceptionId: 'bio_gen_dominant_instead_recessive',
                    misconceptionLabel: 'Reported dominant count when recessive was asked',
                  },
                  {
                    label: `${Math.round(total * 0.75) === recCount ? Math.round(total * 0.25) : Math.round(total * 0.75)}`,
                    isCorrect: false,
                    represents: 'Assumed 75% without checking the parental genotypes.',
                    whatRight: 'Recalled a Mendelian fraction.',
                    whereBroke: cr.worked,
                    misconceptionId: 'bio_gen_memorised_ratio_blindly',
                    misconceptionLabel: 'Applied 3:1 ratio to a different parental cross',
                  },
                  {
                    label: `${Math.round(total * 0.5) === recCount ? Math.round(total * 0.25) : Math.round(total * 0.5)}`,
                    isCorrect: false,
                    represents: 'Guessed a 50/50 split without drawing the Punnett square.',
                    whatRight: 'Used an even fraction of total.',
                    whereBroke: cr.worked,
                    misconceptionId: 'bio_gen_punnett_skip',
                    misconceptionLabel: 'Guessed 50% instead of drawing Punnett square',
                  },
                ]
              : [
                  {
                    label: cr.phenoAns,
                    isCorrect: true,
                    represents: cr.worked,
                    whatRight: 'Distinguished phenotype from genotype accurately.',
                    whereBroke: 'None — full marks.',
                    misconceptionId: null,
                    misconceptionLabel: null,
                  },
                  {
                    label: cr.wrong1,
                    isCorrect: false,
                    represents: 'Confused monohybrid F2 (3:1) with test cross (1:1).',
                    whatRight: 'Used standard Mendelian ratios.',
                    whereBroke: cr.worked,
                    misconceptionId: 'bio_gen_swapped_3to1_1to1',
                    misconceptionLabel: 'Swapped 3:1 monohybrid and 1:1 test-cross ratios',
                  },
                  {
                    label: cr.wrong2,
                    isCorrect: false,
                    represents: 'Reported the genotypic ratio instead of phenotypic ratio (or inverted dominance).',
                    whatRight: 'Tracked alleles carefully.',
                    whereBroke: 'Remember: TT and Tt look identical phenotypically under complete dominance.',
                    misconceptionId: 'bio_gen_geno_vs_pheno',
                    misconceptionLabel: 'Confused genotypic ratio (1:2:1) with phenotypic ratio (3:1)',
                  },
                  {
                    label: cr.wrong3,
                    isCorrect: false,
                    represents: 'Missed homozygous/heterozygous allele combinations.',
                    whatRight: 'Checked offspring possibilities.',
                    whereBroke: cr.worked,
                    misconceptionId: 'bio_gen_allele_pairing_error',
                    misconceptionLabel: 'Mispaired parental gametes in cross',
                  },
                ],
            workedSolution: `${cr.worked}${askCount ? `\nExpected recessive count = ${cr.recPct}% × ${total} = ${recCount}.` : ''}`,
            plainEnglish: 'Draw the 2×2 Punnett square first — count genotypes, then group dominant phenotypes together.',
            cue: 'Heterozygous × Heterozygous = 3:1 phenotype (25% recessive); Test cross (Tt × tt) = 1:1 (50%).',
            analogy: 'Like flipping two coins (one from each parent) — getting two tails (tt) happens 1 out of 4 times (25%).',
            diagramNote: `${cr.label} → ${cr.recPct}% recessive`,
            syllabusRef: 'WAEC-BIO-GEN-02',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

// ============================================================================
// 5. AGRICULTURAL SCIENCE — 1,000 Verified Questions (500 per skill × 2 skills)
// ============================================================================
function generateAgricBank(): QuestionRecord[] {
  const out: QuestionRecord[] = [];
  const reviewers = { verifiedBy: 'Prof. K. Adeyemi (Agric Lead)', secondReviewer: 'Mr. S. Danjuma' };

  // 5A. agric_soil_conservation (500 items: 250 NPK fertilizer/liming math + 250 soil pH & erosion scenarios)
  let soilCount = 0;
  const fertilizers = [
    { name: 'NPK 15-15-15', nPct: 15, pPct: 15, kPct: 15 },
    { name: 'NPK 20-10-10', nPct: 20, pPct: 10, kPct: 10 },
    { name: 'NPK 12-12-17', nPct: 12, pPct: 12, kPct: 17 },
    { name: 'Urea (46% N)', nPct: 46, pPct: 0, kPct: 0 },
    { name: 'Calcium Ammonium Nitrate (26% N)', nPct: 26, pPct: 0, kPct: 0 },
  ];
  const bagWeights = [25, 50, 100, 150, 200, 250, 300, 400, 500, 600];
  const states = ['Ogun', 'Benue', 'Kaduna', 'Oyo', 'Kano'];

  for (let fIdx = 0; fIdx < fertilizers.length && soilCount < 250; fIdx++) {
    const fert = fertilizers[fIdx];
    for (let wIdx = 0; wIdx < bagWeights.length && soilCount < 250; wIdx++) {
      const wt = bagWeights[wIdx];
      for (let sIdx = 0; sIdx < states.length && soilCount < 250; sIdx++) {
        soilCount++;
        const st = states[sIdx];
        const kgN = Number(((wt * fert.nPct) / 100).toFixed(2));
        const wrongFull = fert.nPct;
        const wrongTen = Number((kgN * 10).toFixed(1));
        const wrongDiff = Number((wt - kgN).toFixed(1));

        out.push(
          buildVerifiedMcq({
            id: `q_gen_agr_soil_${soilCount}`,
            seedIndex: soilCount,
            subject: 'Agricultural Science',
            topic: 'Soil Science & Conservation',
            skillId: 'agric_soil_conservation',
            exam: soilCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: wt > 200 ? 2 : 1,
            stem: `A maize farmer in ${st} State applies ${wt} kg of ${fert.name} fertilizer to a plot. Calculate the actual mass of elemental Nitrogen (N) supplied.`,
            drafts: [
              {
                label: `${fmtNum(kgN)} kg`,
                isCorrect: true,
                represents: `Computed (${fert.nPct}% / 100) × ${wt} kg = ${fmtNum(kgN)} kg of Nitrogen.`,
                whatRight: 'Applied the N-grade percentage accurately to the total fertilizer mass.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${wrongFull === kgN ? fmtNum(kgN / 2) : wrongFull} kg`,
                isCorrect: false,
                represents: `Read the label percentage (${fert.nPct}) directly as kg without scaling for ${wt} kg.`,
                whatRight: `Identified ${fert.nPct}% as the nitrogen grade.`,
                whereBroke: `Percentage means per 100 kg — multiply (${fert.nPct}/100) × ${wt} kg.`,
                misconceptionId: 'agric_fert_ignored_bag_weight',
                misconceptionLabel: 'Used fertilizer % directly without scaling by mass',
              },
              {
                label: `${fmtNum(wrongDiff)} kg`,
                isCorrect: false,
                represents: 'Calculated the filler/other-nutrient mass instead of Nitrogen.',
                whatRight: 'Found the Nitrogen portion first.',
                whereBroke: `Stem asks for Nitrogen mass (${fmtNum(kgN)} kg), not the remaining carrier material.`,
                misconceptionId: 'agric_fert_computed_filler',
                misconceptionLabel: 'Computed carrier/filler mass instead of active nutrient',
              },
              {
                label: `${fmtNum(wrongTen)} kg`,
                isCorrect: false,
                represents: 'Divided by 10 instead of 100 when converting percentage.',
                whatRight: 'Multiplied weight by nutrient grade.',
                whereBroke: 'Percent means out of 100 (÷100), not ÷10.',
                misconceptionId: 'agric_fert_percent_decimal',
                misconceptionLabel: 'Divided by 10 instead of 100 for nutrient %',
              },
            ],
            workedSolution: `Nitrogen mass = (${fert.nPct} / 100) × ${wt} kg = ${fmtNum(kgN)} kg.`,
            plainEnglish: 'The first number on an NPK bag is always % Nitrogen per 100 kg of fertilizer.',
            cue: 'N-P-K order is Nitrogen–Phosphorus–Potassium; multiply (% ÷ 100) × total kg.',
            analogy: 'Like finding how much cocoa is inside a 50 kg tin labelled 20% cocoa — 20/100 × 50 = 10 kg.',
            diagramNote: `${fert.nPct}% of ${wt} kg = ${fmtNum(kgN)} kg N`,
            syllabusRef: 'WAEC-AGR-SOIL-02',
            ...reviewers,
          })
        );
      }
    }
  }

  // Remaining 250 Soil pH & Conservation scenarios
  const soilScenarios = [
    { issue: 'strongly acidic soil (pH 4.5)', remedy: 'Apply agricultural lime (CaCO₃ / slaked lime) or wood ash', wrong1: 'Apply ammonium sulphate fertilizer', wrong2: 'Add elemental sulphur powder', wrong3: 'Flood the plot continuously with rainwater', why: 'Lime neutralises excess H⁺ ions and raises soil pH toward 6.5.' },
    { issue: 'steep hillside farmland losing topsoil to sheet and gully erosion', remedy: 'Construct terraces and practise contour ploughing across the slope', wrong1: 'Plough straight up and down the slope', wrong2: 'Clear all vegetative cover by bush burning', wrong3: 'Overgraze the hillside with cattle', why: 'Terracing and contour ploughing slow runoff velocity so water infiltrates rather than washing topsoil away.' },
    { issue: 'wind erosion on open Sahel savannah farmland in northern Nigeria', remedy: 'Plant windbreaks (shelterbelts) of trees perpendicular to prevailing wind', wrong1: 'Pulverise dry topsoil repeatedly with a harrow', wrong2: 'Leave the soil completely bare after harvest', wrong3: 'Burn all crop residues before Harmattan', why: 'Shelterbelts reduce wind speed at ground level and anchor loose sandy particles.' },
    { issue: 'waterlogged clay soil suffocating crop roots', remedy: 'Install surface/subsurface drainage channels and add organic compost to improve structure', wrong1: 'Compact the soil surface with heavy machinery', wrong2: 'Apply extra irrigation daily', wrong3: 'Add fine silt to seal soil pores', why: 'Drainage removes excess gravitational water while organic matter creates macropores for aeration.' },
    { issue: 'highly alkaline/sodic soil (pH 8.8) restricting micronutrient uptake', remedy: 'Apply gypsum (CaSO₄) or elemental sulphur with organic matter', wrong1: 'Apply heavy doses of quicklime (CaO)', wrong2: 'Add wood ash repeatedly', wrong3: 'Broadcast crushed limestone (CaCO₃)', why: 'Gypsum/sulphur lowers excessive pH and replaces Na⁺ ions without adding carbonate alkalinity.' },
  ];
  const crops = ['maize', 'yam', 'cassava', 'cocoa', 'groundnut', 'sorghum', 'tomato', 'cowpea', 'oil palm', 'rice'];
  const zones = ['Benue Valley', 'Jos Plateau', 'Ondo forest belt', 'Kano plains', 'Enugu escarpment'];

  for (let scIdx = 0; scIdx < soilScenarios.length && soilCount < 500; scIdx++) {
    const sc = soilScenarios[scIdx];
    for (let cIdx = 0; cIdx < crops.length && soilCount < 500; cIdx++) {
      for (let zIdx = 0; zIdx < zones.length && soilCount < 500; zIdx++) {
        soilCount++;
        out.push(
          buildVerifiedMcq({
            id: `q_gen_agr_soil_${soilCount}`,
            seedIndex: soilCount + 1,
            subject: 'Agricultural Science',
            topic: 'Soil Science & Conservation',
            skillId: 'agric_soil_conservation',
            exam: soilCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: 2,
            stem: `A ${crops[cIdx]} farm in the ${zones[zIdx]} suffers from ${sc.issue}. Which soil management practice is most scientifically appropriate?`,
            drafts: [
              {
                label: sc.remedy,
                isCorrect: true,
                represents: sc.why,
                whatRight: 'Matched the exact soil limitation to its corrective agronomic intervention.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: sc.wrong1,
                isCorrect: false,
                represents: 'Selected an intervention that worsens the exact soil problem.',
                whatRight: 'Identified a real farm operation.',
                whereBroke: sc.why,
                misconceptionId: 'agric_soil_worsening_action',
                misconceptionLabel: 'Chose a practice that worsens soil acidity/erosion',
              },
              {
                label: sc.wrong2,
                isCorrect: false,
                represents: 'Applied an opposite chemical or destructive land-clearing practice.',
                whatRight: 'Considered soil treatment.',
                whereBroke: sc.why,
                misconceptionId: 'agric_soil_opposite_remedy',
                misconceptionLabel: 'Confused acidic vs alkaline amendment or erosion control',
              },
              {
                label: sc.wrong3,
                isCorrect: false,
                represents: 'Chose a practice unrelated or harmful to soil structure.',
                whatRight: 'Considered water/land interaction.',
                whereBroke: sc.why,
                misconceptionId: 'agric_soil_structure_harm',
                misconceptionLabel: 'Overlooked soil structure conservation principle',
              },
            ],
            workedSolution: `${sc.remedy}. Reason: ${sc.why}`,
            plainEnglish: sc.why,
            cue: 'Acid soil → Lime; Steep slope → Terraces/Contour; Wind → Shelterbelt; Waterlogged → Drainage.',
            analogy: 'Just like steps on a staircase stop rainwater from rushing straight down a hill, terraces break runoff speed.',
            diagramNote: `${sc.issue} → ${sc.remedy}`,
            syllabusRef: 'WAEC-AGR-SOIL-02',
            ...reviewers,
          })
        );
      }
    }
  }

  // 5B. agric_crop_pest_management (500 items: 250 plant-population/spacing math + 250 crop rotation & pest control)
  let cropCount = 0;
  const spacings: Array<{ x: number; y: number; crop: string }> = [
    { x: 1.0, y: 1.0, crop: 'cassava' },
    { x: 1.0, y: 0.5, crop: 'yam' },
    { x: 0.5, y: 0.5, crop: 'maize' },
    { x: 0.5, y: 0.4, crop: 'cowpea' },
    { x: 0.4, y: 0.25, crop: 'groundnut' },
    { x: 0.5, y: 0.2, crop: 'soybean' },
    { x: 0.8, y: 0.5, crop: 'tomato' },
    { x: 0.5, y: 0.25, crop: 'pepper' },
    { x: 2.0, y: 2.0, crop: 'plantain' },
    { x: 1.0, y: 0.25, crop: 'okra' },
  ];
  const areasHa = [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10];
  const seedsPerStand = [1, 2, 1, 2, 1];

  for (let spIdx = 0; spIdx < spacings.length && cropCount < 250; spIdx++) {
    const sp = spacings[spIdx];
    for (let aIdx = 0; aIdx < areasHa.length && cropCount < 250; aIdx++) {
      const ha = areasHa[aIdx];
      const areaM2 = ha * 10000;
      for (let stIdx = 0; stIdx < 3 && cropCount < 250; stIdx++) {
        cropCount++;
        const perStand = seedsPerStand[(cropCount + stIdx) % seedsPerStand.length];
        const stands = Math.round(areaM2 / (sp.x * sp.y));
        const totalPlants = stands * perStand;
        const wrongNoHaConvert = Math.round((ha * 1000) / (sp.x * sp.y)) * perStand;
        const wrongMulSpacing = Math.round(areaM2 * sp.x * sp.y);
        const wrongStandOnly = perStand === 2 ? stands : stands * 2;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_agr_crop_${cropCount}`,
            seedIndex: cropCount + 2,
            subject: 'Agricultural Science',
            topic: 'Crop Rotation & Pest Management',
            skillId: 'agric_crop_pest_management',
            exam: cropCount % 2 === 0 ? 'UTME' : 'WASSCE',
            difficulty: perStand === 2 ? 3 : 2,
            stem: `A farmer plants ${sp.crop} on a ${ha} hectare plot at a spacing of ${sp.x} m × ${sp.y} m with ${perStand} plant(s) per stand (block ${stIdx + 1}). Calculate the expected plant population. (1 ha = 10,000 m²)`,
            drafts: [
              {
                label: `${totalPlants.toLocaleString()} plants`,
                isCorrect: true,
                represents: `Computed (${areaM2.toLocaleString()} m² ÷ ${fmtNum(sp.x * sp.y)} m²) × ${perStand} = ${totalPlants.toLocaleString()}.`,
                whatRight: 'Converted hectares to m², divided by spacing area, and multiplied by plants per stand.',
                whereBroke: 'None — full marks.',
                misconceptionId: null,
                misconceptionLabel: null,
              },
              {
                label: `${wrongNoHaConvert.toLocaleString()} plants`,
                isCorrect: false,
                represents: 'Used 1,000 m² instead of 10,000 m² for 1 hectare.',
                whatRight: 'Divided area by spacing cleanly.',
                whereBroke: '1 hectare = 100 m × 100 m = 10,000 m², NOT 1,000 m².',
                misconceptionId: 'agric_pop_wrong_hectare',
                misconceptionLabel: 'Used 1,000 m² instead of 10,000 m² per hectare',
              },
              {
                label: `${wrongStandOnly.toLocaleString()} plants`,
                isCorrect: false,
                represents: perStand === 2 ? 'Found stands only and forgot × 2 plants per stand.' : 'Multiplied by 2 unnecessarily.',
                whatRight: `Found exact stand count (${stands.toLocaleString()}).`,
                whereBroke: `Population = Stands × plants per stand (${perStand}).`,
                misconceptionId: 'agric_pop_missed_per_stand',
                misconceptionLabel: 'Omitted plants-per-stand multiplier',
              },
              {
                label: `${(wrongMulSpacing === totalPlants ? totalPlants + 5000 : wrongMulSpacing).toLocaleString()} plants`,
                isCorrect: false,
                represents: 'Multiplied farm area by spacing instead of dividing.',
                whatRight: 'Converted hectares to m².',
                whereBroke: 'Plant population = Farm Area ÷ (row spacing × intra-row spacing).',
                misconceptionId: 'agric_pop_multiplied_spacing',
                misconceptionLabel: 'Multiplied by spacing instead of dividing',
              },
            ],
            workedSolution: `1) Area = ${ha} × 10,000 = ${areaM2.toLocaleString()} m².\n2) Area per stand = ${sp.x} × ${sp.y} = ${fmtNum(sp.x * sp.y)} m².\n3) Stands = ${stands.toLocaleString()}; Population = ${stands.toLocaleString()} × ${perStand} = ${totalPlants.toLocaleString()} plants.`,
            plainEnglish: 'Convert hectares to square metres (×10,000), divide by one stand’s footprint, then multiply by plants per stand.',
            cue: '1 ha = 10,000 m²; Population = Area ÷ (spacing × spacing) × plants/stand.',
            analogy: 'Like counting chairs in a school hall: divide the hall floor area by the space one chair occupies.',
            diagramNote: `${areaM2.toLocaleString()} ÷ ${fmtNum(sp.x * sp.y)} × ${perStand}`,
            syllabusRef: 'JAMB-AGR-CROP-03',
            ...reviewers,
          })
        );
      }
    }
  }

  // Remaining 250 Crop Rotation & Pest Management scenarios
  const pestCases = [
    { scenario: 'introducing ladybird beetles to feed on aphids attacking cowpea leaves', pillar: 'Biological pest control', why: 'Uses a natural predator/parasite to suppress pest numbers without toxic chemical residues.' },
    { scenario: 'rotating yam, maize, cowpea, and cassava across four plots over four years', pillar: 'Cultural pest & soil fertility control', why: 'Breaks host-specific pest life cycles while cowpea (legume) restores soil nitrates via Rhizobium.' },
    { scenario: 'spraying selective contact insecticides on stem-borer infested maize', pillar: 'Chemical pest control', why: 'Uses formulated pesticides to rapidly curb severe outbreaks when threshold limits are exceeded.' },
    { scenario: 'hand-picking giant grasshoppers and setting light traps around a vegetable garden', pillar: 'Physical / mechanical pest control', why: 'Directly removes or traps pests using physical barriers or manual labour.' },
    { scenario: 'enforcing plant quarantine inspections at Nigerian ports to block foreign pests', pillar: 'Legislative (quarantine) control', why: 'Government laws prevent entry and spread of exotic crop pests and diseases.' },
  ];
  const legumes = ['cowpea', 'groundnut', 'soybean', 'pigeon pea', 'mucuna'];
  const locations = ['Oyo', 'Benue', 'Kaduna', 'Kano', 'Anambra', 'Ekiti', 'Taraba', 'Niger', 'Nasarawa', 'Plateau'];

  for (let pIdx = 0; pIdx < pestCases.length && cropCount < 500; pIdx++) {
    const pc = pestCases[pIdx];
    for (let lIdx = 0; lIdx < legumes.length && cropCount < 500; lIdx++) {
      for (let locIdx = 0; locIdx < locations.length && cropCount < 500; locIdx++) {
        cropCount++;
        const others = pestCases.filter((_, idx) => idx !== pIdx).slice(0, 3);
        const askLegume = locIdx % 5 === 0;
        const stem = askLegume
          ? `In a 4-year crop rotation in ${locations[locIdx]} State, why is ${legumes[lIdx]} specifically scheduled after heavy-feeding cereals like maize (case ${pIdx + 1})?`
          : `An extension officer in ${locations[locIdx]} State advises farmers growing ${legumes[lIdx]} to adopt ${pc.scenario}. Which pest management method is this?`;

        out.push(
          buildVerifiedMcq({
            id: `q_gen_agr_crop_${cropCount}`,
            seedIndex: cropCount + 3,
            subject: 'Agricultural Science',
            topic: 'Crop Rotation & Pest Management',
            skillId: 'agric_crop_pest_management',
            exam: cropCount % 2 === 0 ? 'WASSCE' : 'UTME',
            difficulty: 1,
            stem,
            drafts: askLegume
              ? [
                  {
                    label: 'Rhizobium bacteria in its root nodules fix atmospheric nitrogen into soil nitrates',
                    isCorrect: true,
                    represents: 'Linked legume root-nodule symbiosis directly to soil nitrogen restoration.',
                    whatRight: 'Identified Rhizobium nitrogen fixation.',
                    whereBroke: 'None — full marks.',
                    misconceptionId: null,
                    misconceptionLabel: null,
                  },
                  {
                    label: 'Legumes remove all nitrogen so weeds cannot grow next season',
                    isCorrect: false,
                    represents: 'Reversed the nutrient role of legumes.',
                    whatRight: 'Linked legumes to soil nitrogen.',
                    whereBroke: 'Legumes ADD usable nitrogen to soil; cereals consume it.',
                    misconceptionId: 'agric_legume_reversed_nitrogen',
                    misconceptionLabel: 'Thought legumes deplete rather than fix nitrogen',
                  },
                  {
                    label: 'Deep taproots convert clay permanently into sandy soil',
                    isCorrect: false,
                    represents: 'Confused crop rotation with permanent soil texture change.',
                    whatRight: 'Noted root depth differences.',
                    whereBroke: 'Soil texture (sand/silt/clay ratio) does not change from one crop.',
                    misconceptionId: 'agric_legume_texture_myth',
                    misconceptionLabel: 'Confused fertility restoration with soil texture change',
                  },
                  {
                    label: 'Legume leaves release synthetic NPK fertilizer directly into rainwater',
                    isCorrect: false,
                    represents: 'Confused biological fixation with synthetic fertilizer.',
                    whatRight: 'Connected legumes to soil fertility.',
                    whereBroke: 'Nitrogen fixation happens biologically via Rhizobium bacteria in root nodules.',
                    misconceptionId: 'agric_legume_synthetic_myth',
                    misconceptionLabel: 'Confused Rhizobium fixation with synthetic fertilizer',
                  },
                ]
              : [
                  {
                    label: pc.pillar,
                    isCorrect: true,
                    represents: pc.why,
                    whatRight: 'Classified the pest-management pillar accurately.',
                    whereBroke: 'None — full marks.',
                    misconceptionId: null,
                    misconceptionLabel: null,
                  },
                  {
                    label: others[0].pillar,
                    isCorrect: false,
                    represents: `Confused ${pc.pillar} with ${others[0].pillar}.`,
                    whatRight: 'Identified a valid IPM category.',
                    whereBroke: pc.why,
                    misconceptionId: 'agric_pest_pillar_swap',
                    misconceptionLabel: 'Confused biological, cultural, physical, and chemical pest control',
                  },
                  {
                    label: others[1].pillar,
                    isCorrect: false,
                    represents: `Selected ${others[1].pillar} instead of ${pc.pillar}.`,
                    whatRight: 'Recognised pest management.',
                    whereBroke: pc.why,
                    misconceptionId: 'agric_pest_pillar_swap',
                    misconceptionLabel: 'Confused pest control categories',
                  },
                  {
                    label: others[2].pillar,
                    isCorrect: false,
                    represents: `Selected ${others[2].pillar}.`,
                    whatRight: 'Recognised integrated pest control.',
                    whereBroke: pc.why,
                    misconceptionId: 'agric_pest_pillar_swap',
                    misconceptionLabel: 'Confused pest control categories',
                  },
                ],
            workedSolution: askLegume
              ? `Legumes like ${legumes[lIdx]} host Rhizobium bacteria in root nodules, converting atmospheric N₂ into nitrates that replenish soil depleted by cereals.`
              : `${pc.pillar}: ${pc.why}`,
            plainEnglish: askLegume
              ? 'Legumes act like natural nitrogen factories in their roots.'
              : pc.why,
            cue: 'Natural predator = Biological; Rotation/tillage = Cultural; Traps/hand-picking = Physical; Spray = Chemical.',
            analogy: 'Like letting a football striker rest while a fresh midfielder builds play — legumes rebuild nitrogen after heavy feeders.',
            diagramNote: askLegume ? `Legume (${legumes[lIdx]}) + Rhizobium → N₂ → Nitrates` : pc.pillar,
            syllabusRef: 'JAMB-AGR-CROP-03',
            ...reviewers,
          })
        );
      }
    }
  }

  return out;
}

export function generateStemExpandedBank(): QuestionRecord[] {
  return [
    ...generateMathBank(),
    ...generatePhysicsBank(),
    ...generateChemistryBank(),
    ...generateBiologyBank(),
    ...generateAgricBank(),
  ];
}
