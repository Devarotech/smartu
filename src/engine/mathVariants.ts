import type { QuestionRecord } from './types';

/**
 * Deterministic code-computed maths variant generator.
 * Guarantees mathematically verified answer keys and exact option distractors
 * without relying on an LLM to do arithmetic.
 */
export function generateLogarithmVariant(params: {
  basePrime: 2 | 3 | 5 | 7;
  exponent: 2 | 3;
  powerOfTen: 2 | 3 | 4;
}): QuestionRecord {
  const logLookup: Record<number, number> = {
    2: 0.301,
    3: 0.4771,
    5: 0.699,
    7: 0.8451,
  };

  const { basePrime, exponent, powerOfTen } = params;
  const logBase = logLookup[basePrime];
  const leadingCoeff = Math.pow(basePrime, exponent);
  const fullNumber = leadingCoeff * Math.pow(10, powerOfTen);

  const round4 = (n: number) => Number(n.toFixed(4)).toFixed(4);

  const correctVal = round4(exponent * logBase + powerOfTen);
  const missedPowerVal = round4(logBase + powerOfTen); // treated leadingCoeff as basePrime
  const wrongTenVal = round4(exponent * logBase + (powerOfTen - 1)); // off-by-one zero count
  const forgotTenVal = round4(exponent * logBase); // forgot 10^k completely

  const id = `gen_math_log_${basePrime}_${exponent}_${powerOfTen}`;

  return {
    id,
    subject: 'Mathematics',
    topic: 'Logarithms',
    skillId: 'math_log_product_law',
    exam: 'UTME',
    format: 'utme_objective',
    difficulty: 2,
    stem: `If log₁₀${basePrime} = ${logBase.toFixed(4)}, find log₁₀${fullNumber}.`,
    options: {
      A: missedPowerVal,
      B: correctVal,
      C: wrongTenVal,
      D: forgotTenVal,
    },
    correctOption: 'B',
    optionExplanations: {
      A: {
        option: 'A',
        label: missedPowerVal,
        represents: `Treated ${leadingCoeff} as ${basePrime}¹ instead of ${basePrime}^${exponent}, computing log₁₀${basePrime} + ${powerOfTen}.`,
        whatRight: `You counted the ${powerOfTen} zeros (10^${powerOfTen}) correctly.`,
        whereBroke: `You did not rewrite ${leadingCoeff} as ${basePrime}^${exponent} and multiply log₁₀${basePrime} by ${exponent}.`,
        misconceptionId: 'math_log_missed_power_factor',
        misconceptionLabel: 'Missed rewriting the leading digit as a power of the given base',
      },
      B: {
        option: 'B',
        label: correctVal,
        represents: `Correctly factored ${fullNumber} = ${basePrime}^${exponent} × 10^${powerOfTen} and applied product and power laws.`,
        whatRight: 'Every step is accurate: factorisation, power law, and counting zeros.',
        whereBroke: 'None — full method correct.',
        misconceptionId: null,
        misconceptionLabel: null,
      },
      C: {
        option: 'C',
        label: wrongTenVal,
        represents: `Used 10^${powerOfTen - 1} instead of 10^${powerOfTen} while applying the power law to ${leadingCoeff}.`,
        whatRight: `You correctly got ${exponent} × log₁₀${basePrime} = ${forgotTenVal}.`,
        whereBroke: `You miscounted the zeros in ${fullNumber}; there are ${powerOfTen} zeros, so add ${powerOfTen}, not ${powerOfTen - 1}.`,
        misconceptionId: 'math_log_miscounted_power_of_ten',
        misconceptionLabel: 'Miscounted the power of 10 zeros',
      },
      D: {
        option: 'D',
        label: forgotTenVal,
        represents: `Computed only log₁₀${leadingCoeff} = ${exponent}(${logBase.toFixed(4)}) and dropped the 10^${powerOfTen} factor.`,
        whatRight: `You accurately applied the power law to find log₁₀${leadingCoeff}.`,
        whereBroke: `You left out + log₁₀(10^${powerOfTen}) = +${powerOfTen}.`,
        misconceptionId: 'math_log_dropped_ten_power',
        misconceptionLabel: 'Forgot to add the log of the power of 10',
      },
    },
    workedSolution: `${fullNumber} = ${leadingCoeff} × 10^${powerOfTen} = ${basePrime}^${exponent} × 10^${powerOfTen}.\nlog₁₀(${fullNumber}) = ${exponent}·log₁₀(${basePrime}) + log₁₀(10^${powerOfTen}) = ${exponent}(${logBase.toFixed(4)}) + ${powerOfTen} = ${correctVal}.`,
    plainEnglish:
      'Split large numbers into the given base raised to a power times a power of 10, then add their logs.',
    cue: 'Break the number into the given base number and powers of 10.',
    analogy:
      'Like a Balogun market trader counting full cartons (powers of 10) separately from the packs inside each carton (powers of the base), then adding both totals.',
    diagramNote: `${fullNumber} -> [${basePrime}^${exponent}] × [10^${powerOfTen}] -> ${exponent}(${logBase.toFixed(4)}) + ${powerOfTen} = ${correctVal}`,
    markingScheme: null,
    twinQuestionId: 'q_math_log_1',
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'original_smartyou_deterministic',
    verifiedBy: 'deterministic_code_verifier',
    secondReviewer: null,
    verifiedAt: null,
    syllabusRef: 'JAMB-MATH-NUM-03',
    status: 'draft', // Must still pass second-person check before publishing!
  };
}

