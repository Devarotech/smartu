export interface DanfoState {
  stopIndex: number; // 0..10 (10 = UNILAG Gate!)
  totalStops: number;
  score: number;
  combo: number;
  maxCombo: number;
  speedKmh: number;
  correctCount: number;
  wrongCount: number;
  finished: boolean;
}

export interface PenaltyState {
  kickIndex: number; // 0..5
  totalKicks: number;
  playerGoals: number;
  rivalGoals: number;
  history: Array<{ kick: number; playerScored: boolean; rivalScored: boolean }>;
  finished: boolean;
  winner: 'player' | 'rival' | 'draw' | null;
}

export interface IjapaPetState {
  xp: number;
  level: number;
  stageTitle: string;
  nextLevelXp: number;
  progressPct: number;
  fedCount: number;
}

export function createInitialDanfoState(totalStops = 10): DanfoState {
  return {
    stopIndex: 0,
    totalStops,
    score: 0,
    combo: 0,
    maxCombo: 0,
    speedKmh: 45,
    correctCount: 0,
    wrongCount: 0,
    finished: false,
  };
}

export function evaluateDanfoStep(state: DanfoState, isCorrect: boolean): DanfoState {
  if (state.finished) return state;
  const nextStop = state.stopIndex + 1;
  const nextCombo = isCorrect ? state.combo + 1 : 0;
  const points = isCorrect ? 100 + Math.min(4, nextCombo - 1) * 25 : 0;
  const nextSpeed = isCorrect
    ? Math.min(115, state.speedKmh + 12)
    : Math.max(25, state.speedKmh - 18);

  return {
    ...state,
    stopIndex: nextStop,
    score: state.score + points,
    combo: nextCombo,
    maxCombo: Math.max(state.maxCombo, nextCombo),
    speedKmh: nextSpeed,
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
    wrongCount: state.wrongCount + (isCorrect ? 0 : 1),
    finished: nextStop >= state.totalStops,
  };
}

export function createInitialPenaltyState(totalKicks = 5): PenaltyState {
  return {
    kickIndex: 0,
    totalKicks,
    playerGoals: 0,
    rivalGoals: 0,
    history: [],
    finished: false,
    winner: null,
  };
}

/**
 * Deterministic rival kick outcome so tests and replays are clean:
 * Rival scores roughly 60% of kicks (kicks 0, 2, 3) unless player maintains accuracy.
 */
export function evaluatePenaltyKick(
  state: PenaltyState,
  playerScored: boolean
): PenaltyState {
  if (state.finished) return state;
  const rivalScored = state.kickIndex % 5 === 0 || state.kickIndex % 5 === 2 || state.kickIndex % 5 === 3;
  const nextKick = state.kickIndex + 1;
  const playerGoals = state.playerGoals + (playerScored ? 1 : 0);
  const rivalGoals = state.rivalGoals + (rivalScored ? 1 : 0);
  const finished = nextKick >= state.totalKicks;
  const winner: PenaltyState['winner'] = !finished
    ? null
    : playerGoals > rivalGoals
      ? 'player'
      : rivalGoals > playerGoals
        ? 'rival'
        : 'draw';

  return {
    ...state,
    kickIndex: nextKick,
    playerGoals,
    rivalGoals,
    history: [...state.history, { kick: nextKick, playerScored, rivalScored }],
    finished,
    winner,
  };
}

export function computeIjapaState(xp: number, fedCount: number): IjapaPetState {
  const safeXp = Math.max(0, Math.floor(xp));
  const tiers = [
    { level: 1, min: 0, next: 250, title: 'Hatchling Scholar' },
    { level: 2, min: 250, next: 600, title: 'JSS-to-SS3 Sprinter' },
    { level: 3, min: 600, next: 1200, title: 'WAEC A1 Challenger' },
    { level: 4, min: 1200, next: 2000, title: 'UTME 300+ Contender' },
    { level: 5, min: 2000, next: 3500, title: 'SmartYou Legend' },
  ];
  let active = tiers[0];
  for (const t of tiers) {
    if (safeXp >= t.min) active = t;
  }
  const span = Math.max(1, active.next - active.min);
  const progressPct = Math.min(100, Math.round(((safeXp - active.min) / span) * 100));

  return {
    xp: safeXp,
    level: active.level,
    stageTitle: active.title,
    nextLevelXp: active.next,
    progressPct,
    fedCount: Math.max(0, Math.floor(fedCount)),
  };
}
