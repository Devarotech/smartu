import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calculator, ChevronDown, ChevronUp, Clock, Flag, Gauge, History, Keyboard, PenLine, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { ReadingAndFocusToolbar } from './UiPrimitives';
import { MathFormulaText } from './MathFormulaText';
import { RoughWorkPad } from './RoughWorkPad';

const ALL_COVERED_CBT_SUBJECTS = [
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
];

/**
 * Safe, non-eval arithmetic expression evaluator supporting +, -, *, /, decimals, and unary minus.
 */
function evaluateBasicArithmetic(expr: string): number {
  const cleaned = expr.replace(/\s+/g, '');
  if (!cleaned || !/^[0-9+\-*/.]+$/.test(cleaned)) {
    throw new Error('Invalid expression');
  }
  let pos = 0;
  const parseExpr = (): number => {
    let val = parseTerm();
    while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
      const op = cleaned[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };
  const parseTerm = (): number => {
    let val = parseFactor();
    while (pos < cleaned.length && (cleaned[pos] === '*' || cleaned[pos] === '/')) {
      const op = cleaned[pos++];
      const rhs = parseFactor();
      if (op === '/') {
        if (rhs === 0) throw new Error('Division by zero');
        val /= rhs;
      } else {
        val *= rhs;
      }
    }
    return val;
  };
  const parseFactor = (): number => {
    let sign = 1;
    if (cleaned[pos] === '-') {
      sign = -1;
      pos++;
    } else if (cleaned[pos] === '+') {
      pos++;
    }
    const start = pos;
    let dotSeen = false;
    while (pos < cleaned.length && (/[0-9]/.test(cleaned[pos]) || (cleaned[pos] === '.' && !dotSeen))) {
      if (cleaned[pos] === '.') dotSeen = true;
      pos++;
    }
    if (pos === start) throw new Error('Expected number');
    return sign * Number(cleaned.slice(start, pos));
  };
  const result = parseExpr();
  if (pos !== cleaned.length || !Number.isFinite(result)) {
    throw new Error('Unexpected token');
  }
  return result;
}

interface CbtMockRunnerProps {
  profile: any;
  onMockSubmitted: () => void;
}

export const CbtMockRunner: React.FC<CbtMockRunnerProps> = ({ profile, onMockSubmitted }) => {
  const { stemSizeClass, optionSizeClass, setFocusMode } = useUiPreferences();
  const [exam, setExam] = useState<'UTME' | 'WASSCE'>('UTME');
  const [mockMode, setMockMode] = useState<'quick' | 'full_utme'>('quick');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() => {
    const base: string[] = Array.isArray(profile?.subjects) && profile.subjects.length > 0
      ? profile.subjects.filter((s: string) => ALL_COVERED_CBT_SUBJECTS.includes(s))
      : ['Use of English', 'Mathematics', 'Physics', 'Chemistry'];
    if (!base.includes('Use of English')) base.unshift('Use of English');
    return base.slice(0, 4);
  });
  const [mockSession, setMockSession] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [showCalc, setShowCalc] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [gridFilter, setGridFilter] = useState<'all' | 'unanswered' | 'flagged'>('all');
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');
  const [calcOut, setCalcOut] = useState('0');
  const [submittedResult, setSubmittedResult] = useState<any>(null);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState<string | null>(null);
  const [reviewSubjectFilter, setReviewSubjectFilter] = useState<string>('all');
  const [reviewMissedOnly, setReviewMissedOnly] = useState<boolean>(false);
  const [showAllReview, setShowAllReview] = useState<boolean>(false);
  const [pastMocks, setPastMocks] = useState<any[]>([]);
  const [expandedHistoryId, setExpandedHistoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Per-question elapsed time tracking for Post-Mock Pacing Audit
  const timeByQuestionRef = useRef<Record<string, number>>({});
  const questionEnterAtRef = useRef<number>(Date.now());
  const activeQuestionIdRef = useRef<string | null>(null);
  const autoSubmittedRef = useRef<boolean>(false);

  const loadPastMocks = useCallback(async () => {
    try {
      const res = await apiFetch('/api/mocks');
      setPastMocks(Array.isArray(res.mocks) ? res.mocks : []);
    } catch {
      // Non-fatal if history cannot load
    }
  }, []);

  useEffect(() => {
    loadPastMocks();
  }, [loadPastMocks]);

  useEffect(() => {
    if (Array.isArray(profile?.subjects) && profile.subjects.length > 0 && !mockSession) {
      const filtered = profile.subjects.filter((s: string) => ALL_COVERED_CBT_SUBJECTS.includes(s));
      if (filtered.length > 0) {
        const next = exam === 'UTME'
          ? Array.from(new Set(['Use of English', ...filtered])).slice(0, 4)
          : filtered.slice(0, 5);
        setSelectedSubjects(next);
      }
    }
  }, [profile?.subjects, exam, mockSession]);

  const toggleMockSubject = (subject: string) => {
    if (exam === 'UTME' && subject === 'Use of English') return;
    const maxAllowed = exam === 'UTME' ? 4 : 5;
    setSelectedSubjects((prev) => {
      if (prev.includes(subject)) {
        if (prev.length <= 1) return prev;
        return prev.filter((s) => s !== subject);
      }
      if (prev.length >= maxAllowed) {
        return [...prev.slice(0, maxAllowed - 1), subject];
      }
      return [...prev, subject];
    });
  };

  const flushActiveQuestionTime = useCallback(() => {
    const qId = activeQuestionIdRef.current;
    if (!qId) return;
    const elapsed = Math.max(0, Date.now() - questionEnterAtRef.current);
    timeByQuestionRef.current[qId] = (timeByQuestionRef.current[qId] || 0) + elapsed;
    questionEnterAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (!mockSession || submittedResult || questions.length === 0) return;
    flushActiveQuestionTime();
    activeQuestionIdRef.current = questions[currentIdx]?.id || null;
    questionEnterAtRef.current = Date.now();
  }, [currentIdx, mockSession, submittedResult, questions, flushActiveQuestionTime]);

  useEffect(() => {
    if (!mockSession || submittedResult || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [mockSession, submittedResult, secondsLeft]);

  const subjectGroups = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, { firstIdx: number; indices: number[] }>();
    questions.forEach((q, idx) => {
      if (!map.has(q.subject)) {
        order.push(q.subject);
        map.set(q.subject, { firstIdx: idx, indices: [idx] });
      } else {
        map.get(q.subject)!.indices.push(idx);
      }
    });
    return order.map((subject) => {
      const entry = map.get(subject)!;
      const answeredCount = entry.indices.filter((i) => Boolean(answers[questions[i]?.id])).length;
      return {
        subject,
        firstIdx: entry.firstIdx,
        total: entry.indices.length,
        answered: answeredCount,
      };
    });
  }, [questions, answers]);

  const startMock = async () => {
    setLoading(true);
    setError(null);
    setSubmittedResult(null);
    setAutoSubmitNotice(null);
    setShowSubmitConfirm(false);
    setReviewSubjectFilter('all');
    setReviewMissedOnly(false);
    setShowAllReview(false);
    autoSubmittedRef.current = false;
    try {
      const effectiveMode = exam === 'UTME' ? mockMode : 'quick';
      const res = await apiFetch('/api/mocks/start', {
        method: 'POST',
        body: JSON.stringify({ exam, mode: effectiveMode, subjects: selectedSubjects }),
      });
      timeByQuestionRef.current = {};
      activeQuestionIdRef.current = res.questions?.[0]?.id || null;
      questionEnterAtRef.current = Date.now();
      setMockSession(res.mock);
      setQuestions(res.questions || []);
      setCurrentIdx(0);
      setAnswers({});
      setFlagged(new Set());
      setSecondsLeft(res.mock.durationSeconds || 900);
    } catch (err: any) {
      setError(err.message || 'Could not start CBT simulation.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitMock = useCallback(async (isAutoSubmit = false) => {
    if (!mockSession) return;
    flushActiveQuestionTime();
    setLoading(true);
    setError(null);
    setShowSubmitConfirm(false);
    if (isAutoSubmit) {
      setAutoSubmitNotice('Time expired — your CBT mock was automatically submitted.');
    }
    try {
      const res = await apiFetch(`/api/mocks/${mockSession.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          answers,
          flaggedIds: Array.from(flagged),
          timeByQuestionMs: timeByQuestionRef.current,
        }),
      });
      setSubmittedResult(res);
      setQuestions(res.questions || []);
      onMockSubmitted();
      loadPastMocks();
    } catch (err: any) {
      setError(err.message || 'Failed to submit CBT mock.');
    } finally {
      setLoading(false);
    }
  }, [mockSession, answers, flagged, onMockSubmitted, flushActiveQuestionTime, loadPastMocks]);

  // Automatic submission when countdown timer reaches 00:00
  useEffect(() => {
    if (
      mockSession &&
      !submittedResult &&
      questions.length > 0 &&
      secondsLeft === 0 &&
      !autoSubmittedRef.current
    ) {
      autoSubmittedRef.current = true;
      handleSubmitMock(true);
    }
  }, [mockSession, submittedResult, questions.length, secondsLeft, handleSubmitMock]);

  // Authentic JAMB CBT Keyboard Controls: A/B/C/D, N/Right, P/Left, F (Flag), C (Calc), S (Submit prompt)
  useEffect(() => {
    if (!mockSession || submittedResult || questions.length === 0) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toUpperCase();
      const activeQ = questions[currentIdx];

      if (showSubmitConfirm) {
        if (key === 'ESCAPE') {
          e.preventDefault();
          setShowSubmitConfirm(false);
        }
        return;
      }

      if (['A', 'B', 'C', 'D'].includes(key) && activeQ?.options?.[key]) {
        e.preventDefault();
        setAnswers((prev) => ({ ...prev, [activeQ.id]: key }));
      } else if (key === 'N' || e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
      } else if (key === 'P' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (key === 'F' && activeQ) {
        e.preventDefault();
        setFlagged((prev) => {
          const next = new Set(prev);
          if (next.has(activeQ.id)) next.delete(activeQ.id);
          else next.add(activeQ.id);
          return next;
        });
      } else if (key === 'C') {
        e.preventDefault();
        setShowCalc((v) => !v);
      } else if (key === 'R') {
        e.preventDefault();
        setShowScratchpad((v) => !v);
      } else if (key === 'S') {
        e.preventDefault();
        setShowSubmitConfirm(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mockSession, submittedResult, questions, currentIdx, showSubmitConfirm]);

  const runCalc = (val: string) => {
    if (val === 'C') {
      setCalcExpr('');
      setCalcOut('0');
      return;
    }
    if (val === 'DEL') {
      setCalcExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (val === 'SQRT') {
      try {
        const base = calcExpr.trim() ? evaluateBasicArithmetic(calcExpr) : Number(calcOut);
        if (!Number.isFinite(base) || base < 0) {
          setCalcOut('Error');
          return;
        }
        const root = Number(Math.sqrt(base).toFixed(4));
        setCalcOut(String(root));
        setCalcExpr(String(root));
      } catch {
        setCalcOut('Error');
      }
      return;
    }
    if (val === '=') {
      try {
        const computed = evaluateBasicArithmetic(calcExpr);
        const formatted = String(Number(computed.toFixed(4)));
        setCalcOut(formatted);
        setCalcExpr(formatted);
      } catch {
        setCalcOut('Error');
      }
      return;
    }
    setCalcExpr((prev) => prev + val);
  };

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0
      ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!mockSession) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 sy-enter">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">Exam-Hall CBT Simulation</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
              Timed CBT Mock &amp; Pacing Audit
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Practise under authentic JAMB &amp; WASSCE CBT conditions with per-subject tabs, keyboard
              controls (<code className="font-mono text-xs">A/B/C/D</code>,{' '}
              <code className="font-mono text-xs">N/P</code>,{' '}
              <code className="font-mono text-xs">F</code>,{' '}
              <code className="font-mono text-xs">S</code>), automatic timeout submission, basic JAMB
              calculator, and a Post-Mock Pacing Audit showing which topics drained your exam time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {(['UTME', 'WASSCE'] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExam(ex)}
                className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold ${
                  exam === ex
                    ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {ex === 'UTME' ? 'JAMB UTME (4-subject CBT)' : 'WASSCE Objective Timed Mock'}
              </button>
            ))}
          </div>

          {exam === 'UTME' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMockMode('quick')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  mockMode === 'quick'
                    ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/35'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                  Quick 16-Minute Sprint
                </span>
                <span className="mt-1 block text-xs text-slate-600 dark:text-slate-400">
                  16 unseen questions (4 per subject) for rapid daily calibration and pacing checks.
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMockMode('full_utme')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  mockMode === 'full_utme'
                    ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/35'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                  Official Full 180-Question UTME
                </span>
                <span className="mt-1 block text-xs text-slate-600 dark:text-slate-400">
                  120 minutes · 60 Use of English + 40 × 3 subjects · authentic 40s/question exam pace.
                </span>
              </button>
            </div>
          )}

          {/* Subject Combination Selector */}
          <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mock subjects ({selectedSubjects.length}/{exam === 'UTME' ? 4 : 5} selected)
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {exam === 'UTME'
                  ? 'Use of English is compulsory for UTME + pick 3 other subjects'
                  : 'Choose up to 5 WASSCE subjects'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_COVERED_CBT_SUBJECTS.map((subj) => {
                const active = selectedSubjects.includes(subj);
                const locked = exam === 'UTME' && subj === 'Use of English';
                return (
                  <button
                    key={subj}
                    type="button"
                    disabled={locked}
                    onClick={() => toggleMockSubject(subj)}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                    } ${locked ? 'cursor-default opacity-90' : ''}`}
                  >
                    {subj}
                    {locked ? ' (Required)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Completing a 4-subject UTME mock unlocks your trustworthy UTME score range, target gap,
            and topic-by-topic Pacing Audit.
          </p>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-900 dark:text-red-200">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={startMock}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-6 py-3 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
          >
            {loading
              ? 'Preparing CBT paper...'
              : exam === 'UTME' && mockMode === 'full_utme'
                ? 'Start Full 180-Question UTME Mock (120 min)'
                : `Start ${exam} timed mock`}
          </button>
        </div>

        {/* Past Completed CBT Mocks & Pacing History */}
        {pastMocks.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#0B6E4F]" />
                <h2 className="text-base font-bold text-slate-900">Recent Completed Mocks</h2>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {pastMocks.length} recorded {pastMocks.length === 1 ? 'session' : 'sessions'}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {pastMocks.map((m) => {
                const isExpanded = expandedHistoryId === m.id;
                const submittedDate = m.submittedAt
                  ? new Date(m.submittedAt).toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Submitted';
                const pct = m.questionCount > 0 ? Math.round((m.totalCorrect / m.questionCount) * 100) : 0;
                return (
                  <div key={m.id} className="py-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900">
                          <span>{m.exam} CBT Mock</span>
                          <span className="text-xs font-normal text-slate-500">· {submittedDate}</span>
                        </div>
                        <p className="text-xs text-slate-600">
                          {(m.subjects || []).join(' · ')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <div className="text-right">
                          <span className="block font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {m.totalCorrect}/{m.questionCount} ({pct}%)
                          </span>
                          {m.estimatedRangeLow && m.estimatedRangeHigh && (
                            <span className="block font-mono text-xs text-[#0B6E4F] tabular-nums">
                              UTME Est: {m.estimatedRangeLow}–{m.estimatedRangeHigh}/400
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedHistoryId(isExpanded ? null : m.id)}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <span>{isExpanded ? 'Hide pacing' : 'Pacing audit'}</span>
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 overflow-x-auto">
                        <div className="flex flex-wrap gap-3 text-xs">
                          {Object.entries(m.scoreBreakdown || {}).map(([subj, st]: [string, any]) => (
                            <span key={subj} className="font-mono text-slate-700 tabular-nums">
                              <strong>{subj}:</strong> {st.correct}/{st.total}
                            </span>
                          ))}
                        </div>
                        {Array.isArray(m.pacingAudit) && m.pacingAudit.length > 0 && (
                          <table className="w-full min-w-[480px] text-left text-xs">
                            <thead className="border-b border-slate-200 text-slate-500">
                              <tr>
                                <th className="pb-1.5 pr-3 font-semibold">Topic</th>
                                <th className="pb-1.5 pr-3 font-semibold">Avg Time/Q</th>
                                <th className="pb-1.5 pr-3 font-semibold">Accuracy</th>
                                <th className="pb-1.5 font-semibold">Pace Verdict</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70">
                              {m.pacingAudit.slice(0, 8).map((row: any) => (
                                <tr key={`${m.id}-${row.subject}-${row.topic}`}>
                                  <td className="py-1.5 pr-3">
                                    <span className="font-semibold text-slate-800">{row.topic}</span>
                                    <span className="ml-1.5 text-slate-500">({row.subject})</span>
                                  </td>
                                  <td className="py-1.5 pr-3 font-mono font-semibold tabular-nums text-slate-900">
                                    {row.avgSeconds}s
                                  </td>
                                  <td className="py-1.5 pr-3 font-mono tabular-nums text-slate-700">
                                    {row.accuracyPct}%
                                  </td>
                                  <td className="py-1.5 font-semibold">
                                    {row.pacingStatus === 'slow_drain' ? (
                                      <span className="text-red-700">Slow drain (&gt;50s)</span>
                                    ) : row.pacingStatus === 'fast' ? (
                                      <span className="text-[#0B6E4F]">Fast (≤35s)</span>
                                    ) : (
                                      <span className="text-slate-700">On pace</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // Post-submission results & released explanations
  if (submittedResult) {
    const breakdown = submittedResult.mock?.scoreBreakdown || {};
    const est = submittedResult.utmeEstimate;
    const totalCorrect = Object.values(breakdown).reduce(
      (acc: number, b: any) => acc + (b.correct || 0),
      0
    );
    const totalItems = Object.values(breakdown).reduce(
      (acc: number, b: any) => acc + (b.total || 0),
      0
    );

    const filteredReviewQuestions = questions.filter((q) => {
      if (reviewSubjectFilter !== 'all' && q.subject !== reviewSubjectFilter) return false;
      if (reviewMissedOnly && answers[q.id] === q.correctOption) return false;
      return true;
    });
    const visibleReviewQuestions = showAllReview
      ? filteredReviewQuestions
      : filteredReviewQuestions.slice(0, 30);

    return (
      <div className="space-y-6">
        {autoSubmitNotice && (
          <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">
            {autoSubmitNotice}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-semibold text-[#0B6E4F]">Mock Submitted · Explanations Released</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {totalCorrect} of {totalItems} correct
              </h1>
            </div>
            <button
              type="button"
              onClick={() => {
                setMockSession(null);
                setSubmittedResult(null);
                setAutoSubmitNotice(null);
              }}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Start another mock
            </button>
          </div>

          {est && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Estimated UTME score range</span>
                <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {est.label}
                </span>
              </div>
              {est.hasEnoughEvidence && (
                <p className="mt-1 text-xs font-semibold text-[#0B6E4F] tabular-nums">
                  Target: {est.target}/400 · Gap to target: {est.gapToTarget} marks
                </p>
              )}
              <p className="mt-1 text-xs text-slate-600">{est.methodologyNote}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(breakdown).map(([subj, stats]: [string, any]) => (
              <div key={subj} className="rounded-xl border border-slate-200 p-3.5">
                <span className="text-xs text-slate-500">{subj}</span>
                <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                  {stats.correct} / {stats.total}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Post-Mock Pacing Audit */}
        {Array.isArray(submittedResult.pacingAudit) && submittedResult.pacingAudit.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="h-5 w-5 text-[#0B6E4F]" />
                <h2 className="text-base font-bold text-slate-900">Post-Mock Pacing Audit</h2>
              </div>
              <span className="text-xs text-slate-500">
                JAMB UTME pace target: <strong>40s / question</strong> (ranked slowest topics first)
              </span>
            </div>

            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-2 pr-4 font-semibold">Subject &amp; Topic</th>
                  <th className="pb-2 pr-4 font-semibold">Items</th>
                  <th className="pb-2 pr-4 font-semibold">Avg Time / Q</th>
                  <th className="pb-2 pr-4 font-semibold">Accuracy</th>
                  <th className="pb-2 font-semibold">Pace Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submittedResult.pacingAudit.map((row: any) => (
                  <tr key={`${row.subject}-${row.topic}`}>
                    <td className="py-2.5 pr-4">
                      <span className="font-semibold text-slate-900">{row.topic}</span>
                      <span className="block text-slate-500">{row.subject}</span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700">
                      {row.questionsCount}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-bold tabular-nums text-slate-900">
                      {row.avgSeconds}s
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700">
                      {row.accuracyPct}%
                    </td>
                    <td className="py-2.5 font-semibold">
                      {row.pacingStatus === 'slow_drain' ? (
                        <span className="text-red-700">Slow time drain (&gt;50s)</span>
                      ) : row.pacingStatus === 'fast' ? (
                        <span className="text-[#0B6E4F]">Fast &amp; sharp (≤35s)</span>
                      ) : (
                        <span className="text-slate-700">On exam pace</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Full answer key &amp; explanations ({filteredReviewQuestions.length})
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setReviewMissedOnly((v) => !v);
                  setShowAllReview(false);
                }}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold ${
                  reviewMissedOnly
                    ? 'bg-red-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {reviewMissedOnly ? 'Showing missed only' : 'Missed only'}
              </button>
              {['all', ...Object.keys(breakdown)].map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    setReviewSubjectFilter(subj);
                    setShowAllReview(false);
                  }}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold ${
                    reviewSubjectFilter === subj
                      ? 'bg-[#0B6E4F] text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {subj === 'all' ? `All (${questions.length})` : subj}
                </button>
              ))}
            </div>
          </div>

          {visibleReviewQuestions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              No questions match this filter — great work!
            </div>
          ) : (
            visibleReviewQuestions.map((q: any, idx: number) => {
              const picked = answers[q.id];
              const ok = picked === q.correctOption;
              const chosenExp = picked ? q.optionExplanations?.[picked] : null;
              return (
                <article key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      Q{idx + 1} · {q.subject} · {q.topic}
                    </span>
                    <span className={ok ? 'font-semibold text-emerald-800' : 'font-semibold text-red-800'}>
                      {ok
                        ? `Correct (${picked})`
                        : picked
                          ? `You picked ${picked} · Correct is ${q.correctOption}`
                          : `Unanswered · Correct is ${q.correctOption}`}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{q.stem}</p>
                  {chosenExp && !ok && (
                    <p className="text-xs text-red-900 bg-red-50 rounded-lg p-3">
                      <strong>Your choice ({picked}):</strong> {chosenExp.represents} — {chosenExp.whereBroke}
                    </p>
                  )}
                  <p className="text-xs text-slate-700 whitespace-pre-line font-mono bg-slate-50 rounded-lg p-3">
                    {q.workedSolution}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong>Analogy:</strong> {q.analogy}
                  </p>
                </article>
              );
            })
          )}

          {!showAllReview && filteredReviewQuestions.length > visibleReviewQuestions.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllReview(true)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Show all {filteredReviewQuestions.length} questions ({filteredReviewQuestions.length - visibleReviewQuestions.length} more)
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // Active Timed CBT Paper
  const q = questions[currentIdx];
  const isFlagged = q ? flagged.has(q.id) : false;
  const answeredTotal = Object.keys(answers).length;
  const unansweredTotal = Math.max(0, questions.length - answeredTotal);

  return (
    <div className="space-y-4">
      {/* Authentic JAMB CBT Per-Subject Switching Tabs */}
      {subjectGroups.length > 1 && (
        <div
          role="tablist"
          aria-label="Mock subjects"
          className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5"
        >
          {subjectGroups.map((grp) => {
            const activeSubject = q?.subject === grp.subject;
            return (
              <button
                key={grp.subject}
                type="button"
                role="tab"
                aria-selected={activeSubject}
                onClick={() => setCurrentIdx(grp.firstIdx)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activeSubject
                    ? 'bg-[#0B6E4F] text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <span>{grp.subject}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    activeSubject ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {grp.answered}/{grp.total}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main CBT Question Stage */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5">
            <div className="flex items-center gap-2 font-mono text-sm font-bold text-slate-900 dark:text-slate-50 tabular-nums">
              <Clock className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ReadingAndFocusToolbar />
              <button
                type="button"
                onClick={() => setShowCalc((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <Calculator className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                {showCalc ? 'Hide calc' : 'Calc (C)'}
              </button>
              <button
                type="button"
                onClick={() => setShowScratchpad((v) => !v)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  showScratchpad
                    ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <PenLine className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                {showScratchpad ? 'Hide sheet' : 'Rough work (R)'}
              </button>
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                disabled={loading}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#09593F]"
              >
                <Send className="h-3.5 w-3.5" />
                {loading ? 'Submitting...' : 'Submit (S)'}
              </button>
            </div>
          </div>

          {showScratchpad && (
            <RoughWorkPad onClose={() => setShowScratchpad(false)} title="CBT Rough-Work Sheet" />
          )}

          {showCalc && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 max-w-xs">
              <div className="flex items-center justify-between pb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>JAMB Basic Calculator</span>
                <span>No trig / scientific</span>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-right font-mono">
                <div className="text-xs text-slate-500 dark:text-slate-400 min-h-[16px] truncate">{calcExpr || '0'}</div>
                <div className="text-lg font-bold text-slate-900 dark:text-slate-50 tabular-nums">{calcOut}</div>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                {[
                  { label: 'C', val: 'C' },
                  { label: '⌫', val: 'DEL' },
                  { label: '√', val: 'SQRT' },
                  { label: '÷', val: '/' },
                  { label: '7', val: '7' },
                  { label: '8', val: '8' },
                  { label: '9', val: '9' },
                  { label: '×', val: '*' },
                  { label: '4', val: '4' },
                  { label: '5', val: '5' },
                  { label: '6', val: '6' },
                  { label: '−', val: '-' },
                  { label: '1', val: '1' },
                  { label: '2', val: '2' },
                  { label: '3', val: '3' },
                  { label: '+', val: '+' },
                  { label: '0', val: '0' },
                  { label: '.', val: '.' },
                  { label: '=', val: '=' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => runCalc(btn.val)}
                    className={`min-h-[40px] rounded-lg border font-mono text-sm font-semibold transition-colors ${
                      btn.val === '='
                        ? 'col-span-2 border-[#0B6E4F] bg-[#0B6E4F] text-white hover:bg-[#09593F]'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {q && (
            <article
              key={q.id}
              className="sy-enter rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Question {currentIdx + 1} of {questions.length} ·{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{q.subject}</strong> · {q.topic}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFlagged((prev) => {
                      const next = new Set(prev);
                      if (next.has(q.id)) next.delete(q.id);
                      else next.add(q.id);
                      return next;
                    })
                  }
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold ${
                    isFlagged
                      ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {isFlagged ? 'Flagged (F)' : 'Flag for review (F)'}
                </button>
              </div>

              <h2 className={`font-semibold leading-snug text-slate-900 dark:text-slate-50 ${stemSizeClass}`}>
                <MathFormulaText text={q.stem} />
              </h2>

              <div className="space-y-2.5" role="radiogroup" aria-label="CBT options">
                {q.options &&
                  Object.entries(q.options).map(([key, label]) => {
                    const active = answers[q.id] === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: key }))}
                        className={`flex min-h-[50px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${optionSizeClass} ${
                          active
                            ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 font-semibold text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                            active ? 'bg-[#0B6E4F] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {key}
                        </span>
                        <span>
                          <MathFormulaText text={String(label)} />
                        </span>
                      </button>
                    );
                  })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
                >
                  Previous (P)
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-emerald-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
                >
                  Next question (N)
                </button>
              </div>

              {/* Compact JAMB CBT Keyboard Legend */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 dark:border-slate-800 pt-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                  <Keyboard className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                  JAMB Keys:
                </span>
                <span>
                  <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">
                    A–D
                  </kbd>{' '}
                  Select
                </span>
                <span>
                  <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">
                    N
                  </kbd>
                  /
                  <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">
                    P
                  </kbd>{' '}
                  Next/Prev
                </span>
                <span>
                  <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">
                    F
                  </kbd>{' '}
                  Flag
                </span>
                <span>
                  <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">
                    C
                  </kbd>{' '}
                  Calc
                </span>
                <span>
                  <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">
                    R
                  </kbd>{' '}
                  Rough work
                </span>
                <span>
                  <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">
                    S
                  </kbd>{' '}
                  Submit
                </span>
              </div>
            </article>
          )}
        </div>

        {/* CBT Question Grid Sidebar */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Question Grid</h3>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {answeredTotal}/{questions.length} answered
              </span>
            </div>

            {/* Interactive Question Filter Control */}
            <div
              role="group"
              aria-label="Filter question grid"
              className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'unanswered', label: `Open (${questions.length - answeredTotal})` },
                  { id: 'flagged', label: `Flag (${flagged.size})` },
                ] as const
              ).map((tab) => {
                const active = gridFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGridFilter(tab.id)}
                    className={`min-h-[32px] rounded-md px-2 text-[11px] font-semibold transition-colors tabular-nums whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Explanations are locked until you submit this mock.
            </p>
            {(() => {
              const visibleItems = questions
                .map((item: any, idx: number) => ({ item, idx }))
                .filter(({ item }) => {
                  if (questions.length > 40 && q && item.subject !== q.subject) return false;
                  const isAns = Boolean(answers[item.id]);
                  const isFl = flagged.has(item.id);
                  if (gridFilter === 'unanswered') return !isAns;
                  if (gridFilter === 'flagged') return isFl;
                  return true;
                });

              if (visibleItems.length === 0) {
                return (
                  <p className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    {gridFilter === 'flagged'
                      ? 'No flagged questions in this section.'
                      : 'All questions in this section are answered!'}
                  </p>
                );
              }

              return (
                <div className="grid max-h-[360px] grid-cols-5 gap-2 overflow-y-auto pr-1">
                  {visibleItems.map(({ item, idx }) => {
                    const isAns = Boolean(answers[item.id]);
                    const isFl = flagged.has(item.id);
                    const isCurr = idx === currentIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        aria-label={`Go to question ${idx + 1}${isFl ? ' (flagged)' : ''}${isAns ? ' (answered)' : ''}`}
                        className={`min-h-[42px] rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors ${
                          isCurr
                            ? 'border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-600 text-white'
                            : isFl
                              ? 'border-amber-400 dark:border-amber-600 bg-amber-100 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200'
                              : isAns
                                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-200'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              );
            })()}
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span>Dark: Current</span>
              <span>·</span>
              <span>Green: Answered</span>
              <span>·</span>
              <span>Amber: Flagged</span>
            </div>
          </div>
        </aside>
      </div>

      {/* In-app Submit Confirmation Modal (iframe-safe, never uses window.confirm) */}
      {showSubmitConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-mock-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 id="submit-mock-title" className="text-lg font-bold text-slate-900 dark:text-slate-50">
              Submit {exam} CBT Mock?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              You have answered <strong className="font-mono text-slate-900 dark:text-slate-100">{answeredTotal}</strong>{' '}
              of <strong className="font-mono text-slate-900 dark:text-slate-100">{questions.length}</strong> questions
              {unansweredTotal > 0 ? ` (${unansweredTotal} unanswered)` : ''}
              {flagged.size > 0 ? ` and flagged ${flagged.size} for review` : ''}. Submitting
              locks your answers and releases the full worked explanations.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                Return to exam
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setFocusMode(false);
                  handleSubmitMock(false);
                }}
                className="min-h-[44px] rounded-xl bg-[#0B6E4F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
              >
                {loading ? 'Submitting...' : 'Confirm & submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