/**
 * Deterministic quadratic equation generator with exact integer/fractional roots.
 */
export function generateQuadraticVariant(params: {
  a: number;
  root1: number;
  root2Numerator: number; // root2 = root2Numerator / a
}): QuestionRecord {
  const { a, root1, root2Numerator } = params;
  // (ax - root2Numerator)(x - root1) = a x^2 - (a*root1 + root2Numerator)x + root1*root2Numerator = 0
  const b = -(a * root1 + root2Numerator);
  const c = root1 * root2Numerator;
  const bStr = b >= 0 ? `+ ${b}x` : `− ${Math.abs(b)}x`;
  const cStr = c >= 0 ? `+ ${c}` : `− ${Math.abs(c)}`;
  const root2Str = `${root2Numerator}/${a}`;
  const id = `gen_math_quad_${a}_${root1}_${root2Numerator}`;

  return {
    id,
    subject: 'Mathematics',
    topic: 'Quadratic Equations',
    skillId: 'math_quadratic_roots',
    exam: 'WASSCE',
    format: 'wassce_theory',
    difficulty: 2,
    stem: `Solve the quadratic equation ${a}x² ${bStr} ${cStr} = 0. Show all steps clearly.`,
    options: null,
    correctOption: `x = ${root1} or x = ${root2Str}`,
    optionExplanations: {
      THEORY: {
        option: 'THEORY',
        label: `x = ${root1} or x = ${root2Str}`,
        represents: 'Full WASSCE theory response.',
        whatRight: 'Awarded M1 for valid factorisation or quadratic formula substitution.',
        whereBroke: 'Common mistake: giving only one root or flipping the sign inside the linear bracket.',
        misconceptionId: 'math_quad_missing_second_root',
        misconceptionLabel: 'Gave only one root or inverted bracket sign',
      },
    },
    workedSolution: `Factorise: (${a}x ${root2Numerator >= 0 ? `− ${root2Numerator}` : `+ ${Math.abs(root2Numerator)}`})(x ${root1 >= 0 ? `− ${root1}` : `+ ${Math.abs(root1)}`}) = 0.\nTherefore x = ${root1} or x = ${root2Str}.`,
    alternativeMethods: ['Quadratic formula: x = (−b ± √(b² − 4ac)) / 2a', 'Completing the square'],
    plainEnglish: 'A quadratic equation always has two roots (which may be equal). Set each factor to zero separately.',
    cue: 'Look for ax² + bx + c = 0; check that your two roots multiply to c/a.',
    analogy: 'Like checking both doors of a danfo before saying the bus is empty — checking only one factor leaves a root behind.',
    diagramNote: `Factors -> (${a}x - ${root2Numerator})(x - ${root1}) = 0`,
    markingScheme: [
      {
        code: 'M1',
        description: 'Valid factorisation or correct substitution into quadratic formula',
        marks: 1,
        acceptedPatterns: [`(${a}x`, 'formula', 'b^2', 'b²', 'sqrt'],
      },
      {
        code: 'A1',
        description: `First root x = ${root1}`,
        marks: 1,
        acceptedPatterns: [`x=${root1}`, `x = ${root1}`],
      },
      {
        code: 'A1',
        description: `Second root x = ${root2Str}`,
        marks: 1,
        acceptedPatterns: [`x=${root2Str}`, `x = ${root2Str}`, String(root2Numerator / a)],
      },
    ],
    twinQuestionId: 'q_math_quad_theory_1',
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'original_smartyou_deterministic',
    verifiedBy: 'deterministic_code_verifier',
    secondReviewer: null,
    verifiedAt: null,
    syllabusRef: 'WAEC-MATH-ALG-02',
    status: 'draft',
  };
}

