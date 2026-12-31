export interface OLevelProfileOption {
  id: string;
  label: string;
  description: string;
  /** Fraction from 0 to 1 representing 5-subject O'Level grade strength (A1=4.0, B2=3.6, B3=3.2, C4=2.8, C5=2.4, C6=2.0 -> max 20) */
  gradeStrengthRatio: number;
  pointsOutOf20: number;
  hasFiveCredits: boolean;
}

export interface AdmissionsRuleDefinition {
  id: string;
  university: string;
  course: string;
  admissionCycle: string;
  /** Percentages must sum to 100 */
  utmeWeight: number;
  oLevelWeight: number;
  screeningWeight: number;
  minUtmeEligibility: number;
  requiresSingleSitting: boolean;
  verificationStatus: 'illustrative_example' | 'verified_official';
  officialBenchmarkPercent?: number;
  officialSourceLabel?: string;
  sourceNote: string;
}

export interface AdmissionsCalculationInput {
  presetId: string;
  utmeScoreRaw: string | number;
  oLevelProfileId: string;
  /** Student's actual or hypothetical Post-UTME screening percentage (0–100) */
  screeningPercentRaw: string | number;
  screeningMode: 'hypothetical' | 'actual';
}

export interface AdmissionsComponentLine {
  key: 'utme' | 'olevel' | 'screening';
  label: string;
  weight: number;
  earned: number;
  max: number;
  included: boolean;
  detail: string;
}

export interface EligibilityCheckItem {
  id: string;
  label: string;
  passed: boolean;
  note: string;
}

export interface AdmissionsCalculationResult {
  rule: AdmissionsRuleDefinition;
  oLevelProfile: OLevelProfileOption;
  valid: boolean;
  validationErrors: {
    utme?: string;
    screening?: string;
  };
  utmeScore: number | null;
  screeningPercent: number | null;
  formulaDescription: string;
  components: AdmissionsComponentLine[];
  totalPercent: number | null;
  eligibilityChecks: EligibilityCheckItem[];
  allEligible: boolean;
  verdictStatus: 'suppressed_illustrative' | 'above_verified_cutoff' | 'below_verified_cutoff' | 'invalid_input';
  verdictHeadline: string;
  verdictNote: string;
}

export const OLEVEL_GRADE_PROFILES: OLevelProfileOption[] = [
  {
    id: '5a1',
    label: '5 × A1',
    description: 'Five distinctions (20.0 / 20 pts)',
    gradeStrengthRatio: 1.0,
    pointsOutOf20: 20.0,
    hasFiveCredits: true,
  },
  {
    id: '3a1-2b2',
    label: '3 A1 · 2 B2',
    description: 'Three A1 + two B2 (19.2 / 20 pts)',
    gradeStrengthRatio: 19.2 / 20,
    pointsOutOf20: 19.2,
    hasFiveCredits: true,
  },
  {
    id: '5b3',
    label: '5 × B3',
    description: 'Five B3 credits (16.0 / 20 pts)',
    gradeStrengthRatio: 16.0 / 20,
    pointsOutOf20: 16.0,
    hasFiveCredits: true,
  },
  {
    id: '3b3-2c4',
    label: '3 B3 · 2 C4',
    description: 'Three B3 + two C4 (15.2 / 20 pts)',
    gradeStrengthRatio: 15.2 / 20,
    pointsOutOf20: 15.2,
    hasFiveCredits: true,
  },
  {
    id: '5c6',
    label: '5 × C6',
    description: 'Minimum five C6 credits (10.0 / 20 pts)',
    gradeStrengthRatio: 10.0 / 20,
    pointsOutOf20: 10.0,
    hasFiveCredits: true,
  },
  {
    id: '4c6-1d7',
    label: '4 C6 · 1 D7',
    description: 'Below minimum 5 credits (ineligible)',
    gradeStrengthRatio: 8.0 / 20,
    pointsOutOf20: 8.0,
    hasFiveCredits: false,
  },
];

