import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  HERO_PHYSICS_FOLLOWUP,
  HERO_PHYSICS_PRIMARY,
  PENDING_HERO_ATTEMPT_KEY,
  buildSavedHeroAttempt,
  type SavedHeroAttempt,
} from '../engine/landingQuiz';

interface HeroMotionCardProps {
  cardRef?: React.RefObject<HTMLDivElement | null>;
  firstOptionRef?: React.RefObject<HTMLButtonElement | null>;
  onSaveProgress: (attempt: SavedHeroAttempt) => void;
}

export const HeroMotionCard: React.FC<HeroMotionCardProps> = ({
  cardRef,
  firstOptionRef,
  onSaveProgress,
}) => {
  const [step, setStep] = useState<'primary' | 'followup'>('primary');
  const [primaryPick, setPrimaryPick] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [followUpPick, setFollowUpPick] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [showFullSolution, setShowFullSolution] = useState(false);

  const activeQuestion = step === 'primary' ? HERO_PHYSICS_PRIMARY : HERO_PHYSICS_FOLLOWUP;
  const activePick = step === 'primary' ? primaryPick : followUpPick;
  const isCorrect = activePick === activeQuestion.correctOption;

  const handleChoose = (opt: 'A' | 'B' | 'C' | 'D') => {
    if (step === 'primary') {
      if (primaryPick) return;
      setPrimaryPick(opt);
    } else {
      if (followUpPick) return;
      setFollowUpPick(opt);
    }
    setShowFullSolution(false);
  };

  const handleOpenFollowUp = () => {
    setStep('followup');
    setShowFullSolution(false);
  };

  const handleSave = () => {
    const attempt = buildSavedHeroAttempt(primaryPick, followUpPick);
    try {
      localStorage.setItem(PENDING_HERO_ATTEMPT_KEY, JSON.stringify(attempt));
    } catch {
      // ignore storage quota errors
    }
    onSaveProgress(attempt);
  };

  const handleReviewAverageSpeed = () => {
    setShowFullSolution(true);
  };

  return (
    <div
      ref={cardRef}
      id="hero-live-question"
      tabIndex={-1}
      className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.18)] focus:outline-none focus:ring-2 focus:ring-[#084C37]/30 sm:p-6 dark:border-white/[0.08] dark:bg-[#11161B]"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.1em] text-stone-500 uppercase dark:text-stone-400">
        <span>{activeQuestion.label}</span>
        <span className="font-mono text-stone-600 tabular-nums dark:text-stone-300">
          {activeQuestion.code}
        </span>
      </div>

      {/* Question Stem */}
      <h2 className="mt-3 text-base font-semibold leading-snug text-stone-950 sm:text-[17px] dark:text-stone-50">
        {activeQuestion.stem}
      </h2>

      {/* 2x2 Options Grid */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {(['A', 'B', 'C', 'D'] as const).map((opt, idx) => {
          const isPicked = activePick === opt;
          const isRight = opt === activeQuestion.correctOption;
          const revealed = Boolean(activePick);

          let cls =
            'border-stone-200 bg-[#FAF9F6] text-stone-900 hover:border-[#084C37] hover:bg-emerald-50/40 dark:border-white/[0.1] dark:bg-[#0A0D10] dark:text-stone-100 dark:hover:border-emerald-500';
          if (revealed) {
            if (isRight) {
              cls =
                'border-emerald-600 bg-emerald-50/90 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100';
            } else if (isPicked && !isRight) {
              cls =
                'border-amber-500 bg-amber-50/90 text-stone-950 dark:border-amber-500 dark:bg-amber-950/50 dark:text-amber-100';
            } else {
              cls =
                'border-stone-200/70 bg-stone-50/60 text-stone-500 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-stone-400';
            }
          }

          return (
            <button
              key={opt}
              ref={idx === 0 ? firstOptionRef : undefined}
              type="button"
              disabled={revealed}
              data-testid={`hero-opt-${opt}`}
              onClick={() => handleChoose(opt)}
              className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${cls}`}
            >
              <span className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold opacity-80">{opt}</span>
                <span className="font-semibold">{activeQuestion.options[opt]}</span>
              </span>
              {revealed && isRight && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              )}
              {revealed && isPicked && !isRight && (
                <XCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Live Feedback Region ABOVE Actions */}
      <div aria-live="polite" role="status" className="mt-4">
        {!activePick ? (
          <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            Tap any option above — even a wrong choice — to see how SmartYou pinpoints the mistake.
          </p>
        ) : (
          <div className="space-y-3">
            <div
              data-testid="hero-feedback-box"
              className={`rounded-xl border p-4 text-xs leading-relaxed ${
                isCorrect
                  ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100'
                  : 'border-emerald-200/90 bg-emerald-50/60 text-stone-900 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-stone-100'
              }`}
            >
              <p className="font-semibold text-stone-950 dark:text-white">
                {isCorrect
                  ? `Correct — ${activeQuestion.correctOption} is right.`
                  : `You chose ${activePick}. ${activeQuestion.correctOption} is correct.`}
              </p>
              <p className="mt-1.5 text-stone-700 dark:text-stone-200">
                {activeQuestion.shortFeedbackByOption[activePick]}
              </p>
              <p className="mt-2 font-mono text-[13px] font-bold text-[#084C37] dark:text-emerald-300">
                {activeQuestion.formulaLine}
              </p>

              {/* Follow-up adaptive recommendation */}
              {step === 'followup' && (
                <p className="mt-2.5 border-t border-emerald-200/80 pt-2.5 font-medium text-stone-800 dark:border-emerald-800/60 dark:text-stone-200">
                  {isCorrect
                    ? 'Next step: You applied average speed cleanly on a new problem — you are ready to move on and save this topic.'
                    : 'Next step: Review the average-speed rule once more below before moving on so this trap cannot cost you marks in the exam hall.'}
                </p>
              )}
            </div>

            {/* Expandable Full Solution + Danfo Analogy + A–D Audit */}
            <div>
              <button
                type="button"
                aria-expanded={showFullSolution}
                onClick={() => setShowFullSolution((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-300"
              >
                <span>{showFullSolution ? 'Hide the full solution' : 'See the full solution'}</span>
                {showFullSolution ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {showFullSolution && (
                <div className="mt-2.5 space-y-3 rounded-xl border border-stone-200/90 bg-[#FAF9F6] p-4 text-xs text-stone-700 dark:border-white/[0.08] dark:bg-[#0A0D10] dark:text-stone-300">
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white">Worked steps</p>
                    <p className="mt-1 leading-relaxed">{activeQuestion.workedSolution}</p>
                  </div>

                  <div className="rounded-lg border border-stone-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-[#11161B]">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      Everyday Nigerian analogy
                    </p>
                    <p className="mt-1 leading-relaxed">{activeQuestion.danfoAnalogy}</p>
                  </div>

                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white">
                      Why every option (A–D) is right or wrong
                    </p>
                    <div className="mt-1.5 space-y-1">
                      {(['A', 'B', 'C', 'D'] as const).map((k) => (
                        <p key={k} className="leading-relaxed">
                          <span className="font-mono font-bold text-stone-900 dark:text-white">
                            {k}:
                          </span>{' '}
                          {activeQuestion.optionAudit[k]}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons AFTER Feedback */}
            <div className="space-y-2 pt-1">
              {step === 'primary' ? (
                <button
                  type="button"
                  onClick={handleOpenFollowUp}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#084C37] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  Try a similar question
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row">
                  {!isCorrect && (
                    <button
                      type="button"
                      onClick={handleReviewAverageSpeed}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:border-[#084C37] hover:text-[#084C37] dark:border-white/15 dark:bg-transparent dark:text-stone-100"
                    >
                      Review average speed again
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#084C37] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Save my progress
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              {step === 'primary' ? (
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex min-h-[40px] w-full items-center justify-center text-xs font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-300"
                >
                  Save my progress
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStep('primary');
                    setShowFullSolution(false);
                  }}
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Back to Question 01
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