/**
 * Deterministic Physics Kinematics variant generator (u = 0, uniform acceleration).
 * Computes exact displacement s = 1/2 a t^2 and exact Amina (v*t) & Chidi (1/2 a t) distractors.
 */
export function generateKinematicsVariant(params: {
  accel: number;
  timeSec: number;
}): QuestionRecord {
  const accel = Math.max(2, Math.min(10, Math.round(params.accel)));
  const timeSec = Math.max(3, Math.min(12, Math.round(params.timeSec)));
  const finalV = accel * timeSec;
  const correctS = 0.5 * accel * timeSec * timeSec;
  const aminaVT = finalV * timeSec; // forgot 1/2
  const chidiNoSquare = 0.5 * accel * timeSec; // forgot to square t
  const velocityTrap = finalV; // found velocity instead of distance

  const fmt = (n: number) => (Number.isInteger(n) ? `${n} m` : `${n.toFixed(1)} m`);
  const id = `gen_phy_kin_${accel}_${timeSec}`;

  return {
    id,
    subject: 'Physics',
    topic: 'Kinematics',
    skillId: 'phy_kinematics_distance',
    exam: 'UTME',
    format: 'utme_objective',
    difficulty: 2,
    stem: `A bus accelerates uniformly from rest to ${finalV} m/s in ${timeSec} s. Calculate the distance covered.`,
    options: {
      A: fmt(velocityTrap),
      B: fmt(correctS),
      C: fmt(aminaVT),
      D: fmt(chidiNoSquare),
    },
    correctOption: 'B',
    optionExplanations: {
      A: {
        option: 'A',
        label: fmt(velocityTrap),
        represents: `Reported the final speed (${finalV} m/s) as if it were the distance.`,
        whatRight: 'You identified the velocity value cleanly.',
        whereBroke: 'Distance is average velocity × time = ½(0 + v)t, not v alone.',
        misconceptionId: 'phy_kin_stopped_at_accel',
        misconceptionLabel: 'Reported velocity/acceleration instead of distance',
      },
      B: {
        option: 'B',
        label: fmt(correctS),
        represents: `Used average speed × time: s = ½(0 + ${finalV})(${timeSec}) = ${fmt(correctS)}.`,
        whatRight: 'Correctly averaged initial and final speeds (or squared time in ½at²).',
        whereBroke: 'None — full method correct.',
        misconceptionId: null,
        misconceptionLabel: null,
      },
      C: {
        option: 'C',
        label: fmt(aminaVT),
        represents: `Multiplied top speed by time (v × t = ${finalV} × ${timeSec} = ${fmt(aminaVT)}), assuming constant top speed.`,
        whatRight: 'You multiplied speed by time.',
        whereBroke: `The bus started from rest (0 m/s), so average speed is ${finalV / 2} m/s, giving ${fmt(correctS)}.`,
        misconceptionId: 'phy_kin_used_vt_constant_speed',
        misconceptionLabel: 'Used v × t (assuming constant top speed instead of average speed)',
      },
      D: {
        option: 'D',
        label: fmt(chidiNoSquare),
        represents: `Computed ½at = ½(${accel})(${timeSec}) = ${fmt(chidiNoSquare)}, forgetting to square time t.`,
        whatRight: `You found a = ${accel} m/s² and included ½.`,
        whereBroke: `In s = ½at², you must square t = ${timeSec} s: ½(${accel})(${timeSec}²) = ${fmt(correctS)}.`,
        misconceptionId: 'phy_kin_forgot_square_t',
        misconceptionLabel: 'Used ½at and forgot to square time t in s = ½at²',
      },
    },
    workedSolution: `Given: u = 0 m/s, v = ${finalV} m/s, t = ${timeSec} s (so a = ${accel} m/s²).\ns = ½(u + v)t = ½(0 + ${finalV})(${timeSec}) = ${fmt(correctS)}.\nCheck: s = ½at² = ½(${accel})(${timeSec}²) = ${fmt(correctS)}.`,
    alternativeMethods: [`s = ut + ½at² = 0 + ½(${accel})(${timeSec * timeSec}) = ${fmt(correctS)}`],
    plainEnglish: 'Starting from rest, distance is half of (top speed × time) — equal to the area of a velocity–time triangle.',
    cue: 'Spot "from rest" + v + t → s = ½(u + v)t immediately.',
    analogy: 'A danfo pulling out of a bus stop builds up to top speed gradually, so it covers half the distance of a bus already flying past at top speed.',
    diagramNote: `v-t triangle: base = ${timeSec} s, height = ${finalV} m/s -> Area = ½ × ${timeSec} × ${finalV} = ${fmt(correctS)}`,
    markingScheme: null,
    twinQuestionId: 'q_phy_kin_1',
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'original_smartyou_deterministic',
    verifiedBy: 'deterministic_code_verifier',
    secondReviewer: null,
    verifiedAt: null,
    syllabusRef: 'JAMB-PHY-MECH-03',
    status: 'draft',
  };
}

