export type OLevelGrade = 'A1' | 'B2' | 'B3' | 'C4' | 'C5' | 'C6';

export type UniversityFormulaId =
  | 'unilag_50_20_30'
  | 'ui_50_50'
  | 'oau_50_10_40'
  | 'unilorin_50_30_20'
  | 'lasu_50_50_olevel'
  | 'unn_60_40'
  | 'uniben_50_50'
  | 'futa_50_50'
  | 'abu_50_50'
  | 'oou_50_50'
  | 'unical_50_50'
  | 'futo_60_40_olevel';

export interface AggregateInput {
  formulaId: UniversityFormulaId;
  utmeScore: number; // 0..400
  postUtmeScore: number; // 0..100 (or 0..30 for UNILAG/UNILORIN, auto-scaled from 0..100 %)
  oLevelGrades: OLevelGrade[]; // 5 relevant subjects
  meritCutoff: number;
  catchmentCutoff: number;
}

export interface FormulaWeights {
  utmeMax: number;
  oLevelMax: number;
  postUtmeMax: number;
}

export interface AggregateResult {
  utmeComponent: number;
  oLevelComponent: number;
  postUtmeComponent: number;
  utmeMax: number;
  oLevelMax: number;
  postUtmeMax: number;
  totalAggregate: number;
  verdict: 'merit_ready' | 'catchment_range' | 'below_cutoff';
  verdictLabel: string;
  gapToMerit: number;
}

export function getFormulaWeights(formulaId: UniversityFormulaId): FormulaWeights {
  switch (formulaId) {
    case 'unilag_50_20_30':
    case 'unilorin_50_30_20':
      return { utmeMax: 50, oLevelMax: 20, postUtmeMax: 30 };
    case 'oau_50_10_40':
      return { utmeMax: 50, oLevelMax: 10, postUtmeMax: 40 };
    case 'lasu_50_50_olevel':
      return { utmeMax: 50, oLevelMax: 50, postUtmeMax: 0 };
    case 'futo_60_40_olevel':
      return { utmeMax: 60, oLevelMax: 40, postUtmeMax: 0 };
    case 'unn_60_40':
      return { utmeMax: 60, oLevelMax: 0, postUtmeMax: 40 };
    case 'ui_50_50':
    case 'uniben_50_50':
    case 'futa_50_50':
    case 'abu_50_50':
    case 'oou_50_50':
    case 'unical_50_50':
    default:
      return { utmeMax: 50, oLevelMax: 0, postUtmeMax: 50 };
  }
}

const OLEVEL_POINTS_UNILAG: Record<OLevelGrade, number> = {
  A1: 4.0,
  B2: 3.6,
  B3: 3.2,
  C4: 2.8,
  C5: 2.4,
  C6: 2.0,
};

const OLEVEL_POINTS_10: Record<OLevelGrade, number> = {
  A1: 2.0,
  B2: 1.8,
  B3: 1.6,
  C4: 1.4,
  C5: 1.2,
  C6: 1.0,
};

const OLEVEL_POINTS_LASU: Record<OLevelGrade, number> = {
  A1: 10,
  B2: 9,
  B3: 8,
  C4: 7,
  C5: 6,
  C6: 5,
};

const OLEVEL_POINTS_FUTO: Record<OLevelGrade, number> = {
  A1: 8,
  B2: 7.2,
  B3: 6.4,
  C4: 5.6,
  C5: 4.8,
  C6: 4.0,
};

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function calculateUniversityAggregate(input: AggregateInput): AggregateResult {
  const utme = Math.min(400, Math.max(0, Number(input.utmeScore) || 0));
  const putmePct = Math.min(100, Math.max(0, Number(input.postUtmeScore) || 0));
  const grades: OLevelGrade[] =
    input.oLevelGrades.length >= 5
      ? input.oLevelGrades.slice(0, 5)
      : [...input.oLevelGrades, ...Array(5 - input.oLevelGrades.length).fill('B3')];

  const weights = getFormulaWeights(input.formulaId);
  let utmeComp = (utme / 400) * weights.utmeMax;
  let oLevelComp = 0;
  let putmeComp = (putmePct / 100) * weights.postUtmeMax;

  switch (input.formulaId) {
    case 'unilag_50_20_30':
    case 'unilorin_50_30_20':
      oLevelComp = grades.reduce((sum, g) => sum + OLEVEL_POINTS_UNILAG[g], 0); // /20
      break;
    case 'oau_50_10_40':
      oLevelComp = grades.reduce((sum, g) => sum + OLEVEL_POINTS_10[g], 0); // /10
      break;
    case 'lasu_50_50_olevel':
      oLevelComp = grades.reduce((sum, g) => sum + OLEVEL_POINTS_LASU[g], 0); // /50
      break;
    case 'futo_60_40_olevel':
      oLevelComp = grades.reduce((sum, g) => sum + OLEVEL_POINTS_FUTO[g], 0); // /40
      break;
    default:
      oLevelComp = 0;
      break;
  }

  const total = round1(utmeComp + oLevelComp + putmeComp);
  const gapToMerit = round1(Math.max(0, input.meritCutoff - total));

  let verdict: AggregateResult['verdict'] = 'below_cutoff';
  let verdictLabel = 'Below target — boost UTME or screening score';
  if (total >= input.meritCutoff) {
    verdict = 'merit_ready';
    verdictLabel = 'Merit list competitive';
  } else if (total >= input.catchmentCutoff) {
    verdict = 'catchment_range';
    verdictLabel = 'Catchment / ELDS range';
  }

  return {
    utmeComponent: round1(utmeComp),
    oLevelComponent: round1(oLevelComp),
    postUtmeComponent: round1(putmeComp),
    utmeMax: weights.utmeMax,
    oLevelMax: weights.oLevelMax,
    postUtmeMax: weights.postUtmeMax,
    totalAggregate: total,
    verdict,
    verdictLabel,
    gapToMerit,
  };
}
