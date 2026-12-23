import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Flag,
  FlaskConical,
  Gauge,
  Keyboard,
  Layers,
  Lightbulb,
  PauseCircle,
  PenLine,
  PlayCircle,
  Printer,
  Send,
  ShieldCheck,
  SkipForward,
  Timer,
  Upload,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { ReadingAndFocusToolbar } from './UiPrimitives';
import { ConceptDiagram } from './ConceptDiagram';
import { FivePartExplanation } from './FivePartExplanation';
import { MathFormulaText } from './MathFormulaText';
import { ReadAloudButton } from './ReadAloudButton';
import { RoughWorkPad } from './RoughWorkPad';
import { SessionSummaryModal } from './SessionSummaryModal';
import { LinkedPassageReader, type LinkedPassageSet } from './LinkedPassageReader';
import {
  buildSessionSummary,
  formatCompletenessBadge,
  type SessionSummaryInputItem,
} from '../engine/masterReview';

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
  paperPart?: string;
  paperType: 'licensed_past_paper' | 'exam_style_syllabus_paper';
  completenessStatus?: 'complete_paper' | 'partial_paper' | 'year_collection' | 'original_practice';
  keyAuthority?: string;
  provenanceLabel: string;
  missingNotes?: string[];
  unresolvedCount?: number;
  questionCount: number;
  durationSeconds: number;
  topicCount: number;
  attemptedCount: number;
  correctCount: number;
}

const PAUSED_PAPER_STORAGE_KEY = 'smartyou_paused_paper_v1';