/**
 * Deterministic Physics Ohm's Law & Resistor Network generator (exact rational currents).
 */
export function generateOhmsLawVariant(params: {
  voltage: number;
  r1: number;
  r2: number;
  mode: 'series' | 'parallel';
}): QuestionRecord {
  const { mode } = params;
  const r1 = Math.max(2, Math.min(24, Math.round(params.r1)));
  const r2 = Math.max(2, Math.min(24, Math.round(params.r2)));
  const voltage = Math.max(6, Math.min(48, Math.round(params.voltage)));

  const rEq = mode === 'series' ? r1 + r2 : (r1 * r2) / (r1 + r2);
  const current = voltage / rEq;
  const wrongCombR = mode === 'series' ? (r1 * r2) / (r1 + r2) : r1 + r2;
  const wrongCombI = voltage / wrongCombR;
  const invertedI = rEq / voltage;
  const singleResI = voltage / r1;

  const fmtA = (n: number) => `${Number(n.toFixed(2))} A`;
  const id = `gen_phy_ohm_${mode}_${voltage}_${r1}_${r2}`;

  return {
    id,
    subject: 'Physics',
    topic: 'Current Electricity',
    skillId: 'phy_circuits_ohm',
    exam: 'WASSCE',
    format: 'wassce_objective',
    difficulty: 2,
    stem: `Two resistors of ${r1} Ω and ${r2} Ω are connected in ${mode} across a ${voltage} V battery of negligible internal resistance. Calculate the total current drawn from the battery.`,
    options: {
      A: fmtA(wrongCombI),
      B: fmtA(current),
      C: fmtA(invertedI),
      D: fmtA(singleResI),
    },
    correctOption: 'B',
    optionExplanations: {
      A: {
        option: 'A',
        label: fmtA(wrongCombI),
        represents: `Used the ${mode === 'series' ? 'parallel' : 'series'} equivalent resistance (${Number(wrongCombR.toFixed(2))} Ω) instead of ${mode}.`,
        whatRight: 'You applied I = V / R cleanly once you got R.',
        whereBroke: `In ${mode}, R_eq = ${Number(rEq.toFixed(2))} Ω, giving I = ${voltage} ÷ ${Number(rEq.toFixed(2))} = ${fmtA(current)}.`,
        misconceptionId: 'phy_ohm_series_parallel_swap',
        misconceptionLabel: 'Swapped series and parallel equivalent resistance formulas',
      },
      B: {
        option: 'B',
        label: fmtA(current),
        represents: `Computed R_eq = ${Number(rEq.toFixed(2))} Ω and I = V / R_eq = ${voltage} / ${Number(rEq.toFixed(2))} = ${fmtA(current)}.`,
        whatRight: 'Accurate resistor combination and Ohm’s law rearrangement.',
        whereBroke: 'None — full method correct.',
        misconceptionId: null,
        misconceptionLabel: null,
      },
      C: {
        option: 'C',
        label: fmtA(invertedI),
        represents: `Inverted Ohm’s law to R / V (${Number(rEq.toFixed(2))} ÷ ${voltage}) instead of V / R.`,
        whatRight: `You found R_eq = ${Number(rEq.toFixed(2))} Ω accurately.`,
        whereBroke: 'From V = IR, current is I = V ÷ R, never R ÷ V.',
        misconceptionId: 'phy_ohm_inverted_ratio',
        misconceptionLabel: 'Inverted Ohm’s law (computed R / V instead of V / R)',
      },
      D: {
        option: 'D',
        label: fmtA(singleResI),
        represents: `Divided ${voltage} V by only the first resistor (${r1} Ω), ignoring the ${r2} Ω resistor.`,
        whatRight: 'You used I = V / R correctly.',
        whereBroke: `Combine BOTH resistors in ${mode} first (R_eq = ${Number(rEq.toFixed(2))} Ω) before finding total current.`,
        misconceptionId: 'phy_ohm_ignored_second_resistor',
        misconceptionLabel: 'Used only one resistor instead of equivalent resistance',
      },
    },
    workedSolution:
      mode === 'series'
        ? `Series: R_eq = R₁ + R₂ = ${r1} + ${r2} = ${rEq} Ω.\nI = V / R_eq = ${voltage} / ${rEq} = ${fmtA(current)}.`
        : `Parallel: R_eq = (R₁ × R₂) / (R₁ + R₂) = (${r1} × ${r2}) / (${r1 + r2}) = ${Number(rEq.toFixed(2))} Ω.\nI = V / R_eq = ${voltage} / ${Number(rEq.toFixed(2))} = ${fmtA(current)}.`,
    plainEnglish: 'Always collapse the resistors into ONE equivalent resistance first, then divide voltage by that total resistance.',
    cue: 'Series adds up (bigger R, smaller I); Parallel gives smaller R than either branch (bigger I).',
    analogy: 'Adding a parallel lane at a Lagos tollgate reduces resistance so MORE traffic (current) flows through from the same pressure (voltage).',
    diagramNote: `Circuit (${mode}): ${voltage} V across ${r1} Ω & ${r2} Ω -> R_eq = ${Number(rEq.toFixed(2))} Ω -> I = ${fmtA(current)}`,
    markingScheme: null,
    twinQuestionId: 'q_phy_ohm_1',
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'original_smartyou_deterministic',
    verifiedBy: 'deterministic_code_verifier',
    secondReviewer: null,
    verifiedAt: null,
    syllabusRef: 'WAEC-PHY-ELEC-02',
    status: 'draft',
  };
}

