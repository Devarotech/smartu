import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Layers, RefreshCw, RotateCcw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { CardListSkeleton } from './UiPrimitives';
import { getCachedFlashcardsForUser } from '../engine/offlineQueue';

interface MistakeNotebookProps {
  onRetestSaved: () => void;
}

export const MistakeNotebook: React.FC<MistakeNotebookProps> = ({ onRetestSaved }) => {
  const { pushToast } = useUiPreferences();
  const [mistakes, setMistakes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [retestItem, setRetestItem] = useState<any>(null);
  const [selfExplanation, setSelfExplanation] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [retestResult, setRetestResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadMistakes = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/mistakes');
      setMistakes(res.mistakes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMistakes();
  }, []);

  const submitFinaleRetest = async () => {
    if (!retestItem?.freshQuestion || !selectedOption) return;
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/attempts', {
        method: 'POST',
        body: JSON.stringify({
          questionId: retestItem.freshQuestion.id,
          selectedOption,
          selfExplanation: selfExplanation.trim() || null,
          hintsUsed: 0,
          helpType: 'everyday_analogy',
          attemptMode: 'independent',
          sessionType: 'mistake_retest',
          timeSpentMs: 15000,
        }),
      });
      setRetestResult(res);
      pushToast(
        res.outcome === 'correct'
          ? 'Retest solved independently! Marked as overcome.'
          : 'Retest recorded — review the worked step and try again later.',
        res.outcome === 'correct' ? 'success' : 'info'
      );
      onRetestSaved();
      await loadMistakes();
    } finally {
      setSubmitting(false);
    }
  };

  if (retestItem && retestItem.freshQuestion) {
    const fq = retestItem.freshQuestion;
    return (
      <div className="sy-enter mx-auto max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
            Mistake Notebook · Independent Retest
          </span>
          <button
            type="button"
            onClick={() => {
              setRetestItem(null);
              setRetestResult(null);
              setSelfExplanation('');
              setSelectedOption(null);
            }}
            className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:underline"
          >
            Back to notebook
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2">
          <label htmlFor="self-exp" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
            Step 1: Explain your earlier mistake in your own words
          </label>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Earlier you picked option {retestItem.selectedOption} on “{retestItem.stem}”. Why did
            that step break?
          </p>
          <textarea
            id="self-exp"
            rows={3}
            disabled={Boolean(retestResult)}
            value={selfExplanation}
            onChange={(e) => setSelfExplanation(e.target.value)}
            placeholder="e.g. I used v × t as if speed stayed at 20 m/s from the start, instead of average speed ½(u + v) × t."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="space-y-3">
          <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
            Step 2: Solve this differently worded fresh question without help
          </span>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">{fq.stem}</h2>
          <div className="space-y-2" role="radiogroup" aria-label="Fresh twin options">
            {fq.options &&
              Object.entries(fq.options).map(([key, label]) => {
                const active = selectedOption === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={Boolean(retestResult)}
                    onClick={() => setSelectedOption(key)}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 font-semibold text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">{key}.</span>
                    <span>{String(label)}</span>
                  </button>
                );
              })}
          </div>
        </div>

        {!retestResult ? (
          <button
            type="button"
            disabled={submitting || !selectedOption}
            onClick={submitFinaleRetest}
            className="min-h-[48px] w-full rounded-xl bg-[#0B6E4F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
          >
            {submitting ? 'Checking...' : 'Submit independent retest'}
          </button>
        ) : (
          <div
            className={`rounded-xl border p-4 text-sm ${
              retestResult.outcome === 'correct'
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-950 dark:text-red-100'
            }`}
          >
            <p className="font-bold">
              {retestResult.outcome === 'correct'
                ? 'Solved independently! Your Mistake Notebook now marks this mistake as overcome.'
                : `Not quite yet — the correct option is ${fq.correctOption}. ${fq.workedSolution}`}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 sy-enter">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Mistake Notebook</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Every miss is saved with what you chose, the exact step that broke, an everyday analogy,
          and a fresh same-skill question to prove you overcame it independently.
        </p>
      </div>

      {loading ? (
        <CardListSkeleton rows={3} />
      ) : mistakes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">No mistakes recorded yet.</p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Any missed question during your diagnostic, guided practice, or CBT mock appears here
            automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {mistakes.map((m: any) => (
            <article
              key={m.attemptId}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  <strong className="text-slate-800 dark:text-slate-200">{m.subject}</strong> · {m.topic} · {m.skillName}
                </span>
                {m.resolvedIndependently ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Solved new version independently later
                  </span>
                ) : (
                  <span className="font-semibold text-amber-800 dark:text-amber-400">Needs independent retest</span>
                )}
              </div>

              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{m.stem}</h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                <div className="rounded-xl border border-red-100 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/35 p-3.5 space-y-1.5">
                  <span className="text-xs font-bold text-red-800 dark:text-red-300">
                    {m.format === 'wassce_theory' || m.writtenWork
                      ? `Your written working${
                          typeof m.marksEarned === 'number' && typeof m.marksTotal === 'number'
                            ? ` (${m.marksEarned}/${m.marksTotal} marks)`
                            : ''
                        }`
                      : `Your choice (${m.selectedOption || 'Unanswered'})`}
                  </span>
                  {m.writtenWork ? (
                    <>
                      <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line font-mono text-xs">
                        {m.writtenWork}
                      </p>
                      {m.theoryReport?.feedbackSummary && (
                        <p className="text-xs text-red-900 dark:text-red-200">
                          {m.theoryReport.feedbackSummary}
                        </p>
                      )}
                      {m.teacherFeedback && (
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          Teacher note: {m.teacherFeedback}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-800 dark:text-slate-200">
                      {m.chosenExplanation?.represents || 'Missed step'}
                    </p>
                  )}
                </div>
                <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/35 p-3.5">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {m.correctOption ? `Correct reasoning (${m.correctOption})` : 'Model marking scheme'}
                  </span>
                  <p className="mt-1 text-slate-800 dark:text-slate-200 whitespace-pre-line">{m.workedSolution}</p>
                </div>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300">
                <strong>Nigerian analogy:</strong> {m.analogy}
              </p>

              {m.resolvedAttempt?.selfExplanation && (
                <p className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-700 dark:text-slate-300">
                  <strong>Your explanation in your own words:</strong> “{m.resolvedAttempt.selfExplanation}”
                </p>
              )}

              {m.freshQuestion && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRetestItem(m);
                      setRetestResult(null);
                      setSelfExplanation('');
                      setSelectedOption(null);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09593F]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {m.resolvedIndependently
                      ? 'Practise fresh version again'
                      : 'Explain mistake & solve fresh same-skill question'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export const FlashcardsView: React.FC<{ userId?: number }> = ({ userId }) => {
  const { pushToast } = useUiPreferences();
  const [cards, setCards] = useState<any[]>([]);
  const [offlineMode, setOfflineMode] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'due' | 'mistake' | 'curated'>('due');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [revealed, setRevealed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [requeueNotice, setRequeueNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCards = async () => {
    setLoading(true);
    setOfflineMode(false);
    try {
      const res = await apiFetch('/api/flashcards');
      setCards(res.flashcards || []);
    } catch {
      if (userId) {
        const cached = await getCachedFlashcardsForUser(userId);
        setCards(cached);
        setOfflineMode(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCards();
  }, [userId]);

  const availableSubjects = Array.from(new Set(cards.map((c) => c.subject).filter(Boolean))).sort();

  const filtered = cards.filter((c) => {
    if (subjectFilter !== 'all' && c.subject !== subjectFilter) return false;
    if (sourceFilter === 'due') return c.isDue;
    if (sourceFilter === 'mistake') return c.source === 'mistake' || c.source === 'wordlab_english';
    if (sourceFilter === 'curated') return c.source === 'curated';
    return true;
  });

  const currentCard = filtered[activeIndex] || filtered[0] || null;

  // Spacebar shortcut to flip the active 3D flashcard
  useEffect(() => {
    if (!currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setRevealed((r) => !r);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentCard]);

  const rateCard = async (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!currentCard) return;
    setRequeueNotice(null);
    if (offlineMode || !navigator.onLine) {
      setRevealed(false);
      setRequeueNotice(
        'Offline study mode: card moved in your local review queue. Reconnect to sync spaced-repetition intervals.'
      );
      setCards((prev) => {
        const rest = prev.filter((c) => c.id !== currentCard.id);
        return [...rest, currentCard];
      });
      setActiveIndex(0);
      return;
    }
    const res = await apiFetch(`/api/flashcards/${currentCard.id}/review`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    });
    setRevealed(false);
    if (res.requeueInSession) {
      setRequeueNotice('Rated Again — this card stays queued to return in this session.');
      setCards((prev) => {
        const rest = prev.filter((c) => c.id !== currentCard.id);
        return [...rest, { ...currentCard, isDue: true, intervalDays: 1, repetitions: 0 }];
      });
      setActiveIndex(0);
    } else {
      const remainingBefore = filtered.length;
      await loadCards();
      setActiveIndex(0);
      if (remainingBefore <= 1 && sourceFilter === 'due') {
        pushToast('All due flashcards reviewed for now!', 'success');
      }
    }
  };

  return (
    <div className="space-y-6 sy-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Spaced-Repetition Flashcards
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            One card per misconception (duplicates prevented), plus curated formulas, grammar rules,
            and definitions. Tap the card or press <kbd className="rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[11px]">Space</kbd> to flip.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {availableSubjects.length > 1 && (
            <select
              aria-label="Filter flashcards by subject"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setActiveIndex(0);
                setRevealed(false);
              }}
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="all">All subjects ({availableSubjects.length})</option>
              {availableSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}
          <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
            {(
              [
                ['due', `Due (${cards.filter((c) => c.isDue && (subjectFilter === 'all' || c.subject === subjectFilter)).length})`],
                ['mistake', 'My mistakes & WordLab'],
                ['curated', 'Curated decks'],
                ['all', `All (${cards.filter((c) => subjectFilter === 'all' || c.subject === subjectFilter).length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSourceFilter(key);
                  setActiveIndex(0);
                  setRevealed(false);
                }}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  sourceFilter === key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {offlineMode && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs font-semibold text-amber-950 dark:text-amber-200">
          Offline study pack active: showing cached flashcards stored on this device. Reconnect to
          sync review dates.
        </div>
      )}

      {requeueNotice && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs font-semibold text-amber-950 dark:text-amber-200">
          {requeueNotice}
        </div>
      )}

      {loading ? (
        <CardListSkeleton rows={2} />
      ) : !currentCard ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
          <Layers className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {sourceFilter === 'due'
              ? 'All due flashcards are reviewed for now!'
              : 'No flashcards in this deck yet.'}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Switch to “Curated decks” or “All” to browse your saved cards.
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-5">
          {/* Card Deck Status Header */}
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span>
              <strong className="text-slate-800 dark:text-slate-200">{currentCard.subject}</strong> ·{' '}
              {currentCard.source === 'mistake'
                ? 'Saved from your mistake'
                : currentCard.source === 'wordlab_english'
                  ? 'Saved from WordLab'
                  : 'Curated deck'}
            </span>
            <span className="font-mono tabular-nums">
              Interval: {currentCard.intervalDays}d · Card {activeIndex + 1} of {filtered.length}
            </span>
          </div>

          {/* 3D Perspective Flip Card */}
          <div className="sy-flip-scene">
            <div
              onClick={() => setRevealed((r) => !r)}
              role="button"
              tabIndex={0}
              aria-label={revealed ? 'Show question front' : 'Flip flashcard to reveal answer'}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setRevealed((r) => !r);
                }
              }}
              className={`sy-flip-card relative min-h-[280px] w-full cursor-pointer select-none ${
                revealed ? 'is-flipped' : ''
              }`}
            >
              {/* Front Face */}
              <div className="sy-flip-face absolute inset-0 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Recall Prompt
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                    <Eye className="h-3.5 w-3.5" />
                    Tap to flip
                  </span>
                </div>

                <div className="my-auto py-4">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50 leading-snug">
                    {currentCard.front}
                  </h2>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Answer in your head first, then tap anywhere on this card (or press Space) to reveal the back.
                </p>
              </div>

              {/* Back Face */}
              <div className="sy-flip-face sy-flip-face-back absolute inset-0 flex flex-col justify-between rounded-2xl border-2 border-[#0B6E4F]/50 dark:border-emerald-500/50 bg-emerald-50/40 dark:bg-slate-900 p-6 sm:p-8 shadow-sm overflow-y-auto">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                    Verified Answer &amp; Rule
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Flip back
                  </span>
                </div>

                <div className="my-auto py-3 space-y-3">
                  <p className="text-base font-semibold text-slate-900 dark:text-slate-50 leading-relaxed">
                    {currentCard.back}
                  </p>
                  {currentCard.example && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-3.5 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                      <strong>Worked example:</strong> {currentCard.example}
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rate your recall below to schedule your next spaced review.
                </p>
              </div>
            </div>
          </div>

          {/* Action / Rating Bar below the 3D Flip Card */}
          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors"
            >
              <Eye className="h-4 w-4" />
              Flip card to check answer
            </button>
          ) : (
            <div className="sy-enter rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                How well did you recall it?
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => rateCard('again')}
                  className="min-h-[48px] rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs font-bold text-red-900 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-950/70"
                >
                  Again
                  <span className="block font-normal opacity-80">This session</span>
                </button>
                <button
                  type="button"
                  onClick={() => rateCard('hard')}
                  className="min-h-[48px] rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70"
                >
                  Hard
                  <span className="block font-normal opacity-80">1 day</span>
                </button>
                <button
                  type="button"
                  onClick={() => rateCard('good')}
                  className="min-h-[48px] rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/45 px-3 py-2 text-xs font-bold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/70"
                >
                  Good
                  <span className="block font-normal opacity-80">1 → 3 → 7 → 14d</span>
                </button>
                <button
                  type="button"
                  onClick={() => rateCard('easy')}
                  className="min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Easy
                  <span className="block font-normal opacity-80">Jump ahead</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