export const PastPapersArchive: React.FC<PastPapersArchiveProps> = ({
  profile,
  onAttemptOrMockSaved,
}) => {
  const { stemSizeClass, optionSizeClass, setFocusMode, pushToast } = useUiPreferences();
  const defaultSubject =
    Array.isArray(profile?.subjects) && profile.subjects.length > 0
      ? profile.subjects[0]
      : 'Use of English';

  const [exam, setExam] = useState<'UTME' | 'WASSCE'>('UTME');
  const [browseMode, setBrowseMode] = useState<'subject' | 'year'>('subject');
  const [subject, setSubject] = useState<string>(defaultSubject);
  const [selectedYearFirst, setSelectedYearFirst] = useState<number>(2010);
  const [fromYear, setFromYear] = useState<number>(2006);
  const [toYear, setToYear] = useState<number>(2025);
  const [waecSession, setWaecSession] = useState<'all' | 'May/June' | 'Nov/Dec'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('');
  const [completeOnly, setCompleteOnly] = useState<boolean>(false);
  const [rangeCount, setRangeCount] = useState<number>(10);
  const [coveredSubjects, setCoveredSubjects] = useState<string[]>([]);
  const [availableTopics, setAvailableTopics] = useState<string[]>([]);
  const [coverageSummary, setCoverageSummary] = useState<any>(null);
  const [papers, setPapers] = useState<CataloguePaper[]>([]);
  const [licensedYearsCount, setLicensedYearsCount] = useState(0);
  const [subjectTheoryCount, setSubjectTheoryCount] = useState(0);
  const [subjectPracticalCount, setSubjectPracticalCount] = useState(0);
  const [loadingCatalogue, setLoadingCatalogue] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Study Mode Paper state (Paper 1 Objective, Paper 2 Theory Rubric, Paper 3 Practical, or Mixed Range)
  const [studyPaper, setStudyPaper] = useState<any>(null);
  const [uploadedPassageSet, setUploadedPassageSet] = useState<LinkedPassageSet | null>(null);
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadYearLabel, setUploadYearLabel] = useState('WAEC 2018 Personal Booklet');
  const [uploadRawText, setUploadRawText] = useState('');
  const [uploadImageBase64, setUploadImageBase64] = useState<string | null>(null);
  const [uploadImageMime, setUploadImageMime] = useState<string | null>(null);
  const [uploadImageName, setUploadImageName] = useState<string | null>(null);
  const [parsingUpload, setParsingUpload] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [studyIdx, setStudyIdx] = useState(0);
  const [studyAnswers, setStudyAnswers] = useState<
    Record<
      string,
      {
        option: string | null;
        outcome: 'correct' | 'incorrect' | 'skipped';
        isCorrect: boolean;
        isRetry?: boolean;
        unresolved?: boolean;
      }
    >
  >({});
  const [studyRetryLog, setStudyRetryLog] = useState<SessionSummaryInputItem[]>([]);
  const [studyFlagged, setStudyFlagged] = useState<Set<string>>(new Set());
  const [savedQuestionIds, setSavedQuestionIds] = useState<Set<string>>(new Set());
  const [studyHints, setStudyHints] = useState<Record<string, string>>({});
  const [loadingStudyHint, setLoadingStudyHint] = useState(false);
  const [showStudySummary, setShowStudySummary] = useState(false);
  const [pausedDraft, setPausedDraft] = useState<any>(null);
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
  const [launchingYear, setLaunchingYear] = useState<number | string | null>(null);
  const [submittingCbt, setSubmittingCbt] = useState(false);

  const timeByQRef = useRef<Record<string, number>>({});
  const enterAtRef = useRef<number>(Date.now());
  const activeQIdRef = useRef<string | null>(null);
  const autoSubmittedRef = useRef<boolean>(false);

  // Restore any paused study paper session + bookmarked question IDs on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PAUSED_PAPER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.studyPaper?.questions?.length > 0) {
          setPausedDraft(parsed);
        }
      }
    } catch {
      // Ignore invalid local draft
    }
    apiFetch<{ saved: Array<{ questionId: string }> }>('/api/saved-questions')
      .then((res) => {
        setSavedQuestionIds(new Set((res.saved || []).map((s) => s.questionId)));
      })
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const loadCatalogue = useCallback(async () => {
    setLoadingCatalogue(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('exam', exam);
      params.set('mode', browseMode);
      params.set('subject', subject);
      params.set('fromYear', String(fromYear));
      params.set('toYear', String(toYear));
      params.set('year', String(selectedYearFirst));
      if (topicFilter) params.set('topic', topicFilter);
      if (completeOnly) params.set('completeOnly', 'true');

      const res = await apiFetch<{
        subject: string;
        coveredSubjects: string[];
        availableTopics?: string[];
        coverageSummary?: any;
        licensedYearsCount: number;
        subjectTheoryCount?: number;
        subjectPracticalCount?: number;
        papers: CataloguePaper[];
      }>(`/api/papers/catalogue?${params.toString()}`);
      setCoveredSubjects(res.coveredSubjects || []);
      setAvailableTopics(res.availableTopics || []);
      setCoverageSummary(res.coverageSummary || null);
      setPapers(res.papers || []);
      setLicensedYearsCount(res.licensedYearsCount || 0);
      setSubjectTheoryCount(res.subjectTheoryCount || 0);
      setSubjectPracticalCount(res.subjectPracticalCount || 0);
      if (browseMode === 'subject' && res.subject && res.subject !== subject) {
        setSubject(res.subject);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not load paper archive.');
    } finally {
      setLoadingCatalogue(false);
    }
  }, [subject, exam, browseMode, fromYear, toYear, selectedYearFirst, topicFilter, completeOnly]);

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
    paperPart: 'paper1_objective' | 'paper2_theory' | 'paper3_practical' = 'paper1_objective',
    subjectOverride?: string
  ) => {
    const targetSubject = subjectOverride || subject;
    setLaunchingYear(`${targetSubject}-${year}`);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/papers/${year}?subject=${encodeURIComponent(targetSubject)}&exam=${exam}&paperPart=${paperPart}`
      );
      setStudyPaper(res);
      setStudyIdx(0);
      setStudyAnswers({});
      setStudyRetryLog([]);
      setStudyFlagged(new Set());
      setStudyHints({});
      setShowStudySummary(false);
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

  const launchRangePractice = async () => {
    setLaunchingYear('range');
    setError(null);
    try {
      const params = new URLSearchParams({
        exam,
        subject,
        fromYear: String(fromYear),
        toYear: String(toYear),
        count: String(rangeCount),
        completeOnly: completeOnly ? 'true' : 'false',
        includeOriginal: completeOnly ? 'false' : 'true',
      });
      if (topicFilter) params.set('topic', topicFilter);
      const res = await apiFetch(`/api/papers/range?${params.toString()}`);
      if (!res.questions || res.questions.length === 0) {
        setError(
          completeOnly
            ? `No verified complete licensed papers exist for ${exam} ${subject} (${fromYear}–${toYear}) yet. Uncheck "Complete papers only" to practise clearly labelled Original Practice or upload a licensed paper in Content Integrity.`
            : 'No matching questions found for this range.'
        );
        return;
      }
      setStudyPaper({
        ...res,
        year: `${fromYear}–${toYear}`,
        paperPart: 'paper1_objective',
      });
      setStudyIdx(0);
      setStudyAnswers({});
      setStudyRetryLog([]);
      setStudyFlagged(new Set());
      setStudyHints({});
      setShowStudySummary(false);
      setTheoryDrafts({});
      setTheoryResults({});
      setCbtSession(null);
      setCbtResult(null);
    } catch (err: any) {
      setError(err?.message || 'Could not launch range practice.');
    } finally {
      setLaunchingYear(null);
    }
  };

  const startTimedPaperCbt = async (year: number, subjectOverride?: string) => {
    const targetSubject = subjectOverride || subject;
    setLaunchingYear(`${targetSubject}-${year}`);
    setError(null);
    autoSubmittedRef.current = false;
    setCbtAutoNotice(null);
    setCbtMissedOnly(false);
    setCbtShowCalc(false);
    try {
      const res = await apiFetch(`/api/papers/${year}/start-cbt`, {
        method: 'POST',
        body: JSON.stringify({ subject: targetSubject, exam }),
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

  const handleStudyPickOption = async (
    q: any,
    optionKey: string | null,
    isSkip = false,
    forceRetry = false
  ) => {
    if ((!forceRetry && studyAnswers[q.id]) || savingStudyAnswer) return;
    const isCorrect = !isSkip && optionKey === q.correctOption;
    const outcome: 'correct' | 'incorrect' | 'skipped' = isSkip
      ? 'skipped'
      : isCorrect
        ? 'correct'
        : 'incorrect';
    const unresolved = q.conflictStatus === 'unresolved';

    if (forceRetry) {
      setStudyRetryLog((prev) => [
        ...prev,
        {
          questionId: q.id,
          subject: q.subject,
          topic: q.topic,
          outcome,
          unresolved,
          isRetry: true,
        },
      ]);
      setStudyAnswers((prev) => ({
        ...prev,
        [q.id]: { option: optionKey, outcome, isCorrect, isRetry: true, unresolved },
      }));
    } else {
      setStudyAnswers((prev) => ({
        ...prev,
        [q.id]: { option: optionKey, outcome, isCorrect, isRetry: false, unresolved },
      }));
    }

    if (String(q.id || '').startsWith('upload_')) {
      return;
    }

    setSavingStudyAnswer(true);
    try {
      await apiFetch('/api/attempts', {
        method: 'POST',
        body: JSON.stringify({
          questionId: q.id,
          selectedOption: optionKey,
          attemptMode: isSkip ? 'skip' : forceRetry ? 'retry_after_explanation' : 'independent',
          isRetry: forceRetry,
          hintsUsed: studyHints[q.id] ? 1 : 0,
          helpType: 'worked_steps',
          sessionType: forceRetry ? 'mistake_retest' : 'guided',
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

  const handleUploadImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Please upload a JPEG, PNG, or WebP photo of your past-paper page.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Photo is too large. Please keep it under 4 MB.');
      return;
    }
    setUploadError(null);
    setUploadImageName(file.name);
    setUploadImageMime(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setUploadImageBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleParseUploadedPaper = async () => {
    if (!uploadRawText.trim() && !uploadImageBase64) {
      setUploadError('Paste past-paper questions or upload a clear photo first.');
      return;
    }
    setParsingUpload(true);
    setUploadError(null);
    try {
      const res = await apiFetch<{
        passageTitle: string | null;
        passageText: string | null;
        questions: any[];
        provenanceNotice: string;
      }>('/api/papers/parse-upload', {
        method: 'POST',
        body: JSON.stringify({
          exam,
          subject,
          yearLabel: uploadYearLabel.trim() || 'My Uploaded Paper',
          rawText: uploadRawText.trim(),
          imageBase64: uploadImageBase64 || undefined,
          imageMimeType: uploadImageMime || undefined,
        }),
      });
      if (res.passageText) {
        setUploadedPassageSet({
          id: `upload-set-${Date.now()}`,
          exam,
          subject,
          title: res.passageTitle || uploadYearLabel || 'Uploaded Passage Set',
          kind: 'User-Uploaded Set',
          provenanceLabel: res.provenanceNotice,
          passageHeading: res.passageTitle || 'Uploaded passage / data table',
          passageBody: res.passageText,
          questions: res.questions,
        });
        setShowUploadPanel(false);
        return;
      }
      setStudyPaper({
        year: uploadYearLabel.trim() || 'User Upload',
        exam,
        subject,
        paperPart: 'paper1_objective',
        paperType: 'exam_style_syllabus_paper',
        completenessStatus: 'partial_paper',
        provenanceLabel: res.provenanceNotice,
        questions: res.questions,
      });
      setStudyIdx(0);
      setStudyAnswers({});
      setStudyRetryLog([]);
      setStudyFlagged(new Set());
      setStudyHints({});
      setShowStudySummary(false);
      setShowUploadPanel(false);
    } catch (err: any) {
      setUploadError(err?.message || 'Could not parse questions from your upload.');
    } finally {
      setParsingUpload(false);
    }
  };

  const handleStudyHint = async (q: any) => {
    if (studyHints[q.id] || loadingStudyHint) return;
    setLoadingStudyHint(true);
    try {
      const res = await apiFetch<{ hint: string }>('/api/ai/hint', {
        method: 'POST',
        body: JSON.stringify({ questionId: q.id }),
      });
      setStudyHints((prev) => ({ ...prev, [q.id]: res.hint }));
    } catch {
      setStudyHints((prev) => ({
        ...prev,
        [q.id]: `Hint: Check the key rule for ${q.topic} — ${q.cue}`,
      }));
    } finally {
      setLoadingStudyHint(false);
    }
  };

  const handleToggleSaveQuestion = async (questionId: string) => {
    const alreadySaved = savedQuestionIds.has(questionId);
    try {
      if (alreadySaved) {
        await apiFetch(`/api/saved-questions/${encodeURIComponent(questionId)}`, {
          method: 'DELETE',
        });
        setSavedQuestionIds((prev) => {
          const next = new Set(prev);
          next.delete(questionId);
          return next;
        });
        pushToast('Removed from saved questions.', 'info');
      } else {
        await apiFetch('/api/saved-questions', {
          method: 'POST',
          body: JSON.stringify({ questionId }),
        });
        setSavedQuestionIds((prev) => new Set(prev).add(questionId));
        pushToast('Saved to your revision queue!', 'success');
      }
    } catch (err: any) {
      pushToast(err?.message || 'Could not update saved questions.', 'error');
    }
  };

  const handlePauseStudyPaper = () => {
    if (!studyPaper) return;
    const payload = {
      studyPaper,
      studyIdx,
      studyAnswers,
      studyFlagged: Array.from(studyFlagged),
      pausedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(PAUSED_PAPER_STORAGE_KEY, JSON.stringify(payload));
      setPausedDraft(payload);
      pushToast('Session paused — resume anytime from the Paper Library.', 'success');
    } catch {
      // Ignore storage quota errors
    }
    setFocusMode(false);
    setStudyPaper(null);
  };

  const handleResumePausedPaper = () => {
    if (!pausedDraft?.studyPaper) return;
    setStudyPaper(pausedDraft.studyPaper);
    setStudyIdx(pausedDraft.studyIdx || 0);
    setStudyAnswers(pausedDraft.studyAnswers || {});
    setStudyFlagged(new Set(pausedDraft.studyFlagged || []));
    setStudyRetryLog([]);
    setShowStudySummary(false);
    try {
      localStorage.removeItem(PAUSED_PAPER_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setPausedDraft(null);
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
      setTheoryResults((prev) => ({ ...prev, [q.id]: res.theoryGrading || res.theoryReport }));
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

    const summaryItems: SessionSummaryInputItem[] = [
      ...Object.entries(studyAnswers).map(([qId, ans]) => {
        const matchedQ = qs.find((item) => item.id === qId);
        const selExp =
          ans.option && matchedQ?.optionExplanations?.[ans.option]
            ? matchedQ.optionExplanations[ans.option]
            : null;
        return {
          questionId: qId,
          subject: matchedQ?.subject || studyPaper.subject,
          topic: matchedQ?.topic || 'General',
          outcome: ans.outcome,
          unresolved: ans.unresolved,
          misconceptionLabel: selExp?.misconceptionLabel || null,
          isRetry: false,
        };
      }),
      ...studyRetryLog,
    ];

    const studySessionSummary = buildSessionSummary({
      sessionTitle: `${studyPaper.subject} · ${studyPaper.exam} ${studyPaper.year}`,
      exam: studyPaper.exam || exam,
      items: summaryItems,
    });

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
              Paper Library
            </button>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                {studyPaper.subject} · {studyPaper.exam} {studyPaper.year}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{studyPaper.provenanceLabel}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 mr-1">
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
              onClick={handlePauseStudyPaper}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-amber-500 hover:text-amber-700"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              Pause
            </button>
            <button
              type="button"
              onClick={() => setShowStudySummary(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#09593F]"
            >
              Finish &amp; Summary
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F]"
            >
              <Printer className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
              PDF
            </button>
          </div>
        </div>

        {/* Coverage / Missing Component Honesty Notice before/during paper */}
        {Array.isArray(studyPaper.missingNotes) && studyPaper.missingNotes.length > 0 && (
          <div className="no-print rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/25 px-4 py-3 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
            <div className="space-y-0.5">
              <p className="font-bold">Source &amp; Coverage Notice</p>
              {studyPaper.missingNotes.map((note: string, i: number) => (
                <p key={i} className="leading-relaxed">{note}</p>
              ))}
            </div>
          </div>
        )}

        {showStudySummary && (
          <SessionSummaryModal
            title={`${studyPaper.subject} · ${studyPaper.exam} ${studyPaper.year}`}
            summary={studySessionSummary}
            onContinueStudying={() => setShowStudySummary(false)}
            onClose={() => {
              setShowStudySummary(false);
              setFocusMode(false);
              setStudyPaper(null);
              loadCatalogue();
            }}
          />
        )}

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
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ReadAloudButton text={q.stem} label="Read paper question aloud" />
                    <button
                      type="button"
                      onClick={() =>
                        setStudyFlagged((prev) => {
                          const next = new Set(prev);
                          if (next.has(q.id)) next.delete(q.id);
                          else next.add(q.id);
                          return next;
                        })
                      }
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                        studyFlagged.has(q.id)
                          ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      {studyFlagged.has(q.id) ? 'Flagged' : 'Flag'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSaveQuestion(q.id)}
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                        savedQuestionIds.has(q.id)
                          ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {savedQuestionIds.has(q.id) ? (
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" />
                      )}
                      {savedQuestionIds.has(q.id) ? 'Saved' : 'Save'}
                    </button>
                  </div>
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
                          <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">{theoryGrade.methodRecognized}</span>
                        )}
                      </div>
                      <ul className="space-y-1">
                        {(theoryGrade.criteriaResults || []).map((cr: any, idx: number) => (
                          <li key={idx} className={cr.awarded ? 'text-emerald-900 dark:text-emerald-300' : 'text-amber-900 dark:text-amber-300'}>
                            <strong className="font-mono">{cr.code}</strong> ({cr.marks}m): {cr.description} —{' '}
                            <strong>{cr.awarded ? 'Awarded' : 'Missing'}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2 text-xs">
                      <p className="font-bold text-slate-900 dark:text-slate-100">Official Marking Guide</p>
                      <p className="whitespace-pre-line font-mono text-slate-800 dark:text-slate-200">{q.workedSolution}</p>
                      {Array.isArray(q.alternativeMethods) && q.alternativeMethods.length > 0 && (
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">Alternative method:</strong> {q.alternativeMethods.join(' · ')}
                        </p>
                      )}
                    </div>
                    <ConceptDiagram skillId={q.skillId} diagramNote={q.diagramNote} />
                  </div>
                )}

                {!picked && q.options && (
                  <div className="space-y-3 pt-1">
                    {studyHints[q.id] && (
                      <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/35 p-3.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
                        <p className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                          <Lightbulb className="h-4 w-4" />
                          Exam-hall hint (answer hidden)
                        </p>
                        <p className="mt-1 leading-relaxed">
                          <MathFormulaText text={studyHints[q.id]} />
                        </p>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={loadingStudyHint || Boolean(studyHints[q.id])}
                        onClick={() => handleStudyHint(q)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/35 px-3.5 text-xs font-semibold text-amber-900 dark:text-amber-200 disabled:opacity-50"
                      >
                        <Lightbulb className="h-3.5 w-3.5" />
                        {loadingStudyHint ? 'Getting hint…' : studyHints[q.id] ? 'Hint shown' : 'Hint'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStudyPickOption(q, null, true, false)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        Skip &amp; view 9-part lesson
                      </button>
                    </div>
                  </div>
                )}

                {picked && (
                  <FivePartExplanation
                    question={q}
                    selectedOption={picked.option}
                    outcome={picked.outcome}
                    selectedExplanation={
                      picked.option && q.optionExplanations?.[picked.option]
                        ? q.optionExplanations[picked.option]
                        : null
                    }
                    isRetry={Boolean(picked.isRetry)}
                    hasTwin={studyIdx < qs.length - 1}
                    isSaved={savedQuestionIds.has(q.id)}
                    onToggleSaveQuestion={() => handleToggleSaveQuestion(q.id)}
                    onRetrySameQuestion={() => {
                      setStudyAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[q.id];
                        return copy;
                      });
                      pushToast('Retry unlocked — your original first-attempt score stays unchanged.', 'info');
                    }}
                    onTryFreshQuestion={() => {
                      if (studyIdx < qs.length - 1) {
                        setStudyIdx((i) => i + 1);
                      } else {
                        setShowStudySummary(true);
                      }
                    }}
                  />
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
          <div role="status" className="no-print rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 text-sm font-semibold text-amber-950 dark:text-amber-200">
            {cbtAutoNotice}
          </div>
        )}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">{cbtMeta?.provenanceLabel}</p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {cbtMeta?.subject} {cbtMeta?.year}: {totalCorrect}/{totalItems} ({pct}%)
              </h2>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F]"
              >
                <Printer className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setCbtSession(null);
                  setCbtResult(null);
                  setCbtMeta(null);
                }}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                Back to Paper Archive
              </button>
            </div>
          </div>

          {Array.isArray(cbtResult.pacingAudit) && cbtResult.pacingAudit.length > 0 && (
            <div className="overflow-x-auto space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                <Gauge className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                <span>Paper Pacing Audit (Target: 40s / question)</span>
              </div>
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="pb-2 pr-4 font-semibold">Topic</th>
                    <th className="pb-2 pr-4 font-semibold">Items</th>
                    <th className="pb-2 pr-4 font-semibold">Avg Time/Q</th>
                    <th className="pb-2 pr-4 font-semibold">Accuracy</th>
                    <th className="pb-2 font-semibold">Pace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cbtResult.pacingAudit.map((row: any) => (
                    <tr key={`${row.subject}-${row.topic}`}>
                      <td className="py-2 pr-4 font-semibold text-slate-900 dark:text-slate-100">{row.topic}</td>
                      <td className="py-2 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">{row.questionsCount}</td>
                      <td className="py-2 pr-4 font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">{row.avgSeconds}s</td>
                      <td className="py-2 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">{row.accuracyPct}%</td>
                      <td className="py-2 font-semibold">
                        {row.pacingStatus === 'slow_drain' ? (
                          <span className="text-red-700 dark:text-rose-400">Slow (&gt;50s)</span>
                        ) : row.pacingStatus === 'fast' ? (
                          <span className="text-[#0B6E4F] dark:text-emerald-400">Fast (≤35s)</span>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-300">On pace</span>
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
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Paper Answer Key &amp; Worked Solutions ({reviewItems.length})
            </h3>
            <button
              type="button"
              onClick={() => setCbtMissedOnly((v) => !v)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                cbtMissedOnly
                  ? 'bg-red-700 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cbtMissedOnly ? 'Showing missed only' : 'Missed only'}
            </button>
          </div>

          {reviewItems.map((q: any, idx: number) => {
            const picked = cbtAnswers[q.id];
            const ok = picked === q.correctOption;
            return (
              <article key={q.id} className="break-inside-avoid rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Q{idx + 1} · {q.topic}
                  </span>
                  <span className={ok ? 'font-semibold text-emerald-800 dark:text-emerald-400' : 'font-semibold text-red-800 dark:text-rose-400'}>
                    {ok
                      ? `Correct (${picked})`
                      : picked
                        ? `Picked ${picked} · Correct is ${q.correctOption}`
                        : `Unanswered · Correct is ${q.correctOption}`}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{q.stem}</p>
                <p className="rounded-lg bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line">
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

  if (uploadedPassageSet) {
    return (
      <LinkedPassageReader
        customSet={uploadedPassageSet}
        onExitCustomSet={() => setUploadedPassageSet(null)}
      />
    );
  }

  // ==================== VIEW 4: PAPER LIBRARY (YEAR-FIRST, SUBJECT-FIRST & RANGES) ====================
  const yearsSpan = Math.max(1, toYear - fromYear + 1);
  const allYearOptions = Array.from({ length: 27 }, (_, idx) => 2026 - idx);

  return (
    <div className="space-y-6 sy-enter">
      {/* Resume Paused Session Banner */}
      {pausedDraft?.studyPaper && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
            <PlayCircle className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
            <div>
              <p className="font-bold">
                Paused Paper Session: {pausedDraft.studyPaper.subject} · {pausedDraft.studyPaper.exam}{' '}
                {pausedDraft.studyPaper.year}
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                Saved at Question {(pausedDraft.studyIdx || 0) + 1} of{' '}
                {pausedDraft.studyPaper.questions.length} (
                {Object.keys(pausedDraft.studyAnswers || {}).length} answered). Pick up right where
                you left off.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResumePausedPaper}
              className="min-h-[40px] rounded-xl bg-amber-900 px-4 text-xs font-semibold text-white hover:bg-amber-800"
            >
              Resume session
            </button>
            <button
              type="button"
              onClick={() => {
                setPausedDraft(null);
                try {
                  localStorage.removeItem(PAUSED_PAPER_STORAGE_KEY);
                } catch {
                  // ignore
                }
              }}
              className="min-h-[40px] rounded-xl border border-amber-300 dark:border-amber-700 px-3 text-xs font-semibold text-amber-900 dark:text-amber-200"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              <Calendar className="h-4 w-4" />
              <span>Practice &amp; Paper Library · Transparent Provenance Separation</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-50">
              {browseMode === 'year'
                ? `${exam === 'UTME' ? 'JAMB UTME' : 'WAEC WASSCE'} Edition ${selectedYearFirst} — All Subjects`
                : `${subject} — ${exam === 'UTME' ? 'JAMB UTME' : 'WAEC WASSCE'} Practice & Archive (${yearsSpan} edition${yearsSpan === 1 ? '' : 's'})`}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              Licensed official past papers, syllabus-aligned original practice editions, timed CBT
              mocks, and uploaded papers are strictly separated and labelled before every session.
            </p>
          </div>

          <div className="flex flex-wrap shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowUploadPanel((v) => !v)}
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
              Upload My Own Paper
            </button>
            {(['UTME', 'WASSCE'] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExam(ex)}
                className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold ${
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

        {/* Collapsible Upload My Own Paper Flow */}
        {showUploadPanel && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                  Private User-Uploaded Paper Parser
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Have a printed past-question booklet or missing year? Paste up to 8 questions (with options A–D) or snap a clear page photo. SmartYou preserves your wording, solves each question independently, and launches a 9-part review session (or split-pane reader if a passage is detected).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadPanel(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Paper / Source Label</span>
                <input
                  type="text"
                  value={uploadYearLabel}
                  onChange={(e) => setUploadYearLabel(e.target.value)}
                  placeholder="e.g. WAEC May/June 2018 Physics"
                  className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                />
              </label>
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Optional Page Photo (JPEG, PNG, WebP)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadImageChange}
                  className="mt-1 block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700"
                />
                {uploadImageName && (
                  <span className="mt-1 block text-[11px] text-emerald-700 dark:text-emerald-400">
                    Attached: {uploadImageName}
                  </span>
                )}
              </label>
            </div>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Paste Questions (or leave blank if uploading a photo)
              </span>
              <textarea
                rows={5}
                value={uploadRawText}
                onChange={(e) => setUploadRawText(e.target.value)}
                placeholder="1. A body of mass 4 kg accelerates at 3 m/s². Calculate the net force acting on it.&#10;A. 7 N  B. 12 N  C. 1.33 N  D. 0.75 N"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs text-slate-900 dark:text-white leading-relaxed"
              />
            </label>

            {uploadError && (
              <p className="text-xs font-semibold text-red-700 dark:text-red-400">{uploadError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Tagged honestly as User-Uploaded · Never mixed into official licensed paper counts.
              </span>
              <button
                type="button"
                disabled={parsingUpload}
                onClick={handleParseUploadedPaper}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B6E4F] hover:bg-[#09593F] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {parsingUpload ? 'Extracting & Verifying Questions...' : 'Parse & Launch Study Session'}
              </button>
            </div>
          </div>
        )}

        {/* Navigation Order Switch: Subject-first vs Year-first + WAEC Session */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-1">
            <button
              type="button"
              onClick={() => setBrowseMode('subject')}
              className={`min-h-[34px] rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                browseMode === 'subject'
                  ? 'bg-white dark:bg-slate-900 text-[#0B6E4F] dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Subject-first (e.g. Physics → 2010–2025)
            </button>
            <button
              type="button"
              onClick={() => setBrowseMode('year')}
              className={`min-h-[34px] rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                browseMode === 'year'
                  ? 'bg-white dark:bg-slate-900 text-[#0B6E4F] dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Year-first (e.g. 2010 → all subjects)
            </button>
          </div>

          {exam === 'WASSCE' && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-400">WAEC Session:</span>
              {(['all', 'May/June', 'Nov/Dec'] as const).map((sess) => (
                <button
                  key={sess}
                  type="button"
                  onClick={() => setWaecSession(sess)}
                  className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-semibold ${
                    waecSession === sess
                      ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sess === 'all' ? 'All' : sess === 'May/June' ? 'May/June (School)' : 'Nov/Dec (Private)'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* WASSCE Paper 2 (Theory Rubric) & Paper 3 (Practical) Quick Launch Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => openStudyPaper(browseMode === 'year' ? selectedYearFirst : toYear, 'paper2_theory')}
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
                    ? `${subjectTheoryCount} rubric-graded ${subject} theory item(s) · Original practice`
                    : 'Open multi-subject WASSCE Theory rubric sampler'}
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 shrink-0">Open →</span>
          </button>

          <button
            type="button"
            onClick={() => openStudyPaper(browseMode === 'year' ? selectedYearFirst : toYear, 'paper3_practical')}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-left hover:border-[#0B6E4F] dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors"
          >
            <div className="flex items-start gap-2.5">
              <FlaskConical className="mt-0.5 h-4 w-4 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
              <div>
                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  WAEC Paper 3 — Practical / Alternative to Practical
                </span>
                <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                  {subjectPracticalCount > 0
                    ? `${subjectPracticalCount} ${subject} lab, titration, graph & food-test item(s)`
                    : 'Open WAEC Practical & Alternative-to-Practical sampler'}
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 shrink-0">Open →</span>
          </button>
        </div>

        {/* Mode-specific Primary Selector */}
        {browseMode === 'subject' ? (
          <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Choose subject ({coveredSubjects.length || 17} subjects covered)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(coveredSubjects.length > 0 ? coveredSubjects : [subject]).map((subj) => {
                  const active = subj === subject;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => {
                        setSubject(subj);
                        setTopicFilter('');
                      }}
                      className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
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

            {/* Inclusive Year Range + Topic + Complete-Paper Filter + Mixed Range Launch */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 mr-1 flex items-center gap-1">
                    <Filter className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                    Year range:
                  </span>
                  {[
                    { label: '2006–2025 (20 yrs)', from: 2006, to: 2025 },
                    { label: '2010–2025 (16 yrs)', from: 2010, to: 2025 },
                    { label: 'All 27 sets', from: 2000, to: 2026 },
                  ].map((preset) => {
                    const active = fromYear === preset.from && toYear === preset.to;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setFromYear(preset.from);
                          setToYear(preset.to);
                        }}
                        className={`min-h-[32px] rounded-lg px-2.5 text-xs font-semibold ${
                          active
                            ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                            : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                    From
                    <select
                      aria-label="Start year"
                      value={fromYear}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFromYear(val);
                        if (val > toYear) setToYear(val);
                      }}
                      className="min-h-[32px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 font-mono text-xs text-slate-900 dark:text-white"
                    >
                      {allYearOptions.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                    To
                    <select
                      aria-label="End year"
                      value={toYear}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setToYear(val);
                        if (val < fromYear) setFromYear(val);
                      }}
                      className="min-h-[32px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 font-mono text-xs text-slate-900 dark:text-white"
                    >
                      {allYearOptions.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-semibold">Topic:</span>
                    <select
                      value={topicFilter}
                      onChange={(e) => setTopicFilter(e.target.value)}
                      className="min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="">All {subject} topics</option>
                      {availableTopics.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={completeOnly}
                      onChange={(e) => setCompleteOnly(e.target.checked)}
                      className="h-4 w-4 accent-[#0B6E4F]"
                    />
                    Exclude partial &amp; original sets (Complete verified papers only)
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Mixed practice count"
                    value={rangeCount}
                    onChange={(e) => setRangeCount(Number(e.target.value))}
                    className="min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    <option value={10}>10 mixed Qs</option>
                    <option value={15}>15 mixed Qs</option>
                    <option value={20}>20 mixed Qs</option>
                  </select>
                  <button
                    type="button"
                    disabled={launchingYear === 'range'}
                    onClick={launchRangePractice}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-4 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    {launchingYear === 'range'
                      ? 'Building set...'
                      : `Practise ${fromYear}–${toYear} mix`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select a year first — view every subject &amp; paper available in that year:
              </span>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={completeOnly}
                  onChange={(e) => setCompleteOnly(e.target.checked)}
                  className="h-4 w-4 accent-[#0B6E4F]"
                />
                Complete verified papers only
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allYearOptions.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYearFirst(yr)}
                  className={`min-h-[34px] rounded-lg border px-2.5 font-mono text-xs font-semibold tabular-nums ${
                    selectedYearFirst === yr
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 4-Way Paper Provenance Separation & Honest Coverage Disclosure */}
        {coverageSummary && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 text-xs text-slate-700 dark:text-slate-300 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-slate-900 dark:text-slate-100">
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
                Paper Provenance &amp; Authenticity Disclosure ({coverageSummary.requestedScope})
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                Showing {papers.length} set{papers.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5">
                <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                  1. Licensed Official Past Papers
                </p>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                  {licensedYearsCount} verified
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {licensedYearsCount > 0
                    ? `${coverageSummary.completePapersCount} complete · ${coverageSummary.partialPapersCount} partial`
                    : '0 imported yet — teachers/admins can import cleared papers.'}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5">
                <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                  2. Original Syllabus Practice
                </p>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {coverageSummary.originalPracticeCount} edition{coverageSummary.originalPracticeCount === 1 ? '' : 's'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Authored to WAEC/JAMB blueprint — not historical official exams.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5">
                <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                  3. SmartYou Timed CBT Mocks
                </p>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Exam-timed
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Launch any edition below in timed CBT mode with full review.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5">
                <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                  4. Student / Teacher Uploads
                </p>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Private parser
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Use “Upload My Own Paper” above; kept separate from archive counts.
                </p>
              </div>
            </div>

            <p className="leading-relaxed text-[11px] text-slate-600 dark:text-slate-400">
              {licensedYearsCount > 0
                ? `${licensedYearsCount} official licensed paper(s) verified in this scope. Remaining sets are clearly marked Original Practice Editions and are never presented as historical exam papers.`
                : 'No copyrighted official past papers are uploaded for this scope yet. Every card below is transparently labelled an Original Practice Edition aligned to the official syllabus — never claimed as a historical WAEC or JAMB exam.'}
              {coverageSummary.unresolvedCount > 0
                ? ` (${coverageSummary.unresolvedCount} unresolved item(s) excluded from practice.)`
                : ''}
              {coverageSummary.missingDiagramCount > 0
                ? ` (${coverageSummary.missingDiagramCount} item(s) in this subject mention a figure without an attached diagram note.)`
                : ''}
            </p>
          </div>
        )}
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
      ) : papers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No papers match “Complete verified papers only” in this scope yet
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            SmartYou never labels syllabus practice as an official complete past paper. You can
            upload an authorised licensed paper in Content Integrity, or turn off the filter below
            to practise clearly labelled <strong>Original practice</strong> papers.
          </p>
          <button
            type="button"
            onClick={() => setCompleteOnly(false)}
            className="min-h-[40px] rounded-xl bg-[#0B6E4F] px-4 text-xs font-semibold text-white hover:bg-[#09593F]"
          >
            Show Original practice sets too
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {(
            [
              {
                key: 'licensed',
                heading: 'Licensed Official Past Papers',
                sub: 'Historical exam years verified and cleared for official provenance.',
                items: papers.filter((p) => p.completenessStatus !== 'original_practice'),
              },
              {
                key: 'original',
                heading: 'Original Syllabus Practice Sets',
                sub: 'Syllabus-aligned practice sets authored by SmartYou — never presented as historical official WAEC or JAMB papers.',
                items: papers.filter((p) => p.completenessStatus === 'original_practice'),
              },
            ] as const
          )
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <div key={group.key} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {group.heading} ({group.items.length})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{group.sub}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((p) => {
                    const mins = Math.round(p.durationSeconds / 60);
                    const accPct =
                      p.attemptedCount > 0 ? Math.round((p.correctCount / p.attemptedCount) * 100) : null;
                    const progressPct =
                      p.questionCount > 0 ? Math.round((p.attemptedCount / p.questionCount) * 100) : 0;
                    const isBusy = launchingYear === `${p.subject}-${p.year}`;
                    const badge = formatCompletenessBadge(p.completenessStatus);
                    const practiceSetNumber = Math.max(1, p.year - 1999);
                    const isOriginal = p.completenessStatus === 'original_practice';

                    return (
                      <article
                        key={`${p.exam}-${p.subject}-${p.year}`}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <h4 className="font-mono text-base font-extrabold text-slate-950 dark:text-slate-50 tabular-nums">
                              {browseMode === 'year'
                                ? p.subject
                                : isOriginal
                                  ? `Practice Set #${practiceSetNumber}`
                                  : `${p.year} Official Paper`}
                            </h4>
                            <span
                              title={badge.shortDesc}
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                badge.tone === 'emerald'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                                  : badge.tone === 'amber'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                                    : badge.tone === 'sky'
                                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300'
                                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                            {browseMode === 'year'
                              ? `${p.exam} ${isOriginal ? `Set #${practiceSetNumber}` : p.year} · `
                              : ''}
                            {p.questionCount} Qs · {mins} min · {p.topicCount} topics
                          </p>
                          <div className="space-y-1 pt-1">
                            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              <span>
                                {p.attemptedCount}/{p.questionCount} first-attempt practised
                              </span>
                              {accPct !== null && (
                                <span className="font-mono font-semibold text-[#0B6E4F] dark:text-emerald-400">
                                  {accPct}% 1st-try
                                </span>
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
                            onClick={() => openStudyPaper(p.year, 'paper1_objective', p.subject)}
                            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F] disabled:opacity-60"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            {isBusy ? 'Loading...' : 'Study set'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startTimedPaperCbt(p.year, p.subject)}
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
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
