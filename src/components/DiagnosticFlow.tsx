import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Pause, RotateCcw } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface DiagnosticFlowProps {
  firstName: string;
  initialMode: 'welcome' | 'running';
  onFinishToHome: (recommendedSkillId?: string | null) => void;
  onPausedToHome: () => void;
}

export const DiagnosticFlow: React.FC<DiagnosticFlowProps> = ({
  firstName,
  initialMode,
  onFinishToHome,
  onPausedToHome,
}) => {
  const [stage, setStage] = useState<'welcome' | 'running' | 'results'>(initialMode);
  const [questionCount, setQuestionCount] = useState(10);
  const [totalQuestions, setTotalQuestions] = useState(10);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [question, setQuestion] = useState<any>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isGuess, setIsGuess] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [reviewItems, setReviewItems] = useState<any[]>([]);
  const [showEndExplanations, setShowEndExplanations] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  const startOrResume = async (restart = false) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/diagnostic/start', {
        method: 'POST',
        body: JSON.stringify({ questionCount, restart }),
      });
      setTotalQuestions(res.totalQuestions);
      setAnsweredCount(res.answeredCount);
      setQuestion(res.question);
      setSelectedOption(null);
      setIsGuess(false);
      startTimeRef.current = Date.now();
      setStage('running');
    } catch (err: any) {
      setError(err.message || 'Unable to start first check.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialMode === 'running') {
      startOrResume(false);
    }
  }, [initialMode]);

  const submitAnswer = async (notSure = false) => {
    if (!question) return;
    if (!notSure && !selectedOption) return;
    setError(null);
    setLoading(true);
    try {
      const elapsed = Date.now() - startTimeRef.current;
      const res = await apiFetch('/api/diagnostic/answer', {
        method: 'POST',
        body: JSON.stringify({
          questionId: question.id,
          selectedOption: notSure ? null : selectedOption,
          notSure,
          isGuess: notSure ? false : isGuess,
          timeSpentMs: elapsed,
        }),
      });

      if (res.status === 'completed') {
        setSummary(res.summary);
        setReviewItems(res.reviewItems || []);
        setStage('results');
      } else {
        setTotalQuestions(res.totalQuestions);
        setAnsweredCount(res.answeredCount);
        setQuestion(res.question);
        setSelectedOption(null);
        setIsGuess(false);
        startTimeRef.current = Date.now();
      }
    } catch (err: any) {
      setError(err.message || 'Could not record response.');
    } finally {
      setLoading(false);
    }
  };

  const handlePause = async () => {
    setLoading(true);
    try {
      await apiFetch('/api/diagnostic/pause', { method: 'POST' });
      onPausedToHome();
    } catch (err: any) {
      setError(err.message || 'Could not pause.');
    } finally {
      setLoading(false);
    }
  };

  // EXACT WELCOME SCREEN (Section 3: "Then show this and nothing else")
  if (stage === 'welcome') {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#F7F8F6] dark:bg-[#090D16] px-4 py-12">
        <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center">
          <p className="text-lg sm:text-xl font-medium leading-relaxed text-slate-900 dark:text-slate-100">
            Welcome, {firstName}! Before we begin, let’s try a few questions together. Your answers
            will help me see what you already know and choose what we practise first.
          </p>
          {error && (
            <p className="mt-4 text-sm font-medium text-red-700 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}
          <div className="mt-8">
            <button
              type="button"
              disabled={loading}
              onClick={() => startOrResume(false)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-7 py-3 text-base font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
            >
              {loading ? 'Preparing check...' : 'Start my first check'}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // RUNNING DIAGNOSTIC (Explanations strictly held until the end)
  if (stage === 'running') {
    return (
      <div className="min-h-screen bg-[#F7F8F6] dark:bg-[#090D16] px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100">First check</h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                Question {answeredCount + 1} of {totalQuestions} · Explanations held until the end
              </p>
            </div>
            <div className="flex items-center gap-3">
              {answeredCount === 0 && (
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span>Length:</span>
                  <select
                    aria-label="Diagnostic length"
                    value={questionCount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setQuestionCount(val);
                      setTotalQuestions(val);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                  >
                    {[8, 10, 12, 14].map((n) => (
                      <option key={n} value={n}>
                        {n} questions
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={handlePause}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause &amp; resume later
              </button>
            </div>
          </div>

          {/* Clean progress bar */}
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full bg-[#0B6E4F] dark:bg-emerald-500 transition-all duration-200"
              style={{ width: `${Math.round((answeredCount / Math.max(1, totalQuestions)) * 100)}%` }}
            />
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-red-200 dark:border-rose-800 bg-red-50 dark:bg-rose-950/50 p-3 text-sm text-red-900 dark:text-rose-200">
              {error}
            </div>
          )}

          {question ? (
            <article className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{question.subject}</span>
                <span aria-hidden="true">·</span>
                <span>{question.topic}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {question.difficulty === 1
                    ? 'Foundation check'
                    : question.difficulty === 3
                      ? 'Application check'
                      : 'Moderate level'}
                </span>
              </div>

              <h2 className="mt-4 text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100">
                {question.stem}
              </h2>

              <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Answer options">
                {question.options &&
                  Object.entries(question.options).map(([key, label]) => {
                    const active = selectedOption === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSelectedOption(key)}
                        className={`flex min-h-[52px] w-full items-center gap-3.5 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                          active
                            ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-slate-900 dark:text-emerald-100 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                            active ? 'bg-[#0B6E4F] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {key}
                        </span>
                        <span>{String(label)}</span>
                      </button>
                    );
                  })}
              </div>

              {/* Optional "I guessed" checkbox shown after selecting an option */}
              {selectedOption && (
                <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isGuess}
                    onChange={(e) => setIsGuess(e.target.checked)}
                    className="h-4 w-4 accent-[#0B6E4F]"
                  />
                  <span>I guessed this answer (helps SmartYou avoid false confidence)</span>
                </label>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => submitAnswer(true)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <HelpCircle className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  I’m not sure yet
                </button>

                <button
                  type="button"
                  disabled={loading || !selectedOption}
                  onClick={() => submitAnswer(false)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save & next'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ) : (
            <div className="mt-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
              Loading your next check question...
            </div>
          )}
        </div>
      </div>
    );
  }

  // DIAGNOSTIC RESULTS (No score estimate! 1 strength, 1 skill to work on, 1 lesson, readiness table)
  const readinessLabel: Record<string, { text: string; cls: string }> = {
    strong: { text: 'Strong', cls: 'text-emerald-800 dark:text-emerald-400 font-semibold' },
    developing: { text: 'Developing', cls: 'text-slate-700 dark:text-slate-300 font-semibold' },
    priority: { text: 'Priority', cls: 'text-amber-800 dark:text-amber-400 font-semibold' },
    still_to_check: { text: 'Still to check', cls: 'text-slate-500 dark:text-slate-400' },
    mastered: { text: 'Mastered', cls: 'text-emerald-900 dark:text-emerald-300 font-semibold' },
  };

  return (
    <div className="min-h-screen bg-[#F7F8F6] dark:bg-[#090D16] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">First Check Complete</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            Here is where to start, {firstName}.
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            SmartYou does not guess an exam score from a short check. Instead, we map which skills
            look steady, which step needs attention first, and what we still need to check.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">One strength</span>
              <h2 className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                {summary?.strength ? summary.strength.skillName : 'Steady baseline effort'}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {summary?.strength
                  ? `${summary.strength.subject} — ${summary.strength.reason}`
                  : 'We will confirm your strongest skills as you complete your first guided session.'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-400">Specific skill to work on</span>
              <h2 className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                {summary?.focusSkill ? summary.focusSkill.skillName : 'Harder exam applications'}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {summary?.focusSkill
                  ? `${summary.focusSkill.subject} — ${summary.focusSkill.reason}`
                  : 'No errors spotted on this check — ready for harder exam-style questions.'}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 p-4">
              <span className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">Recommended first lesson</span>
              <h2 className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                {summary?.recommendedLesson?.skillName || 'Start guided practice'}
              </h2>
              <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                {summary?.recommendedLesson
                  ? `${summary.recommendedLesson.subject} · ${summary.recommendedLesson.topic}`
                  : 'Targeted drill built from your check.'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onFinishToHome(summary?.recommendedLesson?.skillId)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-6 py-3 text-sm font-semibold text-white hover:bg-[#09593F]"
            >
              Start recommended lesson
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onFinishToHome(null)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Go to my home briefing
            </button>
            <button
              type="button"
              onClick={() => setShowEndExplanations((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-sm font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
            >
              <RotateCcw className="h-4 w-4" />
              {showEndExplanations ? 'Hide held explanations' : `Review ${reviewItems.length} check answers`}
            </button>
          </div>
        </div>

        {/* Topic & Skill Readiness table */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Topic &amp; skill readiness</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Skills without enough evidence yet are honestly marked “Still to check”.
          </p>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {(summary?.topicReadiness || []).map((row: any) => {
              const badge = readinessLabel[row.readiness] || readinessLabel.still_to_check;
              return (
                <div
                  key={row.skillId}
                  className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{row.skillName}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {row.subject} · {row.topic}
                    </div>
                  </div>
                  <span className={`text-xs ${badge.cls}`}>{badge.text}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Held explanations now safely released */}
        {showEndExplanations && reviewItems.length > 0 && (
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Explanations from your first check
            </h2>
            {reviewItems.map(({ response, question: q }: any, idx: number) => (
              <div key={q?.id || idx} className="border-t border-slate-100 dark:border-slate-800 pt-4 first:border-t-0 first:pt-0">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Q{idx + 1} · {q?.subject} · {q?.topic}
                  </span>
                  <span
                    className={
                      response.outcome === 'correct'
                        ? 'font-semibold text-emerald-800 dark:text-emerald-400'
                        : 'font-semibold text-amber-800 dark:text-amber-400'
                    }
                  >
                    {response.outcome === 'correct'
                      ? 'Correct'
                      : response.outcome === 'skipped'
                        ? 'Not sure yet'
                        : `Picked ${response.selectedOption} · Answer ${q?.correctOption}`}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{q?.stem}</p>
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">{q?.workedSolution}</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  <strong className="text-slate-900 dark:text-slate-200">Exam cue:</strong> {q?.cue}
                </p>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
};