export const ADMISSIONS_RULES: AdmissionsRuleDefinition[] = [
  {
    id: 'unilag-med',
    university: 'UNILAG',
    course: 'Medicine & Surgery',
    admissionCycle: 'Illustrative example',
    utmeWeight: 50,
    oLevelWeight: 20,
    screeningWeight: 30,
    minUtmeEligibility: 200,
    requiresSingleSitting: true,
    verificationStatus: 'illustrative_example',
    sourceNote:
      'Illustrative weighting example only. Official annual departmental cut-offs and screening weights must be confirmed directly on the UNILAG admissions portal.',
  },
  {
    id: 'unilag-cs',
    university: 'UNILAG',
    course: 'Computer Science',
    admissionCycle: 'Illustrative example',
    utmeWeight: 50,
    oLevelWeight: 20,
    screeningWeight: 30,
    minUtmeEligibility: 200,
    requiresSingleSitting: true,
    verificationStatus: 'illustrative_example',
    sourceNote:
      'Illustrative weighting example only. Confirm current departmental cut-offs and O’Level grade points on the official UNILAG admissions portal.',
  },
  {
    id: 'ui-law',
    university: 'UI Ibadan',
    course: 'Law',
    admissionCycle: 'Illustrative example',
    utmeWeight: 50,
    oLevelWeight: 0,
    screeningWeight: 50,
    minUtmeEligibility: 200,
    requiresSingleSitting: false,
    verificationStatus: 'illustrative_example',
    sourceNote:
      'Illustrative 50/0/50 weighting example (O’Level checked for eligibility rather than weighted). Verify current UI admissions rules before applying.',
  },
  {
    id: 'oau-eng',
    university: 'OAU Ife',
    course: 'Computer Engineering',
    admissionCycle: 'Illustrative example',
    utmeWeight: 50,
    oLevelWeight: 10,
    screeningWeight: 40,
    minUtmeEligibility: 200,
    requiresSingleSitting: false,
    verificationStatus: 'illustrative_example',
    sourceNote:
      'Illustrative 50/10/40 weighting example only. Confirm OAU’s current admission cycle screening weights and cut-offs directly with the university.',
  },
  {
    id: 'unn-pharm',
    university: 'UNN Nsukka',
    course: 'Pharmacy',
    admissionCycle: 'Illustrative example',
    utmeWeight: 60,
    oLevelWeight: 40,
    screeningWeight: 0,
    minUtmeEligibility: 200,
    requiresSingleSitting: false,
    verificationStatus: 'illustrative_example',
    sourceNote:
      'Illustrative 60/40/0 weighting example (no separate Post-UTME exam score weighted). Verify current UNN screening guidelines for your cycle.',
  },
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function buildFormulaDescription(rule: AdmissionsRuleDefinition): string {
  const parts: string[] = [];
  if (rule.utmeWeight > 0) parts.push(`UTME (${rule.utmeWeight}%)`);
  if (rule.oLevelWeight > 0) {
    parts.push(`O’Level (${rule.oLevelWeight}%)`);
  } else {
    parts.push(`O’Level (0% — eligibility only)`);
  }
  if (rule.screeningWeight > 0) {
    parts.push(`Post-UTME Screening (${rule.screeningWeight}%)`);
  } else {
    parts.push(`Post-UTME Screening (0% — not weighted)`);
  }
  return parts.join(' + ');
}

function parseBoundedNumber(
  raw: string | number,
  min: number,
  max: number,
  fieldLabel: string,
  requireInteger: boolean
): { value: number | null; error?: string } {
  if (raw === '' || raw === null || raw === undefined) {
    return { value: null, error: `Enter a ${fieldLabel} between ${min} and ${max}.` };
  }
  const str = typeof raw === 'string' ? raw.trim() : String(raw);
  if (!str) {
    return { value: null, error: `Enter a ${fieldLabel} between ${min} and ${max}.` };
  }
  const num = Number(str);
  if (!Number.isFinite(num)) {
    return { value: null, error: `${fieldLabel} must be a valid number.` };
  }
  if (requireInteger && !Number.isInteger(num)) {
    return { value: null, error: `${fieldLabel} must be a whole number between ${min} and ${max}.` };
  }
  if (num < min || num > max) {
    return { value: null, error: `${fieldLabel} must be between ${min} and ${max}.` };
  }
  return { value: num };
}

export function calculateAdmissionsEstimate(
  input: AdmissionsCalculationInput,
  rules: AdmissionsRuleDefinition[] = ADMISSIONS_RULES
): AdmissionsCalculationResult {
  const rule = rules.find((r) => r.id === input.presetId) || rules[0];
  const oLevelProfile =
    OLEVEL_GRADE_PROFILES.find((p) => p.id === input.oLevelProfileId) || OLEVEL_GRADE_PROFILES[1];

  const utmeParsed = parseBoundedNumber(input.utmeScoreRaw, 0, 400, 'UTME score', true);
  const screeningParsed =
    rule.screeningWeight > 0
      ? parseBoundedNumber(input.screeningPercentRaw, 0, 100, 'screening score (%)', false)
      : { value: 0 };

  const validationErrors: { utme?: string; screening?: string } = {};
  if (utmeParsed.error) validationErrors.utme = utmeParsed.error;
  if (screeningParsed.error) validationErrors.screening = screeningParsed.error;

  const formulaDescription = buildFormulaDescription(rule);

  const eligibilityChecks: EligibilityCheckItem[] = [
    {
      id: 'utme-min',
      label: `Minimum UTME (${rule.minUtmeEligibility}/400 illustrative baseline)`,
      passed: utmeParsed.value !== null && utmeParsed.value >= rule.minUtmeEligibility,
      note:
        utmeParsed.value === null
          ? 'Enter a valid UTME score (0–400) to check eligibility.'
          : utmeParsed.value >= rule.minUtmeEligibility
            ? `${utmeParsed.value}/400 meets the ${rule.minUtmeEligibility} baseline.`
            : `${utmeParsed.value}/400 is below the typical ${rule.minUtmeEligibility} screening baseline.`,
    },
    {
      id: 'olevel-credits',
      label: rule.requiresSingleSitting
        ? 'Five O’Level credits (one sitting)'
        : 'Five relevant O’Level credits',
      passed: oLevelProfile.hasFiveCredits,
      note: oLevelProfile.hasFiveCredits
        ? `${oLevelProfile.label} satisfies the five-credit requirement.`
        : `${oLevelProfile.label} does not meet the minimum five-credit requirement.`,
    },
  ];
  const allEligible = eligibilityChecks.every((c) => c.passed);

  if (validationErrors.utme || validationErrors.screening || utmeParsed.value === null) {
    return {
      rule,
      oLevelProfile,
      valid: false,
      validationErrors,
      utmeScore: utmeParsed.value,
      screeningPercent: screeningParsed.value,
      formulaDescription,
      components: [
        {
          key: 'utme',
          label: `UTME Contribution (${rule.utmeWeight}%)`,
          weight: rule.utmeWeight,
          earned: 0,
          max: rule.utmeWeight,
          included: rule.utmeWeight > 0,
          detail: 'Waiting for valid UTME score (0–400)',
        },
        {
          key: 'olevel',
          label:
            rule.oLevelWeight > 0
              ? `O’Level Grades (${rule.oLevelWeight}%)`
              : 'O’Level Grades (Not weighted)',
          weight: rule.oLevelWeight,
          earned: 0,
          max: rule.oLevelWeight,
          included: rule.oLevelWeight > 0,
          detail:
            rule.oLevelWeight > 0
              ? oLevelProfile.label
              : 'Checked for eligibility only under this rule',
        },
        {
          key: 'screening',
          label:
            rule.screeningWeight > 0
              ? `Post-UTME Screening (${rule.screeningWeight}%)`
              : 'Post-UTME Screening (Not weighted)',
          weight: rule.screeningWeight,
          earned: 0,
          max: rule.screeningWeight,
          included: rule.screeningWeight > 0,
          detail:
            rule.screeningWeight > 0
              ? 'Waiting for valid screening score (0–100%)'
              : 'Not weighted under this rule',
        },
      ],
      totalPercent: null,
      eligibilityChecks,
      allEligible: false,
      verdictStatus: 'invalid_input',
      verdictHeadline: 'Fix inputs to calculate',
      verdictNote: 'Enter valid numbers within the allowed UTME (0–400) and screening (0–100%) ranges.',
    };
  }

  const utmeEarned = round1((utmeParsed.value / 400) * rule.utmeWeight);
  const oLevelEarned =
    rule.oLevelWeight > 0 ? round1(oLevelProfile.gradeStrengthRatio * rule.oLevelWeight) : 0;
  const screeningEarned =
    rule.screeningWeight > 0 && screeningParsed.value !== null
      ? round1((screeningParsed.value / 100) * rule.screeningWeight)
      : 0;

  // Total is computed directly from the rounded component marks so displayed components always sum cleanly to the total.
  const totalPercent = round1(utmeEarned + oLevelEarned + screeningEarned);

  const screeningTag = input.screeningMode === 'actual' ? 'Actual score' : 'Hypothetical score';

  const components: AdmissionsComponentLine[] = [
    {
      key: 'utme',
      label: `UTME Contribution (${rule.utmeWeight}%)`,
      weight: rule.utmeWeight,
      earned: utmeEarned,
      max: rule.utmeWeight,
      included: rule.utmeWeight > 0,
      detail: `${utmeParsed.value} ÷ 400 × ${rule.utmeWeight}`,
    },
    {
      key: 'olevel',
      label:
        rule.oLevelWeight > 0
          ? `O’Level Profile (${rule.oLevelWeight}%)`
          : 'O’Level Profile (0% — eligibility only)',
      weight: rule.oLevelWeight,
      earned: oLevelEarned,
      max: rule.oLevelWeight,
      included: rule.oLevelWeight > 0,
      detail:
        rule.oLevelWeight > 0
          ? `${oLevelProfile.label} (${oLevelProfile.pointsOutOf20.toFixed(1)}/20 scale)`
          : `${oLevelProfile.label} — checked for eligibility only`,
    },
    {
      key: 'screening',
      label:
        rule.screeningWeight > 0
          ? `Post-UTME Screening (${rule.screeningWeight}%)`
          : 'Post-UTME Screening (0% — not weighted)',
      weight: rule.screeningWeight,
      earned: screeningEarned,
      max: rule.screeningWeight,
      included: rule.screeningWeight > 0,
      detail:
        rule.screeningWeight > 0
          ? `${screeningTag}: ${screeningParsed.value}% × ${rule.screeningWeight}`
          : 'Not included in this rule',
    },
  ];

  // Suppress definitive merit verdict unless backed by a dated, verified official institutional cut-off.
  if (
    rule.verificationStatus !== 'verified_official' ||
    typeof rule.officialBenchmarkPercent !== 'number'
  ) {
    return {
      rule,
      oLevelProfile,
      valid: true,
      validationErrors: {},
      utmeScore: utmeParsed.value,
      screeningPercent: screeningParsed.value,
      formulaDescription,
      components,
      totalPercent,
      eligibilityChecks,
      allEligible,
      verdictStatus: 'suppressed_illustrative',
      verdictHeadline: 'Illustrative example · Official cut-off unavailable',
      verdictNote:
        'Merit verdict is withheld because current official university cut-offs must be verified directly with the institution for your admission cycle.',
    };
  }

  const meetsOfficial = allEligible && totalPercent >= rule.officialBenchmarkPercent;
  return {
    rule,
    oLevelProfile,
    valid: true,
    validationErrors: {},
    utmeScore: utmeParsed.value,
    screeningPercent: screeningParsed.value,
    formulaDescription,
    components,
    totalPercent,
    eligibilityChecks,
    allEligible,
    verdictStatus: meetsOfficial ? 'above_verified_cutoff' : 'below_verified_cutoff',
    verdictHeadline: meetsOfficial
      ? `Meets ${rule.admissionCycle} verified benchmark (${rule.officialBenchmarkPercent}%)`
      : `Below ${rule.admissionCycle} verified benchmark (${rule.officialBenchmarkPercent}%)`,
    verdictNote: rule.officialSourceLabel || rule.sourceNote,
  };
}
