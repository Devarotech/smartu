import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, HelpCircle, Lightbulb, WifiOff } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { enqueueOfflineAttempt, getCachedQuestionsForUser } from '../engine/offlineQueue';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { FivePartExplanation } from './FivePartExplanation';
import { MathFormulaText } from './MathFormulaText';
import { useUiPreferences } from '../lib/uiPreferences';
import { CardListSkeleton, ReadingAndFocusToolbar } from './UiPrimitives';
import type { QuestionRecord } from '../engine/types';

interface PracticeWorkspaceProps {
  userId: number;
  initialSkillId?: string | null;
  initialQuestionId?: string | null;
  onAttemptSaved: () => void;
  onOfflineQueued: () => void;
}

export const PracticeWorkspace: React.FC<PracticeWorkspaceProps> = ({
  userId,
  initialSkillId = null,
  initialQuestionId = null,
  onAttemptSaved,
  onOfflineQueued,
}) => {
  const isOnline = useOnlineStatus();
  const { stemSizeClass, optionSizeClass, setFocusMode } = useUiPreferences();
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalBankCount, setTotalBankCount] = useState(0);
  const [subjectCounts, setSubjectCounts] = useState<Record<string, number>>({});
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());
  const [missedIds, setMissedIds] = useState<Set<string>>(new Set());
  const [examFilter, setExamFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [skillFilter, setSkillFilter] = useState(initialSkillId || 'all');

  const [activeQuestion, setActiveQuestion] = useState<QuestionRecord | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [writtenWork, setWrittenWork] = useState('');
  const [isGuess, setIsGuess] = useState(false);
  const [flagForTeacher, setFlagForTeacher] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [showCorrectExplanation, setShowCorrectExplanation] = useState(true);
  const [offlineSavedMsg, setOfflineSavedMsg] = useState<string | null>(null);
  const [drillStats, setDrillStats] = useState({ correct: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);
  const [loadingHint, setLoadingHint] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  const [usingOfflinePack, setUsingOfflinePack] = useState(false);

  const loadQuestions = async () => {
    setLoading(true);
    setError(null);
    setUsingOfflinePack(false);
    try {
      if (!isOnline) {
        throw new Error('offline');
      }
      const params = new URLSearchParams();
      params.set('limit', '40');
      params.set('offset', '0');
      if (examFilter !== 'all') params.set('exam', examFilter);
      if (subjectFilter !== 'all') params.set('subject', subjectFilter);
      if (formatFilter !== 'all') params.set('format', formatFilter);
      if (difficultyFilter !== 'all') params.set('difficulty', difficultyFilter);
      if (statusFilter !== 'all') params.set('filter', statusFilter);
      if (skillFilter !== 'all') params.set('skillId', skillFilter);

      const res = await apiFetch(`/api/questions?${params.toString()}`);
      setQuestions(res.questions || []);
      setTotalCount(res.totalCount ?? (res.questions || []).length);
      setTotalBankCount(res.totalBankCount ?? res.totalCount ?? (res.questions || []).length);
      setSubjectCounts(res.subjectCounts || {});
      setHasMore(Boolean(res.hasMore));
      setSeenIds(new Set(res.seenQuestionIds || []));
      setMissedIds(new Set(res.missedQuestionIds || []));

      if (initialQuestionId) {
        const match = (res.questions || []).find((q: QuestionRecord) => q.id === initialQuestionId);
        if (match) {
          openQuestion(match);
        }
      } else if (initialSkillId && !activeQuestion && res.questions?.length > 0) {
        openQuestion(res.questions[0]);
      }
    } catch (err: any) {
      // Fallback transparently to downloaded offline study packs in IndexedDB
      const cached = await getCachedQuestionsForUser(userId, {
        exam: examFilter,
        subject: subjectFilter,
        format: formatFilter,
        difficulty: difficultyFilter,
        skillId: skillFilter,
      });
      if (cached.length > 0) {
        setQuestions(cached);
        setUsingOfflinePack(true);
        if (initialQuestionId) {
          const match = cached.find((q) => q.id === initialQuestionId);
          if (match) openQuestion(match);
        } else if (initialSkillId && !activeQuestion) {
          openQuestion(cached[0]);
        }
      } else {
        setError(
          !isOnline
            ? 'You are offline and have no downloaded study packs yet. Connect briefly and tap "Save offline" on Home.'
            : err.message || 'Unable to load question catalogue.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [examFilter, subjectFilter, formatFilter, difficultyFilter, statusFilter, skillFilter]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || !isOnline) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', '40');
      params.set('offset', String(questions.length));
      if (examFilter !== 'all') params.set('exam', examFilter);
      if (subjectFilter !== 'all') params.set('subject', subjectFilter);
      if (formatFilter !== 'all') params.set('format', formatFilter);
      if (difficultyFilter !== 'all') params.set('difficulty', difficultyFilter);
      if (statusFilter !== 'all') params.set('filter', statusFilter);
      if (skillFilter !== 'all') params.set('skillId', skillFilter);

      const res = await apiFetch(`/api/questions?${params.toString()}`);
      setQuestions((prev) => [...prev, ...(res.questions || [])]);
      setHasMore(Boolean(res.hasMore));
    } catch {
      // Keep current page intact
    } finally {
      setLoadingMore(false);
    }
  };

  const openQuestion = (q: QuestionRecord) => {
    setActiveQuestion(q);
    setSelectedOption(null);
    setWrittenWork('');
    setIsGuess(false);
    setFlagForTeacher(false);
    setResult(null);
    setOfflineSavedMsg(null);
    setShowCorrectExplanation(true);
    setHintText(null);
    setHintError(null);
    startTimeRef.current = Date.now();
  };

  const handleRequestHint = async () => {
    if (!activeQuestion || loadingHint || hintText) return;
    if (!isOnline) {
      setHintError('Hints need an internet connection, or tap "I’m not sure yet" to see the full offline guide.');
      return;
    }
    setLoadingHint(true);
    setHintError(null);
    try {
      const res = await apiFetch<{ hint: string }>('/api/ai/hint', {
        method: 'POST',
        body: JSON.stringify({ questionId: activeQuestion.id }),
      });
      setHintText(res.hint);
    } catch (err: any) {
      setHintError(err.message || 'Could not load hint right now.');
    } finally {
      setLoadingHint(false);
    }
  };

  const handleSubmit = async (skip = false) => {
    if (!activeQuestion) return;
    if (!skip && activeQuestion.format !== 'wassce_theory' && !selectedOption) return;
    if (!skip && activeQuestion.format === 'wassce_theory' && writtenWork.trim().length < 3) return;

    setSubmitting(true);
    setOfflineSavedMsg(null);
    setError(null);
    const timeSpentMs = Date.now() - startTimeRef.current;
    const idempotencyKey = `att-${userId}-${activeQuestion.id}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;

    const payload = {
      questionId: activeQuestion.id,
      selectedOption: skip ? null : selectedOption,
      writtenWork: activeQuestion.format === 'wassce_theory' ? writtenWork : null,
      hintsUsed: 0,
      helpType: 'worked_steps',
      isNewQuestion: !seenIds.has(activeQuestion.id),
      attemptMode: skip ? 'skip' : isGuess ? 'reported_guess' : 'independent',
      sessionType: 'guided',
      timeSpentMs,
      idempotencyKey,
      teacherReviewFlag: flagForTeacher,
      attemptedAt: new Date().toISOString(),
    };

    if (!isOnline) {
      await enqueueOfflineAttempt({
        idempotencyKey,
        userId,
        payload,
        queuedAt: new Date().toISOString(),
      });
      onOfflineQueued();
      const localOutcome = skip
        ? 'skipped'
        : selectedOption === activeQuestion.correctOption
          ? 'correct'
          : 'incorrect';
      setResult({
        outcome: localOutcome,
        selectedExplanation:
          selectedOption && activeQuestion.optionExplanations[selectedOption]
            ? activeQuestion.optionExplanations[selectedOption]
            : null,
        twinQuestion: questions.find((q) => q.id === activeQuestion.twinQuestionId) || null,
      });
      setOfflineSavedMsg(
        'Saved offline in IndexedDB with an idempotency key — it will sync once when you reconnect.'
      );
      setSubmitting(false);
      return;
    }

    try {
      const res = await apiFetch('/api/attempts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setResult(res);
      setShowCorrectExplanation(res.outcome !== 'correct');
      setDrillStats((prev) => ({
        correct: prev.correct + (res.outcome === 'correct' ? 1 : 0),
        total: prev.total + 1,
      }));
      setSeenIds((prev) => new Set(prev).add(activeQuestion.id));
      if (res.outcome === 'incorrect') {
        setMissedIds((prev) => new Set(prev).add(activeQuestion.id));
      }
      onAttemptSaved();
    } catch (err: any) {
      setError(err.message || 'Could not submit answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTryFresh = () => {
    if (!activeQuestion) return;
    if (result?.twinQuestion) {
      openQuestion(result.twinQuestion);
      return;
    }
    const idx = questions.findIndex((q) => q.id === activeQuestion.id);
    const next = questions[(idx + 1) % Math.max(1, questions.length)];
    if (next) openQuestion(next);
  };

  if (activeQuestion) {
    const isTheory = activeQuestion.format === 'wassce_theory';
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setFocusMode(false);
              setActiveQuestion(null);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to catalogue
          </button>
          <div className="flex flex-wrap items-center gap-3">
            {drillStats.total > 0 && (
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                Session: {drillStats.correct}/{drillStats.total} correct
              </span>
            )}
            <ReadingAndFocusToolbar />
          </div>
        </div>

        <article
          key={activeQuestion.id}
          className="sy-enter rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">{activeQuestion.subject}</span>
            <span aria-hidden="true">·</span>
            <span>{activeQuestion.topic}</span>
            <span aria-hidden="true">·</span>
            <span>{activeQuestion.exam}</span>
            <span aria-hidden="true">·</span>
            <span>{activeQuestion.sourceType.replace(/_/g, ' ')}</span>
          </div>

          <h1 className={`mt-4 font-semibold leading-snug text-slate-900 dark:text-slate-50 ${stemSizeClass}`}>
            <MathFormulaText text={activeQuestion.stem} />
          </h1>

          {isTheory ? (
            <div className="mt-5 space-y-3">
              <label htmlFor="theory-work" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Write your step-by-step {activeQuestion.subject} WASSCE working and final answer
                (valid alternative methods earn full method &amp; accuracy marks)
              </label>
              <textarea
                id="theory-work"
                rows={5}
                disabled={Boolean(result)}
                value={writtenWork}
                onChange={(e) => setWrittenWork(e.target.value)}
                placeholder={
                  activeQuestion.skillId === 'math_quadratic_roots'
                    ? 'Example: (2x + 1)(x - 3) = 0, therefore x = 3 or x = -1/2'
                    : 'Show each formula, substitution, or concise sentence clearly to earn M1/A1/B1 marks...'
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none disabled:bg-slate-50 dark:disabled:bg-slate-800/60"
              />
              {!result && (
                <label className="flex min-h-[40px] items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={flagForTeacher}
                    onChange={(e) => setFlagForTeacher(e.target.checked)}
                    className="h-4 w-4 accent-[#0B6E4F]"
                  />
                  <span>Request teacher review if my alternative method is marked uncertain</span>
                </label>
              )}
            </div>
          ) : (
            <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Question options">
              {activeQuestion.options &&
                Object.entries(activeQuestion.options).map(([key, label]) => {
                  const chosen = selectedOption === key;
                  const isRight = result && key === activeQuestion.correctOption;
                  const isWrongChosen = result && chosen && key !== activeQuestion.correctOption;

                  let style =
                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/80';
                  if (isRight) {
                    style =
                      'border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-950 dark:text-emerald-100 font-semibold';
                  } else if (isWrongChosen) {
                    style =
                      'border-red-500 bg-red-50 dark:bg-red-950/45 text-red-950 dark:text-red-100 font-semibold';
                  } else if (chosen) {
                    style =
                      'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35 text-slate-900 dark:text-white font-semibold';
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={chosen}
                      disabled={Boolean(result)}
                      onClick={() => setSelectedOption(key)}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${optionSizeClass} ${style}`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                            isRight
                              ? 'bg-[#0B6E4F] text-white'
                              : isWrongChosen
                                ? 'bg-red-700 text-white'
                                : chosen
                                  ? 'bg-[#0B6E4F] text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {key}
                        </span>
                        <span>
                          <MathFormulaText text={String(label)} />
                        </span>
                      </div>
                      {isRight && (
                        <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Correct</span>
                      )}
                      {isWrongChosen && (
                        <span className="text-xs font-semibold text-red-800 dark:text-red-300">Your pick</span>
                      )}
                    </button>
                  );
                })}
            </div>
          )}

          {!result && hintText && (
            <div className="sy-enter mt-4 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/35 p-4 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
              <p className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                <Lightbulb className="h-4 w-4 shrink-0" />
                Exam-hall hint (answer kept hidden)
              </p>
              <p className="mt-1 leading-relaxed">
                <MathFormulaText text={hintText} />
              </p>
            </div>
          )}
          {!result && hintError && (
            <p className="mt-3 text-xs text-amber-800 dark:text-amber-300">{hintError}</p>
          )}

          {!result && !isTheory && selectedOption && (
            <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isGuess}
                onChange={(e) => setIsGuess(e.target.checked)}
                className="h-4 w-4 accent-[#0B6E4F]"
              />
              <span>I guessed this answer (will not count toward mastery)</span>
            </label>
          )}

          {!result && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70"
                >
                  <HelpCircle className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  I’m not sure yet
                </button>
                <button
                  type="button"
                  disabled={loadingHint || Boolean(hintText)}
                  onClick={handleRequestHint}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/35 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 disabled:opacity-50"
                >
                  <Lightbulb className="h-4 w-4" />
                  {loadingHint ? 'Getting hint…' : hintText ? 'Hint shown' : 'Need a hint?'}
                </button>
              </div>

              <button
                type="button"
                disabled={
                  submitting ||
                  (!isTheory && !selectedOption) ||
                  (isTheory && writtenWork.trim().length < 3)
                }
                onClick={() => handleSubmit(false)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
              >
                {submitting ? 'Checking...' : 'Check my answer'}
              </button>
            </div>
          )}

          {offlineSavedMsg && (
            <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <WifiOff className="h-4 w-4" />
              {offlineSavedMsg}
            </p>
          )}

          {result && result.outcome === 'correct' && !showCorrectExplanation && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
                Correct! Great independent work.
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCorrectExplanation(true)}
                  className="min-h-[40px] text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
                >
                  View five-part explanation
                </button>
                <button
                  type="button"
                  onClick={handleTryFresh}
                  className="min-h-[40px] rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09593F]"
                >
                  Try a fresh question
                </button>
              </div>
            </div>
          )}
        </article>

        {result && showCorrectExplanation && (
          <FivePartExplanation
            question={activeQuestion}
            selectedOption={selectedOption}
            outcome={result.outcome}
            selectedExplanation={result.selectedExplanation}
            theoryReport={result.theoryReport}
            preferredStyle={result.skillState?.recommendedHelpType}
            prerequisiteSkill={result.prerequisiteSkill}
            hasTwin={Boolean(result.twinQuestion || activeQuestion.twinQuestionId)}
            onTryFreshQuestion={handleTryFresh}
            onJumpPrerequisite={(prereqSkillId) => {
              setSkillFilter(prereqSkillId);
              setActiveQuestion(null);
            }}
          />
        )}
      </div>
    );
  }

  // Practice Catalogue View
  return (
    <div className="space-y-6 sy-enter">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Guided Practice Catalogue</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Untimed skill practice with immediate five-part explanations, Nigerian analogies, and
            fresh twin questions.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
          {questions.length} verified item{questions.length === 1 ? '' : 's'} shown
        </span>
      </div>

      {usingOfflinePack && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs font-medium text-amber-950 dark:text-amber-200 flex items-center gap-2">
          <WifiOff className="h-4 w-4 shrink-0" />
          Practising from your downloaded offline study pack — answers queue locally and sync once online.
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <select
          aria-label="Filter by exam"
          value={examFilter}
          onChange={(e) => setExamFilter(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">All exams</option>
          <option value="UTME">JAMB UTME</option>
          <option value="WASSCE">WAEC WASSCE</option>
        </select>

        <select
          aria-label="Filter by subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">
            All covered subjects (17{totalBankCount > 0 ? ` · ${totalBankCount.toLocaleString()} items` : ''})
          </option>
          {[
            'Use of English',
            'Mathematics',
            'Physics',
            'Chemistry',
            'Biology',
            'Economics',
            'Government',
            'Literature-in-English',
            'Agricultural Science',
            'Financial Accounting',
            'Commerce',
            'Civic Education',
            'Further Mathematics',
            'Christian Religious Studies',
            'Geography',
            'Islamic Religious Studies',
            'Computer Studies',
          ].map((subj) => (
            <option key={subj} value={subj}>
              {subj}
              {subjectCounts[subj] ? ` (${subjectCounts[subj].toLocaleString()})` : ''}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by format"
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">All formats</option>
          <option value="utme_objective">UTME objective</option>
          <option value="wassce_objective">WASSCE objective</option>
          <option value="wassce_theory">WASSCE theory (written)</option>
          <option value="practical_style">Practical-style</option>
        </select>

        <select
          aria-label="Filter by difficulty"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">All difficulties</option>
          <option value="1">Foundation (1)</option>
          <option value="2">Moderate (2)</option>
          <option value="3">Challenging (3)</option>
        </select>

        <select
          aria-label="Filter by history"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">Seen &amp; unseen</option>
          <option value="unseen">Unseen only</option>
          <option value="mistakes">Previous mistakes</option>
        </select>
      </div>

      {skillFilter !== 'all' && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 px-4 py-2.5 text-xs text-emerald-950 dark:text-emerald-200">
          <span>Filtered to recommended skill: <strong>{skillFilter.replace(/_/g, ' ')}</strong></span>
          <button
            type="button"
            onClick={() => setSkillFilter('all')}
            className="font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
          >
            Show all skills
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-900 dark:text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : questions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No verified items match those filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setExamFilter('all');
              setSubjectFilter('all');
              setFormatFilter('all');
              setDifficultyFilter('all');
              setStatusFilter('all');
              setSkillFilter('all');
            }}
            className="mt-3 text-sm font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {questions.map((q) => {
            const isMissed = missedIds.has(q.id);
            const isSeen = seenIds.has(q.id);
            return (
              <div
                key={q.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{q.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.exam}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.format.replace(/_/g, ' ')}</span>
                    {isMissed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-800 dark:text-amber-400">Previous mistake</span>
                      </>
                    )}
                    {!isSeen && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">Unseen</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">{q.stem}</p>
                </div>

                <button
                  type="button"
                  onClick={() => openQuestion(q)}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F] dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                >
                  <BookOpen className="h-4 w-4" />
                  Practise
                </button>
              </div>
            );
          })}
          {hasMore && !usingOfflinePack && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#F7F8F6] dark:bg-slate-950/60 px-5 py-4">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                Showing {questions.length.toLocaleString()} of {totalCount.toLocaleString()} matching verified questions
              </p>
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMore}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F] disabled:opacity-50"
              >
                {loadingMore ? 'Loading more…' : 'Load 40 more questions'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
