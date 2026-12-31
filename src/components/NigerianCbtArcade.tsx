import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Gamepad2,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { POST_UTME_AND_NECO_DRILL_BANK } from '../data/postUtmeData';
import {
  computeIjapaState,
  createInitialDanfoState,
  createInitialPenaltyState,
  evaluateDanfoStep,
  evaluatePenaltyKick,
  type DanfoState,
  type PenaltyState,
} from '../engine/arcade';

interface ArcadeQuestion {
  id: string;
  subject: string;
  stem: string;
  options: Record<'A' | 'B' | 'C' | 'D', string>;
  correctOption: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

interface NigerianCbtArcadeProps {
  verifiedQuestions?: any[];
}

const IJAPA_KEY = 'smartyou_ijapa_pet_v1';
const DANFO_STOPS = [
  'Ketu',
  'Ojota',
  'Maryland',
  'Anthony',
  'Palmgrove',
  'Onipanu',
  'Fadeyi',
  'Jibowu',
  'Yaba',
  'Akoka',
  'UNILAG Gate',
];

const BUILTIN_ARCADE_QUESTIONS: ArcadeQuestion[] = POST_UTME_AND_NECO_DRILL_BANK.map((q) => ({
  id: q.id,
  subject: q.subject,
  stem: q.stem,
  options: q.options,
  correctOption: q.correctOption,
  explanation: q.explanation,
}));

export const NigerianCbtArcade: React.FC<NigerianCbtArcadeProps> = ({
  verifiedQuestions = [],
}) => {
  const [activeGame, setActiveGame] = useState<'danfo' | 'penalty'>('danfo');
  const [selectedSubject, setSelectedSubject] = useState<string>('All Subjects');

  // Persisted Ijapa study pet
  const [petRaw, setPetRaw] = useState<{ xp: number; fedCount: number; bestDanfo: number }>(() => {
    try {
      const saved = localStorage.getItem(IJAPA_KEY);
      return saved ? JSON.parse(saved) : { xp: 75, fedCount: 3, bestDanfo: 0 };
    } catch {
      return { xp: 75, fedCount: 3, bestDanfo: 0 };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(IJAPA_KEY, JSON.stringify(petRaw));
    } catch {
      // ignore
    }
  }, [petRaw]);

  const ijapa = useMemo(() => computeIjapaState(petRaw.xp, petRaw.fedCount), [petRaw]);

  // Combine verified bank MCQ items with built-in NECO/Post-UTME items
  const questionPool: ArcadeQuestion[] = useMemo(() => {
    const fromBank: ArcadeQuestion[] = (verifiedQuestions || [])
      .filter((q) => q?.options && q.options.A && q.options.B && q.options.C && q.options.D)
      .slice(0, 80)
      .map((q) => ({
        id: String(q.id),
        subject: String(q.subject || 'General'),
        stem: String(q.stem),
        options: {
          A: String(q.options.A),
          B: String(q.options.B),
          C: String(q.options.C),
          D: String(q.options.D),
        },
        correctOption: (['A', 'B', 'C', 'D'].includes(q.correctOption) ? q.correctOption : 'A') as
          | 'A'
          | 'B'
          | 'C'
          | 'D',
        explanation: String(
          q.workedSolution || q.plainEnglish || q.optionExplanations?.[q.correctOption] || 'Check the syllabus rule.'
        ),
      }));
    const merged = [...BUILTIN_ARCADE_QUESTIONS, ...fromBank];
    if (selectedSubject === 'All Subjects') return merged;
    const filtered = merged.filter((q) => q.subject.toLowerCase().includes(selectedSubject.toLowerCase()));
    return filtered.length >= 5 ? filtered : merged;
  }, [verifiedQuestions, selectedSubject]);

  // Danfo Dash state
  const [danfo, setDanfo] = useState<DanfoState>(() => createInitialDanfoState(10));
  const [danfoLane, setDanfoLane] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [danfoFeedback, setDanfoFeedback] = useState<{
    correct: boolean;
    chosen: 'A' | 'B' | 'C' | 'D';
    correctOption: 'A' | 'B' | 'C' | 'D';
    explanation: string;
  } | null>(null);

  // Penalty Shootout state
  const [penalty, setPenalty] = useState<PenaltyState>(() => createInitialPenaltyState(5));
  const [penaltyFeedback, setPenaltyFeedback] = useState<{
    scored: boolean;
    chosen: 'A' | 'B' | 'C' | 'D';
    correctOption: 'A' | 'B' | 'C' | 'D';
    explanation: string;
  } | null>(null);

  const activeDanfoIndex = danfoFeedback ? Math.max(0, danfo.stopIndex - 1) : danfo.stopIndex;
  const activePenaltyIndex = penaltyFeedback ? Math.max(0, penalty.kickIndex - 1) : penalty.kickIndex;
  const danfoQuestion = questionPool[activeDanfoIndex % questionPool.length];
  const penaltyQuestion = questionPool[(activePenaltyIndex + 3) % questionPool.length];

  const feedIjapa = (xpGain: number, candidateScore?: number) => {
    setPetRaw((prev) => ({
      xp: prev.xp + xpGain,
      fedCount: prev.fedCount + 1,
      bestDanfo: Math.max(prev.bestDanfo, candidateScore ?? prev.bestDanfo),
    }));
  };

  const handleDriveDanfo = () => {
    if (danfo.finished || danfoFeedback) return;
    const isCorrect = danfoLane === danfoQuestion.correctOption;
    const next = evaluateDanfoStep(danfo, isCorrect);
    setDanfo(next);
    setDanfoFeedback({
      correct: isCorrect,
      chosen: danfoLane,
      correctOption: danfoQuestion.correctOption,
      explanation: danfoQuestion.explanation,
    });
    if (isCorrect) {
      feedIjapa(30, next.score);
    }
  };

  const handleNextDanfoStop = () => {
    setDanfoFeedback(null);
    setDanfoLane('A');
  };

  const handleResetDanfo = () => {
    setDanfo(createInitialDanfoState(10));
    setDanfoLane('A');
    setDanfoFeedback(null);
  };

  const handleShootPenalty = (corner: 'A' | 'B' | 'C' | 'D') => {
    if (penalty.finished || penaltyFeedback) return;
    const scored = corner === penaltyQuestion.correctOption;
    const next = evaluatePenaltyKick(penalty, scored);
    setPenalty(next);
    setPenaltyFeedback({
      scored,
      chosen: corner,
      correctOption: penaltyQuestion.correctOption,
      explanation: penaltyQuestion.explanation,
    });
    if (scored) {
      feedIjapa(35);
    }
  };

  const handleResetPenalty = () => {
    setPenalty(createInitialPenaltyState(5));
    setPenaltyFeedback(null);
  };

  // Keyboard support for Danfo lanes (A-D + Enter to drive)
  useEffect(() => {
    if (activeGame !== 'danfo') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const key = e.key.toUpperCase();
      if (key === 'A' || key === 'B' || key === 'C' || key === 'D') {
        if (!danfoFeedback && !danfo.finished) {
          setDanfoLane(key);
        }
      } else if (e.key === 'Enter' && !danfo.finished) {
        if (danfoFeedback) {
          handleNextDanfoStop();
        } else {
          handleDriveDanfo();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGame, danfoLane, danfo, danfoFeedback]);

  const laneIndexMap: Record<'A' | 'B' | 'C' | 'D', number> = { A: 0, B: 1, C: 2, D: 3 };
  const busLeftPct = 12.5 + laneIndexMap[danfoLane] * 25;

  return (
    <div className="space-y-6 sy-enter">
      {/* Arcade Header + Ijapa Study Companion Strip */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              Nigerian CBT Arcade · Learn fast, feed Ijapa, build daily streak
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-slate-950 dark:text-slate-50">
              Real JAMB, WAEC &amp; NECO questions inside two crisp Nigerian games
            </h2>
          </div>

          {/* Ijapa Study Pet Widget */}
          <div className="flex items-center gap-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 px-4 py-3 min-w-[260px]">
            <svg viewBox="0 0 48 48" className="h-11 w-11 shrink-0" role="img" aria-label="Ijapa the study tortoise">
              <ellipse cx="24" cy="30" rx="15" ry="10" fill="#0B6E4F" />
              <ellipse cx="24" cy="28" rx="11" ry="7" fill="#10b981" />
              <circle cx="40" cy="27" r="5" fill="#6ee7b7" />
              <circle cx="42" cy="26" r="1.2" fill="#0f172a" />
              <rect x="13" y="37" width="4" height="5" rx="2" fill="#059669" />
              <rect x="30" y="37" width="4" height="5" rx="2" fill="#059669" />
            </svg>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-bold text-slate-950 dark:text-slate-50 truncate">
                  Ijapa · Lvl {ijapa.level}
                </span>
                <span className="font-mono tabular-nums text-[#0B6E4F] dark:text-emerald-400">
                  {ijapa.xp} XP
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                {ijapa.stageTitle} · Fed {ijapa.fedCount}×
              </p>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-emerald-200/70 dark:bg-emerald-950 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0B6E4F] dark:bg-emerald-400 transition-all duration-300"
                  style={{ width: `${ijapa.progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Game Switcher & Subject Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div
            role="tablist"
            aria-label="Choose CBT game"
            className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeGame === 'danfo'}
              onClick={() => setActiveGame('danfo')}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeGame === 'danfo'
                  ? 'bg-[#0B6E4F] text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Danfo Dash (Ketu → UNILAG)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeGame === 'penalty'}
              onClick={() => setActiveGame('penalty')}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeGame === 'penalty'
                  ? 'bg-[#0B6E4F] text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Penalty Shootout (5 Kicks)
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="arcade-subject-select" className="text-slate-500 dark:text-slate-400 font-medium">
              Questions:
            </label>
            <select
              id="arcade-subject-select"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100"
            >
              <option value="All Subjects">All Subjects (Mixed CBT)</option>
              <option value="English">Use of English</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Physics">Physics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Biology">Biology</option>
              <option value="Economics">Economics</option>
            </select>
          </div>
        </div>
      </div>

      {/* GAME 1: DANFO DASH */}
      {activeGame === 'danfo' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Lagos Expressway Stage */}
          <div className="xl:col-span-7 rounded-2xl border border-slate-800 bg-slate-950 text-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
              <span className="text-amber-300 font-bold">
                Stop: {DANFO_STOPS[Math.min(danfo.stopIndex, DANFO_STOPS.length - 1)]} ({danfo.stopIndex}/{danfo.totalStops})
              </span>
              <span className="text-emerald-300">Speed: {danfo.speedKmh} km/h</span>
              <span className="flex items-center gap-1 text-amber-400">
                <Flame className="h-3.5 w-3.5" /> Combo ×{danfo.combo}
              </span>
              <span className="font-bold text-white">Score: {danfo.score}</span>
            </div>

            {/* 4-Lane Lagos Highway Canvas */}
            <div className="relative h-56 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden select-none">
              {/* Lane Dividers */}
              <div className="absolute inset-0 grid grid-cols-4">
                {(['A', 'B', 'C', 'D'] as const).map((lane) => {
                  const selected = danfoLane === lane;
                  return (
                    <button
                      key={lane}
                      type="button"
                      disabled={danfo.finished || Boolean(danfoFeedback)}
                      onClick={() => setDanfoLane(lane)}
                      aria-label={`Steer Danfo to Lane ${lane}`}
                      className={`relative border-r last:border-r-0 border-dashed border-slate-700/80 flex flex-col items-center justify-start pt-3 transition-colors ${
                        selected ? 'bg-amber-400/12' : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-lg font-mono text-sm font-bold ${
                          selected
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {lane}
                      </span>
                      <span className="mt-2 text-[10px] font-mono text-slate-400">
                        Lane {lane}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Yellow & Black Lagos Danfo Bus */}
              <div
                className="pointer-events-none absolute bottom-4 -translate-x-1/2 transition-all duration-200 ease-out"
                style={{ left: `${busLeftPct}%` }}
              >
                <div className="w-16 h-20 rounded-xl bg-amber-400 border-2 border-slate-950 shadow-lg flex flex-col justify-between p-1.5">
                  <div className="h-5 rounded-md bg-sky-900/90 border border-slate-950" />
                  <div className="space-y-0.5">
                    <div className="h-1.5 bg-slate-950 rounded-xs" />
                    <div className="h-1 bg-slate-950 rounded-xs" />
                  </div>
                  <div className="text-[9px] font-mono font-black text-center text-slate-950">
                    DANFO
                  </div>
                </div>
              </div>
            </div>

            {/* Route Progress Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span>Ketu Park</span>
                <span>Yaba</span>
                <span>UNILAG Gate</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${(danfo.stopIndex / danfo.totalStops) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right 5 cols: Active Question & Drive Controls */}
          <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            {danfo.finished ? (
              <div className="space-y-4 text-center py-4">
                <Trophy className="mx-auto h-10 w-10 text-amber-500" />
                <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-slate-50">
                  Arrived at UNILAG Gate!
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Score: <strong className="font-mono">{danfo.score}</strong> · Accuracy:{' '}
                  <strong className="font-mono">
                    {danfo.correctCount}/{danfo.totalStops}
                  </strong>{' '}
                  · Best Streak: <strong className="font-mono">×{danfo.maxCombo}</strong>
                </p>
                <p className="text-xs text-[#0B6E4F] dark:text-emerald-400 font-semibold">
                  Best Danfo Score Saved: {Math.max(petRaw.bestDanfo, danfo.score)} pts
                </p>
                <button
                  type="button"
                  onClick={handleResetDanfo}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08533b] px-5 py-2 text-sm font-semibold text-white"
                >
                  <RotateCcw className="h-4 w-4" /> Drive another route
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{danfoQuestion.subject}</span>
                  <span>Keys: A–D steer · Enter drive</span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-slate-950 dark:text-slate-50 leading-relaxed">
                  {danfoQuestion.stem}
                </p>

                <div className="space-y-2">
                  {(['A', 'B', 'C', 'D'] as const).map((lane) => {
                    const selected = danfoLane === lane;
                    const isRight = lane === danfoQuestion.correctOption;
                    let cls =
                      'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200';
                    if (danfoFeedback && isRight) {
                      cls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200';
                    } else if (danfoFeedback && danfoFeedback.chosen === lane && !isRight) {
                      cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200';
                    } else if (selected) {
                      cls = 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 text-slate-950 dark:text-amber-100';
                    }
                    return (
                      <button
                        key={lane}
                        type="button"
                        disabled={Boolean(danfoFeedback)}
                        onClick={() => setDanfoLane(lane)}
                        className={`flex w-full min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs sm:text-sm transition-colors ${cls}`}
                      >
                        <span>
                          <strong className="mr-2 font-mono">{lane}.</strong>
                          {danfoQuestion.options[lane]}
                        </span>
                        {danfoFeedback && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                        {danfoFeedback && danfoFeedback.chosen === lane && !isRight && (
                          <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {danfoFeedback ? (
                  <div className="space-y-3">
                    <p className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      <strong>
                        {danfoFeedback.correct
                          ? 'Clean overtake! +30 XP for Ijapa.'
                          : `Traffic delay — Lane ${danfoFeedback.correctOption} was clear.`}
                      </strong>{' '}
                      {danfoFeedback.explanation}
                    </p>
                    <button
                      type="button"
                      onClick={handleNextDanfoStop}
                      className="min-h-[44px] w-full rounded-xl bg-[#0B6E4F] hover:bg-[#08533b] px-4 py-2 text-sm font-semibold text-white"
                    >
                      Next bus stop →
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleDriveDanfo}
                    className="min-h-[44px] w-full rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950"
                  >
                    Drive through Lane {danfoLane} (GO)
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* GAME 2: PENALTY SHOOTOUT */}
      {activeGame === 'penalty' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 6 cols: Stadium Goalpost */}
          <div className="xl:col-span-6 rounded-2xl border border-slate-800 bg-[#123322] text-white p-6 space-y-5">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="font-bold text-emerald-300">YOU {penalty.playerGoals}</span>
              <span className="text-slate-300">
                Kick {Math.min(penalty.kickIndex + 1, penalty.totalKicks)} / {penalty.totalKicks}
              </span>
              <span className="font-bold text-amber-300">RIVAL {penalty.rivalGoals}</span>
            </div>

            {/* Goal Frame with 4 Clickable Corners */}
            <div className="rounded-xl border-4 border-white/90 bg-emerald-950/60 p-4 grid grid-cols-2 gap-3 min-h-[210px]">
              {(['A', 'B', 'C', 'D'] as const).map((corner) => (
                <button
                  key={corner}
                  type="button"
                  disabled={penalty.finished || Boolean(penaltyFeedback)}
                  onClick={() => handleShootPenalty(corner)}
                  className="rounded-xl border border-dashed border-emerald-400/50 bg-emerald-900/40 hover:bg-emerald-700/50 p-4 flex flex-col items-center justify-center gap-1 transition-colors disabled:opacity-60"
                >
                  <span className="font-mono text-lg font-bold text-amber-300">Shoot {corner}</span>
                  <span className="text-[11px] text-emerald-100/80">
                    {corner === 'A'
                      ? 'Top Left'
                      : corner === 'B'
                        ? 'Top Right'
                        : corner === 'C'
                          ? 'Bottom Left'
                          : 'Bottom Right'}
                  </span>
                </button>
              ))}
            </div>

            {/* 5-Kick History Dots (semantic outcome icons, not decorative) */}
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-emerald-200">Your kicks:</span>
              <div className="flex items-center gap-2">
                {Array.from({ length: penalty.totalKicks }).map((_, idx) => {
                  const rec = penalty.history[idx];
                  return (
                    <span
                      key={idx}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold ${
                        !rec
                          ? 'border-emerald-700 text-emerald-500'
                          : rec.playerScored
                            ? 'border-emerald-400 bg-emerald-500/30 text-white'
                            : 'border-rose-400 bg-rose-500/30 text-rose-100'
                      }`}
                    >
                      {!rec ? idx + 1 : rec.playerScored ? 'G' : 'X'}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 6 cols: Penalty Question */}
          <div className="xl:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            {penalty.finished ? (
              <div className="space-y-4 text-center py-4">
                <Gamepad2 className="mx-auto h-10 w-10 text-[#0B6E4F] dark:text-emerald-400" />
                <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-slate-50">
                  {penalty.winner === 'player'
                    ? 'Full Time — You Won the Shootout!'
                    : penalty.winner === 'draw'
                      ? 'Full Time — Draw!'
                      : 'Full Time — Rival Edged It!'}
                </h3>
                <p className="text-sm font-mono text-slate-600 dark:text-slate-300">
                  Final Score: You {penalty.playerGoals} – {penalty.rivalGoals} Rival
                </p>
                <button
                  type="button"
                  onClick={handleResetPenalty}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08533b] px-5 py-2 text-sm font-semibold text-white"
                >
                  <RotateCcw className="h-4 w-4" /> Play another 5-kick shootout
                </button>
              </div>
            ) : (
              <>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {penaltyQuestion.subject} · Pick the right option to score!
                </p>
                <p className="text-sm sm:text-base font-semibold text-slate-950 dark:text-slate-50 leading-relaxed">
                  {penaltyQuestion.stem}
                </p>

                <div className="space-y-2">
                  {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                    const isRight = letter === penaltyQuestion.correctOption;
                    let cls =
                      'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-[#0B6E4F]';
                    if (penaltyFeedback && isRight) {
                      cls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200';
                    } else if (penaltyFeedback && penaltyFeedback.chosen === letter && !isRight) {
                      cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200';
                    }
                    return (
                      <button
                        key={letter}
                        type="button"
                        disabled={Boolean(penaltyFeedback)}
                        onClick={() => handleShootPenalty(letter)}
                        className={`flex w-full min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs sm:text-sm transition-colors ${cls}`}
                      >
                        <span>
                          <strong className="mr-2 font-mono">{letter}.</strong>
                          {penaltyQuestion.options[letter]}
                        </span>
                        {penaltyFeedback && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                        {penaltyFeedback && penaltyFeedback.chosen === letter && !isRight && (
                          <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {penaltyFeedback && (
                  <div className="space-y-3">
                    <p className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      <strong>
                        {penaltyFeedback.scored
                          ? 'GOAL! Top corner finish (+35 XP for Ijapa).'
                          : `Saved by the keeper! Answer was ${penaltyFeedback.correctOption}.`}
                      </strong>{' '}
                      {penaltyFeedback.explanation}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPenaltyFeedback(null)}
                      className="min-h-[44px] w-full rounded-xl bg-[#0B6E4F] hover:bg-[#08533b] px-4 py-2 text-sm font-semibold text-white"
                    >
                      Step up for next kick →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
