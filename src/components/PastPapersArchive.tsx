import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  FlaskConical,
  Gauge,
  Keyboard,
  PenLine,
  Printer,
  Send,
  ShieldCheck,
  Timer,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { ReadingAndFocusToolbar } from './UiPrimitives';
import { ConceptDiagram } from './ConceptDiagram';
import { MathFormulaText } from './MathFormulaText';
import { RoughWorkPad } from './RoughWorkPad';

/**
 * Safe, non-eval arithmetic evaluator for JAMB Basic Calculator (+, -, *, /, decimals, unary minus).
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

interface PastPapersArchiveProps {
  profile: any;
  onAttemptOrMockSaved?: () => void;
}

interface CataloguePaper {
  year: number;
  exam: 'UTME' | 'WASSCE';
  subject: string;
  paperType: 'licensed_past_paper' | 'exam_style_syllabus_paper';
  provenanceLabel: string;
  questionCount: number;
  durationSeconds: number;
  topicCount: number;
  attemptedCount: number;
  correctCount: number;
}

export const PastPapersArchive: React.FC<PastPapersArchiveProps> = ({
  profile,
  onAttemptOrMockSaved,
}) => {
  const { stemSizeClass, optionSizeClass, setFocusMode } = useUiPreferences();
  const defaultSubject =
    Array.isArray(profile?.subjects) && profile.subjects.length > 0
      ? profile.subjects[0]
      : 'Use of English';

  const [exam, setExam] = useState<'UTME' | 'WASSCE'>('UTME');
  const [subject, setSubject] = useState<string>(defaultSubject);
  const [coveredSubjects, setCoveredSubjects] = useState<string[]>([]);
  const [papers, setPapers] = useState<CataloguePaper[]>([]);
  const [licensedYearsCount, setLicensedYearsCount] = useState(0);
  const [subjectTheoryCount, setSubjectTheoryCount] = useState(0);
  const [subjectPracticalCount, setSubjectPracticalCount] = useState(0);
  const [decadeFilter, setDecadeFilter] = useState<'all' | '2020s' | '2010s' | '2000s'>('all');
  const [loadingCatalogue, setLoadingCatalogue] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Study Mode Paper state (Paper 1 Objective, Paper 2 Theory Rubric, or Paper 3 Practical)
  const [studyPaper, setStudyPaper] = useState<any>(null);
  const [studyIdx, setStudyIdx] = useState(0);
  const [studyAnswers, setStudyAnswers] = useState<Record<string, { option: string; isCorrect: boolean }>>({});
  const [theoryDrafts, setTheoryDrafts] = useState<Record<string, string>>({});
  const [theoryResults, setTheoryResults] = useState<Record<string, any>>({});
  const [savingStudyAnswer, setSavingStudyAnswer] = useState(false);

  // Timed CBT Paper state
  const [cbtSession, setCbtSession] = useState<any>(null);
  const [cbtMeta, setCbtMeta] = useState<any>(null);
  const [cbtQuestions, setCbtQuestions] = useState<any[]>([]);
  const [cbtIdx, setCbtIdx] = useState(0);
  const [cbtAnswers, setCbtAnswers] = useState<Record<string, string>>({});
  const [cbtFlagged, setCbtFlagged] = useState<Set<string>>(new Set());
  const [cbtSecondsLeft, setCbtSecondsLeft] = useState(0);
  const [cbtShowCalc, setCbtShowCalc] = useState(false);
  const [cbtShowScratchpad, setCbtShowScratchpad] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');
  const [calcOut, setCalcOut] = useState('0');
  const [cbtSubmitConfirm, setCbtSubmitConfirm] = useState(false);
  const [cbtResult, setCbtResult] = useState<any>(null);
  const [cbtAutoNotice, setCbtAutoNotice] = useState<string | null>(null);
  const [cbtMissedOnly, setCbtMissedOnly] = useState(false);
  const [launchingYear, setLaunchingYear] = useState<number | null>(null);
  const [submittingCbt, setSubmittingCbt] = useState(false);

  const timeByQRef = useRef<Record<string, number>>({});
  const enterAtRef = useRef<number>(Date.now());
  const activeQIdRef = useRef<string | null>(null);
  const autoSubmittedRef = useRef<boolean>(false);

  const loadCatalogue = useCallback(async () => {
    setLoadingCatalogue(true);
    setError(null);
    try {
      const res = await apiFetch<{
        subject: string;
        coveredSubjects: string[];
        licensedYearsCount: number;
        subjectTheoryCount?: number;
        subjectPracticalCount?: number;
        papers: CataloguePaper[];
      }>(`/api/papers/catalogue?subject=${encodeURIComponent(subject)}&exam=${exam}`);
      setCoveredSubjects(res.coveredSubjects || []);
      setPapers(res.papers || []);
      setLicensedYearsCount(res.licensedYearsCount || 0);
      setSubjectTheoryCount(res.subjectTheoryCount || 0);
      setSubjectPracticalCount(res.subjectPracticalCount || 0);
      if (res.subject && res.subject !== subject) {
        setSubject(res.subject);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not load 2000–2026 papers.');
    } finally {
      setLoadingCatalogue(false);
    }
  }, [subject, exam]);

  useEffect(() => {
    loadCatalogue();
  }, [loadCatalogue]);

  const flushCbtTime = useCallback(() => {
    const qId = activeQIdRef.current;
    if (!qId) return;
    const elapsed = Math.max(0, Date.now() - enterAtRef.current);
    timeByQRef.current[qId] = (timeByQRef.current[qId] || 0) + elapsed;
    enterAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (!cbtSession || cbtResult || cbtQuestions.length === 0) return;
    flushCbtTime();
    activeQIdRef.current = cbtQuestions[cbtIdx]?.id || null;
    enterAtRef.current = Date.now();
  }, [cbtIdx, cbtSession, cbtResult, cbtQuestions, flushCbtTime]);

  useEffect(() => {
    if (!cbtSession || cbtResult || cbtSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setCbtSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cbtSession, cbtResult, cbtSecondsLeft]);

  const handleSubmitCbtPaper = useCallback(
    async (isAuto = false) => {
      if (!cbtSession) return;
      flushCbtTime();
      setSubmittingCbt(true);
      setCbtSubmitConfirm(false);
      if (isAuto) {
        setCbtAutoNotice('Time expired — your paper was automatically submitted.');
      }
      try {
        const res = await apiFetch(`/api/mocks/${cbtSession.id}/submit`, {
          method: 'POST',
          body: JSON.stringify({
            answers: cbtAnswers,
            flaggedIds: Array.from(cbtFlagged),
            timeByQuestionMs: timeByQRef.current,
          }),
        });
        setCbtResult(res);
        setCbtQuestions(res.questions || []);
        onAttemptOrMockSaved?.();
        loadCatalogue();
      } catch (err: any) {
        setError(err?.message || 'Failed to submit timed paper.');
      } finally {
        setSubmittingCbt(false);
      }
    },
    [cbtSession, cbtAnswers, cbtFlagged, flushCbtTime, onAttemptOrMockSaved, loadCatalogue]
  );

  useEffect(() => {
    if (
      cbtSession &&
      !cbtResult &&
      cbtQuestions.length > 0 &&
      cbtSecondsLeft === 0 &&
      !autoSubmittedRef.current
    ) {
      autoSubmittedRef.current = true;
      handleSubmitCbtPaper(true);
    }
  }, [cbtSession, cbtResult, cbtQuestions.length, cbtSecondsLeft, handleSubmitCbtPaper]);

  // Authentic JAMB CBT Keyboard Controls for Timed Annual Paper (A-D, N/P, F, C, S, Escape)
  useEffect(() => {
    if (!cbtSession || cbtResult || cbtQuestions.length === 0) return;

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
      const activeQ = cbtQuestions[cbtIdx];

      if (cbtSubmitConfirm) {
        if (key === 'ESCAPE') {
          e.preventDefault();
          setCbtSubmitConfirm(false);
        }
        return;
      }

      if (['A', 'B', 'C', 'D'].includes(key) && activeQ?.options?.[key]) {
        e.preventDefault();
        setCbtAnswers((prev) => ({ ...prev, [activeQ.id]: key }));
      } else if (key === 'N' || e.key === 'ArrowRight') {
        e.preventDefault();
        setCbtIdx((i) => Math.min(cbtQuestions.length - 1, i + 1));
      } else if (key === 'P' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setCbtIdx((i) => Math.max(0, i - 1));
      } else if (key === 'F' && activeQ) {
        e.preventDefault();
        setCbtFlagged((prev) => {
          const next = new Set(prev);
          if (next.has(activeQ.id)) next.delete(activeQ.id);
          else next.add(activeQ.id);
          return next;
        });
      } else if (key === 'C') {
        e.preventDefault();
        setCbtShowCalc((v) => !v);
      } else if (key === 'S') {
        e.preventDefault();
        setCbtSubmitConfirm(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cbtSession, cbtResult, cbtQuestions, cbtIdx, cbtSubmitConfirm]);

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

  const openStudyPaper = async (
    year: number,
    paperPart: 'paper1_objective' | 'paper2_theory' | 'paper3_practical' = 'paper1_objective'
  ) => {
    setLaunchingYear(year);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/papers/${year}?subject=${encodeURIComponent(subject)}&exam=${exam}&paperPart=${paperPart}`
      );
      setStudyPaper(res);
      setStudyIdx(0);
      setStudyAnswers({});
      setTheoryDrafts({});
      setTheoryResults({});
      setCbtSession(null);
      setCbtResult(null);
    } catch (err: any) {
      setError(err?.message || 'Could not load study paper.');
    } finally {
      setLaunchingYear(null);
    }
  };

  const startTimedPaperCbt = async (year: number) => {
    setLaunchingYear(year);
    setError(null);
    autoSubmittedRef.current = false;
    setCbtAutoNotice(null);
    setCbtMissedOnly(false);
    setCbtShowCalc(false);
    try {
      const res = await apiFetch(`/api/papers/${year}/start-cbt`, {
        method: 'POST',
        body: JSON.stringify({ subject, exam }),
      });
      timeByQRef.current = {};
      activeQIdRef.current = res.questions?.[0]?.id || null;
      enterAtRef.current = Date.now();
      setStudyPaper(null);
      setCbtSession(res.mock);
      setCbtMeta(res.paperMeta);
      setCbtQuestions(res.questions || []);
      setCbtIdx(0);
      setCbtAnswers({});
      setCbtFlagged(new Set());
      setCbtResult(null);
      setCbtSecondsLeft(res.mock?.durationSeconds || 1800);
    } catch (err: any) {
      setError(err?.message || 'Could not start timed paper CBT.');
    } finally {
      setLaunchingYear(null);
    }
  };

  const handleStudyPickOption = async (q: any, optionKey: string) => {
    if (studyAnswers[q.id] || savingStudyAnswer) return;
    const isCorrect = optionKey === q.correctOption;
    setStudyAnswers((prev) => ({ ...prev, [q.id]: { option: optionKey, isCorrect } }));
    setSavingStudyAnswer(true);
    try {
      await apiFetch('/api/attempts', {
        method: 'POST',
        body: JSON.stringify({
          questionId: q.id,
          selectedOption: optionKey,
          hintsUsed: 0,
          helpType: 'worked_steps',
          sessionType: 'guided',
          timeSpentMs: 18000,
        }),
      });
      onAttemptOrMockSaved?.();
    } catch {
      // Answer stays visible
    } finally {
      setSavingStudyAnswer(false);
    }
  };

  const handleGradeTheoryPaperItem = async (q: any) => {
    const work = (theoryDrafts[q.id] || '').trim();
    if (!work || savingStudyAnswer) return;
    setSavingStudyAnswer(true);
    try {
      const res = await apiFetch('/api/attempts', {
        method: 'POST',
        body: JSON.stringify({
          questionId: q.id,
          writtenWork: work,
          hintsUsed: 0,
          helpType: 'worked_steps',
          sessionType: 'guided',
          timeSpentMs: 45000,
        }),
      });
      setTheoryResults((prev) => ({ ...prev, [q.id]: res.theoryGrading }));
      onAttemptOrMockSaved?.();
    } catch (err: any) {
      setError(err?.message || 'Could not grade theory response.');
    } finally {
      setSavingStudyAnswer(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ==================== VIEW 1: INTERACTIVE STUDY PAPER MODE (PAPER 1 / 2 / 3) ====================
  if (studyPaper) {
    const qs: any[] = studyPaper.questions || [];
    const q = qs[studyIdx];
    const isTheoryPaper = studyPaper.paperPart === 'paper2_theory' || (q && !q.options);
    const picked = q ? studyAnswers[q.id] : null;
    const theoryGrade = q ? theoryResults[q.id] : null;
    const answeredCount = isTheoryPaper
      ? Object.keys(theoryResults).length
      : Object.keys(studyAnswers).length;
    const correctCount = Object.values(studyAnswers).filter((a) => a.isCorrect).length;

    return (
      <div className="space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFocusMode(false);
                setStudyPaper(null);
                loadCatalogue();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All years (2000–2026)
            </button>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                {studyPaper.subject} · {studyPaper.exam} {studyPaper.year}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{studyPaper.provenanceLabel}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
              <span>
                Done: <strong>{answeredCount}/{qs.length}</strong>
              </span>
              {!isTheoryPaper && (
                <span className="text-[#0B6E4F] dark:text-emerald-400">
                  Score: <strong>{correctCount}/{answeredCount || 0}</strong>
                </span>
              )}
            </div>
            <ReadingAndFocusToolbar />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F]"
            >
              <Printer className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* Print-Only Complete Exam Sheet + Marking Guide */}
        <div className="hidden print:block space-y-6">
          <div className="border-b-2 border-slate-900 pb-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F]">
              SmartYou Exam Paper &amp; Verified Marking Guide
            </p>
            <h1 className="text-2xl font-bold text-slate-950">
              {studyPaper.subject} — {studyPaper.exam} {studyPaper.year} ({qs.length} Questions)
            </h1>
            <p className="text-xs text-slate-600">{studyPaper.provenanceLabel}</p>
          </div>
          <div className="space-y-4">
            {qs.map((item, idx) => (
              <div key={`print-${item.id}`} className="break-inside-avoid border-b border-slate-200 pb-3 space-y-1.5 text-xs">
                <p className="font-bold text-slate-950">
                  {idx + 1}. {item.stem}
                </p>
                {item.options && (
                  <div className="grid grid-cols-2 gap-1 pl-3 text-slate-800">
                    {Object.entries(item.options).map(([k, v]) => (
                      <div key={k}>
                        <strong>{k}.</strong> {String(v)}
                      </div>
                    ))}
                  </div>
                )}
                <p className="pl-3 text-slate-700">
                  <strong>Key:</strong> {item.correctOption} · <strong>Solution:</strong> {item.workedSolution}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            {q && (
              <article
                key={q.id}
                className="sy-enter rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Question <strong className="font-mono text-slate-900 dark:text-slate-100">{studyIdx + 1}</strong> of{' '}
                    <strong className="font-mono text-slate-900 dark:text-slate-100">{qs.length}</strong> · {q.subject} · {q.topic}
                  </span>
                  <span className="font-mono text-[11px]">{q.syllabusRef}</span>
                </div>

                <h3 className={`font-semibold leading-snug text-slate-900 dark:text-slate-50 ${stemSizeClass}`}>
                  <MathFormulaText text={q.stem} />
                </h3>

                {q.options ? (
                  <div className="space-y-2.5" role="radiogroup" aria-label="Answer options">
                    {Object.entries(q.options).map(([key, label]) => {
                      const isPicked = picked?.option === key;
                      const isCorrectKey = q.correctOption === key;
                      let btnStyle =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/80';
                      if (picked) {
                        if (isCorrectKey) {
                          btnStyle =
                            'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 font-semibold text-emerald-950 dark:text-emerald-100';
                        } else if (isPicked && !isCorrectKey) {
                          btnStyle =
                            'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/45 font-semibold text-red-950 dark:text-red-100';
                        } else {
                          btnStyle =
                            'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400';
                        }
                      }
                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={Boolean(picked)}
                          onClick={() => handleStudyPickOption(q, key)}
                          className={`flex min-h-[50px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${optionSizeClass} ${btnStyle}`}
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                            {key}
                          </span>
                          <span className="flex-1">
                            <MathFormulaText text={String(label)} />
                          </span>
                          {picked && isCorrectKey && <CheckCircle2 className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />}
                          {picked && isPicked && !isCorrectKey && <XCircle className="h-4 w-4 text-red-700 dark:text-red-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Write your full WASSCE Paper 2 working / structured answer ({q.subject}):
                      <textarea
                        rows={5}
                        value={theoryDrafts[q.id] || ''}
                        onChange={(e) =>
                          setTheoryDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Show every formula, substitution, unit, or key point clearly to earn M1/A1/B2 marks..."
                        className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={savingStudyAnswer || !(theoryDrafts[q.id] || '').trim()}
                      onClick={() => handleGradeTheoryPaperItem(q)}
                      className="min-h-[44px] rounded-xl bg-[#0B6E4F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
                    >
                      {savingStudyAnswer ? 'Grading against WAEC rubric...' : 'Grade against WAEC M1/A1 rubric'}
                    </button>
                  </div>
                )}

                {theoryGrade && (
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-emerald-950">
                          WAEC Rubric Score: {theoryGrade.marksEarned} / {theoryGrade.marksTotal} marks
                        </span>
                        {theoryGrade.methodRecognized && (
                          <span className="font-semibold text-[#0B6E4F]">{theoryGrade.methodRecognized}</span>
                        )}
                      </div>
                      <ul className="space-y-1">
                        {(theoryGrade.criteriaResults || []).map((cr: any, idx: number) => (
                          <li key={idx} className={cr.awarded ? 'text-emerald-900' : 'text-amber-900'}>
                            <strong className="font-mono">{cr.code}</strong> ({cr.marks}m): {cr.description} —{' '}
                            <strong>{cr.awarded ? 'Awarded' : 'Missing'}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                      <p className="font-bold text-slate-900">Official Marking Guide</p>
                      <p className="whitespace-pre-line font-mono text-slate-800">{q.workedSolution}</p>
                      {Array.isArray(q.alternativeMethods) && q.alternativeMethods.length > 0 && (
                        <p className="text-slate-700">
                          <strong>Alternative method:</strong> {q.alternativeMethods.join(' · ')}
                        </p>
                      )}
                    </div>
                    <ConceptDiagram skillId={q.skillId} diagramNote={q.diagramNote} />
                  </div>
                )}

                {picked && (
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <div
                      className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                        picked.isCorrect
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                          : 'border-red-200 bg-red-50 text-red-950'
                      }`}
                    >
                      <p className="font-bold">
                        {picked.isCorrect
                          ? `Correct (${q.correctOption})!`
                          : `You chose ${picked.option} · Verified answer is ${q.correctOption}.`}
                      </p>
                      {!picked.isCorrect && q.optionExplanations?.[picked.option] && (
                        <p className="mt-1">
                          <strong>Why {picked.option} missed:</strong>{' '}
                          {q.optionExplanations[picked.option].represents} —{' '}
                          {q.optionExplanations[picked.option].whereBroke}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                      <p className="font-bold text-slate-900">Worked Solution</p>
                      <p className="whitespace-pre-line font-mono text-slate-800 leading-relaxed">
                        {q.workedSolution}
                      </p>
                      <p className="text-slate-700">
                        <strong>Exam cue:</strong> {q.cue}
                      </p>
                      <p className="text-slate-600">
                        <strong>Everyday analogy:</strong> {q.analogy}
                      </p>
                    </div>

                    <ConceptDiagram skillId={q.skillId} diagramNote={q.diagramNote} />
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={studyIdx === 0}
                    onClick={() => setStudyIdx((i) => Math.max(0, i - 1))}
                    className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={studyIdx >= qs.length - 1}
                    onClick={() => setStudyIdx((i) => Math.min(qs.length - 1, i + 1))}
                    className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-emerald-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
                  >
                    Next question
                  </button>
                </div>
              </article>
            )}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {studyPaper.year} Paper Navigator ({qs.length} Qs)
              </h3>
              <div className="grid max-h-[380px] grid-cols-5 gap-2 overflow-y-auto pr-1">
                {qs.map((item, idx) => {
                  const ans = studyAnswers[item.id];
                  const thDone = Boolean(theoryResults[item.id]);
                  const isCurr = idx === studyIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStudyIdx(idx)}
                      className={`min-h-[40px] rounded-lg border font-mono text-xs font-bold tabular-nums ${
                        isCurr
                          ? 'border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-600 text-white'
                          : ans?.isCorrect || thDone
                            ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-200'
                            : ans
                              ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/45 text-red-900 dark:text-red-200'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // ==================== VIEW 2: TIMED CBT PAPER RESULTS ====================
  if (cbtSession && cbtResult) {
    const breakdown = cbtResult.mock?.scoreBreakdown || {};
    const totalCorrect = Object.values(breakdown).reduce((a: number, b: any) => a + (b.correct || 0), 0);
    const totalItems = Object.values(breakdown).reduce((a: number, b: any) => a + (b.total || 0), 0);
    const pct = totalItems > 0 ? Math.round((totalCorrect / totalItems) * 100) : 0;
    const reviewItems = cbtMissedOnly
      ? cbtQuestions.filter((q) => cbtAnswers[q.id] !== q.correctOption)
      : cbtQuestions;

    return (
      <div className="space-y-6">
        {cbtAutoNotice && (
          <div role="status" className="no-print rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">
            {cbtAutoNotice}
          </div>
        )}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-semibold text-[#0B6E4F]">{cbtMeta?.provenanceLabel}</p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {cbtMeta?.subject} {cbtMeta?.year}: {totalCorrect}/{totalItems} ({pct}%)
              </h2>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#0B6E4F]"
              >
                <Printer className="h-4 w-4 text-[#0B6E4F]" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setCbtSession(null);
                  setCbtResult(null);
                  setCbtMeta(null);
                }}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Back to 2000–2026 Archive
              </button>
            </div>
          </div>

          {Array.isArray(cbtResult.pacingAudit) && cbtResult.pacingAudit.length > 0 && (
            <div className="overflow-x-auto space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Gauge className="h-4 w-4 text-[#0B6E4F]" />
                <span>Paper Pacing Audit (Target: 40s / question)</span>
              </div>
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="pb-2 pr-4 font-semibold">Topic</th>
                    <th className="pb-2 pr-4 font-semibold">Items</th>
                    <th className="pb-2 pr-4 font-semibold">Avg Time/Q</th>
                    <th className="pb-2 pr-4 font-semibold">Accuracy</th>
                    <th className="pb-2 font-semibold">Pace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cbtResult.pacingAudit.map((row: any) => (
                    <tr key={`${row.subject}-${row.topic}`}>
                      <td className="py-2 pr-4 font-semibold text-slate-900">{row.topic}</td>
                      <td className="py-2 pr-4 font-mono tabular-nums">{row.questionsCount}</td>
                      <td className="py-2 pr-4 font-mono font-bold tabular-nums">{row.avgSeconds}s</td>
                      <td className="py-2 pr-4 font-mono tabular-nums">{row.accuracyPct}%</td>
                      <td className="py-2 font-semibold">
                        {row.pacingStatus === 'slow_drain' ? (
                          <span className="text-red-700">Slow (&gt;50s)</span>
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
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="no-print flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Paper Answer Key &amp; Worked Solutions ({reviewItems.length})
            </h3>
            <button
              type="button"
              onClick={() => setCbtMissedOnly((v) => !v)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                cbtMissedOnly
                  ? 'bg-red-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cbtMissedOnly ? 'Showing missed only' : 'Missed only'}
            </button>
          </div>

          {reviewItems.map((q: any, idx: number) => {
            const picked = cbtAnswers[q.id];
            const ok = picked === q.correctOption;
            return (
              <article key={q.id} className="break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Q{idx + 1} · {q.topic}
                  </span>
                  <span className={ok ? 'font-semibold text-emerald-800' : 'font-semibold text-red-800'}>
                    {ok
                      ? `Correct (${picked})`
                      : picked
                        ? `Picked ${picked} · Correct is ${q.correctOption}`
                        : `Unanswered · Correct is ${q.correctOption}`}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{q.stem}</p>
                <p className="rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 whitespace-pre-line">
                  {q.workedSolution}
                </p>
              </article>
            );
          })}
        </section>
      </div>
    );
  }

  // ==================== VIEW 3: ACTIVE TIMED CBT PAPER (WITH CALCULATOR & KEYBOARD KEYS) ====================
  if (cbtSession && !cbtResult) {
    const q = cbtQuestions[cbtIdx];
    const isFlagged = q ? cbtFlagged.has(q.id) : false;
    const answeredTotal = Object.keys(cbtAnswers).length;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5">
          <div>
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">{cbtMeta?.provenanceLabel}</p>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {cbtMeta?.subject} · {cbtMeta?.exam} {cbtMeta?.year} Timed CBT
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-50 tabular-nums">
              <Clock className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
              {formatTimer(cbtSecondsLeft)}
            </span>
            <ReadingAndFocusToolbar />
            <button
              type="button"
              onClick={() => setCbtShowCalc((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <Calculator className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
              {cbtShowCalc ? 'Hide calc' : 'Calc (C)'}
            </button>
            <button
              type="button"
              onClick={() => setCbtShowScratchpad((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                cbtShowScratchpad
                  ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <PenLine className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
              {cbtShowScratchpad ? 'Hide sheet' : 'Rough work'}
            </button>
            <button
              type="button"
              onClick={() => setCbtSubmitConfirm(true)}
              disabled={submittingCbt}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#09593F]"
            >
              <Send className="h-3.5 w-3.5" />
              {submittingCbt ? 'Submitting...' : 'Submit (S)'}
            </button>
          </div>
        </div>

        {cbtShowScratchpad && (
          <RoughWorkPad onClose={() => setCbtShowScratchpad(false)} title="Paper Rough-Work Sheet" />
        )}

        {cbtShowCalc && (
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
                  className={`min-h-[40px] rounded-lg border font-mono text-sm font-semibold ${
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {q && (
              <article
                key={q.id}
                className="sy-enter rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Question {cbtIdx + 1} of {cbtQuestions.length} · {q.topic}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCbtFlagged((prev) => {
                        const next = new Set(prev);
                        if (next.has(q.id)) next.delete(q.id);
                        else next.add(q.id);
                        return next;
                      })
                    }
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-3 py-1 text-xs font-semibold ${
                      isFlagged
                        ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {isFlagged ? 'Flagged (F)' : 'Flag (F)'}
                  </button>
                </div>

                <h3 className={`font-semibold leading-snug text-slate-900 dark:text-slate-50 ${stemSizeClass}`}>
                  <MathFormulaText text={q.stem} />
                </h3>

                <div className="space-y-2.5" role="radiogroup" aria-label="CBT paper options">
                  {q.options &&
                    Object.entries(q.options).map(([key, label]) => {
                      const active = cbtAnswers[q.id] === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setCbtAnswers((prev) => ({ ...prev, [q.id]: key }))}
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
                    disabled={cbtIdx === 0}
                    onClick={() => setCbtIdx((i) => Math.max(0, i - 1))}
                    className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
                  >
                    Previous (P)
                  </button>
                  <button
                    type="button"
                    disabled={cbtIdx >= cbtQuestions.length - 1}
                    onClick={() => setCbtIdx((i) => Math.min(cbtQuestions.length - 1, i + 1))}
                    className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-emerald-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
                  >
                    Next question (N)
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 dark:border-slate-800 pt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                    <Keyboard className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                    JAMB Keys:
                  </span>
                  <span>
                    <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">A–D</kbd> Select
                  </span>
                  <span>
                    <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">N</kbd>/<kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">P</kbd> Next/Prev
                  </span>
                  <span>
                    <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">F</kbd> Flag
                  </span>
                  <span>
                    <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">C</kbd> Calc
                  </span>
                  <span>
                    <kbd className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-700 dark:text-slate-200">S</kbd> Submit
                  </span>
                </div>
              </article>
            )}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Question Grid</h3>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  {answeredTotal}/{cbtQuestions.length} answered
                </span>
              </div>
              <div className="grid max-h-[360px] grid-cols-5 gap-2 overflow-y-auto pr-1">
                {cbtQuestions.map((item, idx) => {
                  const isAns = Boolean(cbtAnswers[item.id]);
                  const isFl = cbtFlagged.has(item.id);
                  const isCurr = idx === cbtIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCbtIdx(idx)}
                      className={`min-h-[40px] rounded-lg border font-mono text-xs font-bold tabular-nums ${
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
            </div>
          </aside>
        </div>

        {cbtSubmitConfirm && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                Submit {cbtMeta?.subject} {cbtMeta?.year} Paper?
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                You answered <strong className="font-mono">{answeredTotal}</strong> of{' '}
                <strong className="font-mono">{cbtQuestions.length}</strong> questions. Submitting
                locks your answers and releases the full worked solutions and pacing audit.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCbtSubmitConfirm(false)}
                  className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  Continue exam
                </button>
                <button
                  type="button"
                  disabled={submittingCbt}
                  onClick={() => {
                    setFocusMode(false);
                    handleSubmitCbtPaper(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#0B6E4F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#09593F]"
                >
                  {submittingCbt ? 'Submitting...' : 'Confirm & submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== VIEW 4: 2000–2026 ANNUAL PAPERS ARCHIVE ====================
  const visiblePapers = papers.filter((p) => {
    if (decadeFilter === '2020s') return p.year >= 2020;
    if (decadeFilter === '2010s') return p.year >= 2010 && p.year <= 2019;
    if (decadeFilter === '2000s') return p.year <= 2009;
    return true;
  });

  return (
    <div className="space-y-6 sy-enter">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              <Calendar className="h-4 w-4" />
              <span>Annual Exam Papers Archive · 2000–2026 (27 Years per Subject)</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-50">
              {subject} — {exam === 'UTME' ? 'JAMB UTME' : 'WAEC WASSCE'} Papers (2000–2026)
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              Practise Paper 1 Objective (2000–2026) in instant <strong>Study Mode</strong> or{' '}
              <strong>Timed CBT Mode</strong> (with calculator, keyboard controls &amp; PDF export),
              plus WASSCE <strong>Paper 2 Theory</strong> and <strong>Paper 3 Practical</strong>.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {(['UTME', 'WASSCE'] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExam(ex)}
                className={`min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold ${
                  exam === ex
                    ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {ex === 'UTME' ? 'JAMB UTME' : 'WAEC WASSCE'}
              </button>
            ))}
          </div>
        </div>

        {/* WASSCE Paper 2 (Theory Rubric) & Paper 3 (Practical) Quick Launch Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => openStudyPaper(2026, 'paper2_theory')}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-left hover:border-[#0B6E4F] dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors"
          >
            <div className="flex items-start gap-2.5">
              <FileText className="mt-0.5 h-4 w-4 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
              <div>
                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  WASSCE Paper 2 — Written Theory (M1/A1 Rubric)
                </span>
                <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                  {subjectTheoryCount > 0
                    ? `${subjectTheoryCount} rubric-graded ${subject} theory paper item(s) + PDF marking guide`
                    : 'Open multi-subject WASSCE Theory rubric sampler'}
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 shrink-0">Open →</span>
          </button>

          <button
            type="button"
            onClick={() => openStudyPaper(2026, 'paper3_practical')}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-left hover:border-[#0B6E4F] dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors"
          >
            <div className="flex items-start gap-2.5">
              <FlaskConical className="mt-0.5 h-4 w-4 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
              <div>
                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  WAEC Paper 3 — Alternative to Practical
                </span>
                <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                  {subjectPracticalCount > 0
                    ? `${subjectPracticalCount} ${subject} lab, titration, graph & food-test item(s)`
                    : 'Open WAEC Practical & lab-bench question sampler'}
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 shrink-0">Open →</span>
          </button>
        </div>

        {/* Subject Selector */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Choose subject ({coveredSubjects.length || 17} subjects covered · 1,000+ verified items each)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(coveredSubjects.length > 0 ? coveredSubjects : [subject]).map((subj) => {
              const active = subj === subject;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubject(subj)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transparent Provenance Notice */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <ShieldCheck className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
            <span>
              Honest Provenance · {licensedYearsCount} Official Licensed{' '}
              {licensedYearsCount === 1 ? 'Year' : 'Years'} · {27 - licensedYearsCount} Exam-Style Syllabus Editions
            </span>
          </div>
          <p className="leading-relaxed">
            Official WAEC and JAMB verbatim exam papers are copyrighted and have no free public API.
            Every year below assembles a complete, syllabus-balanced <strong>Exam-Style Paper</strong>{' '}
            from SmartYou&apos;s verified bank—and automatically upgrades to{' '}
            <strong>Official Licensed Past Papers</strong> whenever a teacher or school uploads a
            licensed JSON/CSV archive or syncs ALOC/SdashAPI in Teacher Studio. Official WAEC Chief
            Examiner&apos;s Reports: <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">waecnigeria.org</span>{' '}
            / <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">waecelt.com</span>.
          </p>
        </div>

        {/* Decade Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All 27 Years (2000–2026)' },
                { id: '2020s', label: '2020–2026' },
                { id: '2010s', label: '2010–2019' },
                { id: '2000s', label: '2000–2009' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDecadeFilter(f.id)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  decadeFilter === f.id
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Showing {visiblePapers.length} annual papers
          </span>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-900 dark:text-red-200">
          {error}
        </div>
      )}

      {loadingCatalogue ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePapers.map((p) => {
            const mins = Math.round(p.durationSeconds / 60);
            const accPct =
              p.attemptedCount > 0 ? Math.round((p.correctCount / p.attemptedCount) * 100) : null;
            const progressPct =
              p.questionCount > 0 ? Math.round((p.attemptedCount / p.questionCount) * 100) : 0;
            const isBusy = launchingYear === p.year;

            return (
              <article
                key={`${p.exam}-${p.subject}-${p.year}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-mono text-xl font-extrabold text-slate-950 dark:text-slate-50 tabular-nums">
                      {p.year}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold ${
                        p.paperType === 'licensed_past_paper'
                          ? 'text-[#0B6E4F] dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {p.paperType === 'licensed_past_paper'
                        ? 'Official Licensed'
                        : 'Exam-Style Series'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    {p.questionCount} Qs · {mins} min · {p.topicCount} syllabus topics
                  </p>
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {p.attemptedCount}/{p.questionCount} practised
                      </span>
                      {accPct !== null && (
                        <span className="font-mono font-semibold text-[#0B6E4F] dark:text-emerald-400">{accPct}% accuracy</span>
                      )}
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0B6E4F] dark:bg-emerald-500"
                        style={{ width: `${Math.min(100, progressPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openStudyPaper(p.year, 'paper1_objective')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F] disabled:opacity-60"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {isBusy ? 'Loading...' : 'Study paper'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => startTimedPaperCbt(p.year)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#0B6E4F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
                  >
                    <Timer className="h-3.5 w-3.5" />
                    Timed CBT
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