/**
 * Deterministic Chemistry Mole Concept generator (n = m / M).
 */
export function generateMoleVariant(params: {
  compound: 'Na2CO3' | 'CaCO3' | 'NaOH' | 'H2SO4';
  moles: number;
}): QuestionRecord {
  const table: Record<
    'Na2CO3' | 'CaCO3' | 'NaOH' | 'H2SO4',
    { display: string; molarMass: number; breakdown: string; atomicHint: string; missedSubscriptM: number }
  > = {
    Na2CO3: {
      display: 'Na₂CO₃',
      molarMass: 106,
      breakdown: '2(23) + 12 + 3(16) = 106 g/mol',
      atomicHint: 'Na = 23, C = 12, O = 16',
      missedSubscriptM: 51,
    },
    CaCO3: {
      display: 'CaCO₃',
      molarMass: 100,
      breakdown: '40 + 12 + 3(16) = 100 g/mol',
      atomicHint: 'Ca = 40, C = 12, O = 16',
      missedSubscriptM: 68,
    },
    NaOH: {
      display: 'NaOH',
      molarMass: 40,
      breakdown: '23 + 16 + 1 = 40 g/mol',
      atomicHint: 'Na = 23, O = 16, H = 1',
      missedSubscriptM: 39,
    },
    H2SO4: {
      display: 'H₂SO₄',
      molarMass: 98,
      breakdown: '2(1) + 32 + 4(16) = 98 g/mol',
      atomicHint: 'H = 1, S = 32, O = 16',
      missedSubscriptM: 49,
    },
  };

  const info = table[params.compound];
  const n = Math.max(0.05, Math.min(2.5, Number(params.moles.toFixed(2))));
  const mass = Number((n * info.molarMass).toFixed(2));
  const inverted = Number((info.molarMass / mass).toFixed(2));
  const tenXSlip = Number((n * 10).toFixed(2));
  const wrongM = Number((mass / info.missedSubscriptM).toFixed(2));

  const id = `gen_chem_mole_${params.compound}_${String(n).replace('.', '_')}`;

  return {
    id,
    subject: 'Chemistry',
    topic: 'Stoichiometry',
    skillId: 'chem_mole_concept',
    exam: 'UTME',
    format: 'utme_objective',
    difficulty: 2,
    stem: `Calculate the number of moles in ${mass} g of ${info.display}. (${info.atomicHint})`,
    options: {
      A: `${inverted} mol`,
      B: `${n} mol`,
      C: `${tenXSlip} mol`,
      D: `${wrongM} mol`,
    },
    correctOption: 'B',
    optionExplanations: {
      A: {
        option: 'A',
        label: `${inverted} mol`,
        represents: `Inverted the mole formula as M ÷ m (${info.molarMass} ÷ ${mass}) instead of m ÷ M.`,
        whatRight: `You computed the molar mass M = ${info.molarMass} g/mol correctly.`,
        whereBroke: `Moles = given mass ÷ molar mass = ${mass} ÷ ${info.molarMass} = ${n} mol.`,
        misconceptionId: 'chem_mole_inverted_ratio',
        misconceptionLabel: 'Inverted mole formula (M ÷ m instead of m ÷ M)',
      },
      B: {
        option: 'B',
        label: `${n} mol`,
        represents: `Found M = ${info.molarMass} g/mol and divided n = ${mass} ÷ ${info.molarMass} = ${n} mol.`,
        whatRight: 'Accurate molar mass and correct m ÷ M division.',
        whereBroke: 'None — full method correct.',
        misconceptionId: null,
        misconceptionLabel: null,
      },
      C: {
        option: 'C',
        label: `${tenXSlip} mol`,
        represents: `Shifted the decimal place by a factor of 10 during division.`,
        whatRight: 'You got the right significant digits.',
        whereBroke: `Sanity check: 1 mole weighs ${info.molarMass} g, so ${mass} g must be ${n} mol, not ${tenXSlip} mol.`,
        misconceptionId: 'chem_mole_decimal_place_slip',
        misconceptionLabel: 'Decimal place error when dividing m ÷ M',
      },
      D: {
        option: 'D',
        label: `${wrongM} mol`,
        represents: `Divided by an incomplete molar mass (${info.missedSubscriptM} g/mol) after dropping a formula subscript.`,
        whatRight: 'You used n = m ÷ M in the right order.',
        whereBroke: `Multiply every subscript in ${info.display}: ${info.breakdown}.`,
        misconceptionId: 'chem_molar_mass_missed_subscript',
        misconceptionLabel: 'Missed multiplying a subscript when computing molar mass',
      },
    },
    workedSolution: `M(${info.display}) = ${info.breakdown}.\nn = m / M = ${mass} / ${info.molarMass} = ${n} mol.`,
    plainEnglish: 'Compare the given mass to the weight of 1 full mole: n = mass ÷ molar mass.',
    cue: 'If given mass < molar mass, your answer MUST be less than 1 mole.',
    analogy: `If 1 crate of malt costs ₦${info.molarMass * 100}, having ₦${Math.round(mass * 100)} buys ${n} crates — you divide what you hold by the price of 1 crate.`,
    diagramNote: `n = m / M = ${mass} g ÷ ${info.molarMass} g/mol = ${n} mol`,
    markingScheme: null,
    twinQuestionId: 'q_chem_mole_1',
    sourceType: 'original_exam_style',
    year: null,
    paper: null,
    questionNo: null,
    rightsStatus: 'original_smartyou_deterministic',
    verifiedBy: 'deterministic_code_verifier',
    secondReviewer: null,
    verifiedAt: null,
    syllabusRef: 'JAMB-CHEM-STOIC-02',
    status: 'draft',
  };
}

