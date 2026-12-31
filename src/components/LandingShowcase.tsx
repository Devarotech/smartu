import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileEdit,
  FlaskConical,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { resolveApiUrl } from '../lib/api';
import { MathFormulaText } from './MathFormulaText';
import { ReadAloudButton } from './ReadAloudButton';
import {
  ADMISSIONS_RULES,
  OLEVEL_GRADE_PROFILES,
  calculateAdmissionsEstimate,
} from '../engine/landingAdmissions';
import {
  buildOneSentenceFeedback,
  buildPracticeFollowUpCheck,
  calculateVernierReading,
  computeQuizScore,
  getSubjectState,
  getVernierQuickCheck,
  recordSubjectAnswer,
  resetSubjectState,
  setSubjectActiveIndex,
  type QuizProgressStore,
} from '../engine/landingQuiz';

export interface SampleQuestion {
  id: string;
  exam: string;
  subject: string;
  topic: string;
  stem: string;
  options: Record<string, string>;
  correctOption: string;
  workedSolution: string;
  plainEnglish: string;
  examCue: string;
  nigerianAnalogy: string;
  commonTrap: string;
  optionExplanations: Record<string, string>;
}

const AVAILABLE_SUBJECTS = [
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

type ShowcaseTab = 'diagnostic' | 'essay' | 'practical' | 'cutoff';

interface EssaySample {
  id: string;
  type: string;
  title: string;
  wordCount: number;
  grade: string;
  scores: {
    content: number;
    organisation: number;
    expression: number;
    mechanicalAccuracy: number;
  };
  originalOpening: string;
  a1Opening: string;
  corrections: { wrong: string; right: string; rule: string }[];
  examinerNote: string;
}

const ESSAY_SAMPLES: EssaySample[] = [
  {
    id: 'formal-letter',
    type: 'WASSCE Paper 1 · Formal Letter (Pre-marked Sample)',
    title: 'Letter to the Commissioner of Education on school science laboratories',
    wordCount: 468,
    grade: 'B2 (39 / 50)',
    scores: { content: 8, organisation: 9, expression: 15, mechanicalAccuracy: 7 },
    originalOpening:
      'I am writing to inform you that our school laboratory is very bad and students cannot do practicals properly because equipments are spoiling every term.',
    a1Opening:
      'I write on behalf of final-year science candidates at Government Secondary School, Ikeja, to draw your urgent attention to the acute shortage of functional laboratory apparatus impeding our WASSCE practical preparation.',
    corrections: [
      {
        wrong: 'equipments are spoiling',
        right: 'equipment is deteriorating',
        rule: 'Uncountable noun + formal register ("equipment" never takes -s)',
      },
      {
        wrong: 'Yours faithfully, Chinedu',
        right: 'Yours faithfully, [Signature] Chinedu Okafor',
        rule: 'Formal letter subscription requires full name and signature',
      },
      {
        wrong: 'cant pass practicals',
        right: 'cannot perform practicals effectively',
        rule: 'Avoid contractions in WAEC formal letters (−½ mark per error)',
      },
    ],
    examinerNote:
      'Strong two-address layout and clear three-point body paragraphs. Replacing informal verbs and uncountable-noun slips immediately lifts Mechanical Accuracy from 7/10 to 9/10.',
  },
  {
    id: 'argumentative',
    type: 'WASSCE Paper 1 · Argumentative Essay (Pre-marked Sample)',
    title: 'Should smartphones be permitted in Nigerian secondary schools?',
    wordCount: 442,
    grade: 'A1 (43 / 50)',
    scores: { content: 9, organisation: 9, expression: 17, mechanicalAccuracy: 8 },
    originalOpening:
      'Good day panel of judges. I am here to say that smartphones should not be allowed in schools because students will be pressing phone instead of reading.',
    a1Opening:
      'Good morning, Mr Chairman, Panel of Judges, accurate timekeeper, and co-debaters. While digital literacy is indispensable, unrestricted smartphone use inside secondary school classrooms erodes sustained concentration and deepens exam inequality.',
    corrections: [
      {
        wrong: 'pressing phone',
        right: 'distracted by non-academic mobile apps',
        rule: 'Replace colloquial Nigerian English idiom with standard formal phrasing',
      },
      {
        wrong: 'panel of judges',
        right: 'Mr Chairman, Panel of Judges, co-debaters',
        rule: 'Full vocative salutation earns Organisation marks in debate scripts',
      },
    ],
    examinerNote:
      'Persuasive rebuttal of the opposing side in paragraph four. Maintain vocatives at two transition points and keep paragraph links tight to lock in an A1 band.',
  },
];

interface LandingShowcaseProps {
  onTotalBankCount?: (count: number) => void;
  onJumpToRegister: () => void;
}

export const LandingShowcase: React.FC<LandingShowcaseProps> = ({
  onTotalBankCount,
  onJumpToRegister,
}) => {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('diagnostic');

  // Tab 1: Per-subject preserved quiz cache & attempt state
  const [questionsBySubject, setQuestionsBySubject] = useState<Record<string, SampleQuestion[]>>({});
  const [quizStore, setQuizStore] = useState<QuizProgressStore>({});
  const [sampleSubject, setSampleSubject] = useState<string>('All');
  const [loadingSample, setLoadingSample] = useState<boolean>(false);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [showAllOptions, setShowAllOptions] = useState(false);
  const [showFullWorkedInline, setShowFullWorkedInline] = useState(false);
  const [confirmingRestart, setConfirmingRestart] = useState(false);
  const [followUpPicksById, setFollowUpPicksById] = useState<Record<string, 'a' | 'b'>>({});

  // Tab 2: WAEC COEMA Essay sample viewer
  const [essayId, setEssayId] = useState<string>('formal-letter');
  const [showA1Rewrite, setShowA1Rewrite] = useState<boolean>(true);

  // Tab 3: Interactive Vernier Caliper Practical Lab
  const [caliperMm, setCaliperMm] = useState<number>(24.7); // 2.47 cm
  const [zeroErrorMm, setZeroErrorMm] = useState<number>(0.3); // +0.03 cm
  const [caliperZoomed, setCaliperZoomed] = useState<boolean>(false);
  const [caliperQuizAnswer, setCaliperQuizAnswer] = useState<string | null>(null);

  // Tab 4: Consistent Admissions Weighting Calculator
  const [presetId, setPresetId] = useState<string>('unilag-cs');
  const [utmeInput, setUtmeInput] = useState<string>('296');
  const [oLevelId, setOLevelId] = useState<string>('3a1-2b2');
  const [screeningInput, setScreeningInput] = useState<string>('70');
  const [screeningMode, setScreeningMode] = useState<'hypothetical' | 'actual'>('hypothetical');

  useEffect(() => {
    setConfirmingRestart(false);
    setShowAllOptions(false);
    setShowFullWorkedInline(false);

    // If we already fetched this subject's set, keep it immediately without wiping anything
    if (questionsBySubject[sampleSubject]?.length > 0) {
      setLoadingSample(false);
      setSampleError(null);
      return;
    }

    let cancelled = false;
    setLoadingSample(true);
    setSampleError(null);
    const qs =
      sampleSubject && sampleSubject !== 'All'
        ? `?subject=${encodeURIComponent(sampleSubject)}`
        : '';
    fetch(resolveApiUrl(`/api/public/sample-questions${qs}`))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Could not load sample questions.'))))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setQuestionsBySubject((prev) => ({
            ...prev,
            [sampleSubject]: data.questions,
          }));
        }
        if (typeof data.totalPublished === 'number' && data.totalPublished > 0) {
          onTotalBankCount?.(data.totalPublished);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSampleError('Could not load sample questions right now. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSample(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sampleSubject]);

  const sampleQuestions = questionsBySubject[sampleSubject] || [];
  const currentSubjectState = getSubjectState(quizStore, sampleSubject);
  const sampleIdx =
    sampleQuestions.length > 0
      ? Math.min(currentSubjectState.activeIdx, sampleQuestions.length - 1)
      : 0;
  const sampleAnswers = currentSubjectState.answersById;
  const activeSample = sampleQuestions[sampleIdx] || null;
  const activeSamplePick = activeSample ? sampleAnswers[activeSample.id] : undefined;

  const { answered: sampleAnsweredCount, correct: sampleCorrectCount } = useMemo(
    () => computeQuizScore(sampleQuestions, sampleAnswers),
    [sampleQuestions, sampleAnswers]
  );

  const inlineFeedback = useMemo(() => {
    if (!activeSample || !activeSamplePick) return null;
    return buildOneSentenceFeedback(activeSample, activeSamplePick);
  }, [activeSample, activeSamplePick]);

  const inlineFollowUp = useMemo(() => {
    if (!activeSample || !activeSamplePick) return null;
    return buildPracticeFollowUpCheck(activeSample);
  }, [activeSample, activeSamplePick]);

  const handleSelectSampleOption = (opt: string) => {
    if (!activeSample || activeSamplePick) return;
    setQuizStore((prev) => recordSubjectAnswer(prev, sampleSubject, activeSample.id, opt));
    setConfirmingRestart(false);
  };

  const handleNavigateSample = (nextIndex: number) => {
    setQuizStore((prev) =>
      setSubjectActiveIndex(prev, sampleSubject, nextIndex, sampleQuestions.length)
    );
    setShowAllOptions(false);
    setShowFullWorkedInline(false);
  };

  const handleConfirmedRestart = () => {
    const idsToClear = new Set(sampleQuestions.map((q) => q.id));
    setQuizStore((prev) => resetSubjectState(prev, sampleSubject));
    setFollowUpPicksById((prev) => {
      const next = { ...prev };
      for (const id of idsToClear) delete next[id];
      return next;
    });
    setShowAllOptions(false);
    setShowFullWorkedInline(false);
    setConfirmingRestart(false);
  };

  // Tab 2 essay metrics
  const activeEssay = ESSAY_SAMPLES.find((e) => e.id === essayId) || ESSAY_SAMPLES[0];
  const essayTotal =
    activeEssay.scores.content +
    activeEssay.scores.organisation +
    activeEssay.scores.expression +
    activeEssay.scores.mechanicalAccuracy;

  // Tab 3 Vernier math (pure engine)
  const vernier = useMemo(
    () => calculateVernierReading(caliperMm, zeroErrorMm),
    [caliperMm, zeroErrorMm]
  );
  const vernierCheck = useMemo(() => getVernierQuickCheck(zeroErrorMm), [zeroErrorMm]);

  // Tab 4 Admissions calculator (pure engine — single rule drives inputs, explanation, maxima, total)
  const admissions = useMemo(
    () =>
      calculateAdmissionsEstimate({
        presetId,
        utmeScoreRaw: utmeInput,
        oLevelProfileId: oLevelId,
        screeningPercentRaw: screeningInput,
        screeningMode,
      }),
    [presetId, utmeInput, oLevelId, screeningInput, screeningMode]
  );

  // Short non-truncating tab labels so phones never clip titles; full descriptions live inside each panel
  const TABS: { id: ShowcaseTab; label: string; icon: React.ReactNode }[] = [
    { id: 'diagnostic', label: 'Quiz', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'essay', label: 'Essay', icon: <FileEdit className="h-4 w-4" /> },
    { id: 'practical', label: 'Lab', icon: <FlaskConical className="h-4 w-4" /> },
    { id: 'cutoff', label: 'Cut-offs', icon: <Calculator className="h-4 w-4" /> },
  ];

  const nudgeCaliper = (deltaMm: number) => {
    setCaliperMm((prev) => {
      const next = Math.round((prev + deltaMm) * 10) / 10;
      return Math.max(4.0, Math.min(41.0, next));
    });
    setCaliperQuizAnswer(null);
  };

  return (
    <section id="try-sample" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="font-display text-sm italic text-[#084C37] dark:text-[#D4AF6A]">
            Interactive preview · no sign-up required
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl dark:text-stone-50">
            Try four WAEC &amp; JAMB tools right here
          </h2>
          <p className="mt-2.5 text-sm leading-[1.7] text-stone-600 sm:text-base dark:text-stone-300">
            Switch between subject quizzes, a marked WAEC essay sample, an interactive Vernier
            Caliper lab, and an illustrative admissions weighting calculator.
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToRegister}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 whitespace-nowrap transition-colors hover:border-[#084C37] hover:text-[#084C37] md:self-auto dark:border-white/15 dark:bg-[#11161B] dark:text-stone-100 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
        >
          Save my progress
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Short, keyboard-reachable 4-tab bar that never truncates on phones */}
      <div
        role="tablist"
        aria-label="Interactive SmartYou study tools"
        className="mb-6 grid grid-cols-4 gap-1.5 rounded-2xl border border-stone-200/90 bg-white p-1.5 dark:border-white/[0.08] dark:bg-[#11161B]"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`showcase-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`showcase-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-center text-xs font-semibold transition-colors sm:flex-row sm:gap-2.5 sm:px-4 sm:text-sm ${
                isActive
                  ? 'bg-[#084C37] text-white dark:bg-emerald-600'
                  : 'text-stone-700 hover:bg-[#FAF9F6] hover:text-stone-950 dark:text-stone-300 dark:hover:bg-white/[0.04] dark:hover:text-white'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md sm:h-7 sm:w-7 ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'bg-[#FAF9F6] text-[#084C37] dark:bg-white/[0.06] dark:text-emerald-300'
                }`}
              >
                {tab.icon}
              </span>
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: QUIZ — LIVE 9-PART DIAGNOSTIC WITH PER-SUBJECT PERSISTENCE */}
      {activeTab === 'diagnostic' && (
        <div
          id="showcase-panel-diagnostic"
          role="tabpanel"
          aria-labelledby="showcase-tab-diagnostic"
          className="sy-enter rounded-2xl border border-stone-200/90 bg-white p-4 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.14)] sm:p-8 dark:border-white/[0.08] dark:bg-[#11161B]"
        >
          <div className="mb-4">
            <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
              Quiz · 9-part distractor diagnosis across 17 subjects
            </p>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              Your answers and score are preserved separately for each subject set when you switch.
            </p>
          </div>

          {/* Top toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <label
                htmlFor="landing-subject-select"
                className="font-semibold text-slate-700 dark:text-slate-200"
              >
                Subject:
              </label>
              <select
                id="landing-subject-select"
                value={sampleSubject}
                onChange={(e) => setSampleSubject(e.target.value)}
                className="min-h-[40px] max-w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="All">All 17 Subjects (Mixed 15)</option>
                {AVAILABLE_SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
              {activeSample && (
                <span className="hidden sm:inline">
                  {activeSample.exam} · {activeSample.subject} · {activeSample.topic}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span
                data-testid="landing-quiz-score"
                className="font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-200"
              >
                Score {sampleCorrectCount}/{sampleAnsweredCount}
              </span>
              {sampleAnsweredCount > 0 && !confirmingRestart && (
                <button
                  type="button"
                  onClick={() => setConfirmingRestart(true)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restart set
                </button>
              )}
            </div>
          </div>

          {/* Explicit restart confirmation banner */}
          {confirmingRestart && (
            <div
              role="alert"
              className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
            >
              <span>
                Restart <strong>{sampleSubject === 'All' ? 'Mixed 15' : sampleSubject}</strong>?
                This clears your {sampleAnsweredCount} answered question
                {sampleAnsweredCount === 1 ? '' : 's'} in this set.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingRestart(false)}
                  className="min-h-[36px] rounded-lg border border-amber-400/70 bg-white px-3 font-semibold text-amber-950 hover:bg-amber-100 dark:bg-slate-900 dark:text-amber-100"
                >
                  Keep progress
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedRestart}
                  className="min-h-[36px] rounded-lg bg-rose-700 px-3 font-semibold text-white hover:bg-rose-800"
                >
                  Confirm restart
                </button>
              </div>
            </div>
          )}

          {/* Question Palette */}
          {sampleQuestions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Question navigator">
              {sampleQuestions.map((q, idx) => {
                const picked = sampleAnswers[q.id];
                const isCurrent = idx === sampleIdx;
                const isCorrect = picked && picked === q.correctOption;
                const isWrong = picked && picked !== q.correctOption;
                return (
                  <button
                    key={q.id}
                    type="button"
                    aria-label={`Question ${idx + 1}${isCorrect ? ', answered correctly' : isWrong ? ', answered incorrectly' : ''}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => handleNavigateSample(idx)}
                    className={`h-8 w-8 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                      isCurrent
                        ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white dark:border-emerald-500 dark:bg-emerald-600'
                        : isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : isWrong
                            ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          )}

          {sampleError ? (
            <div role="alert" className="py-10 text-center text-sm text-rose-700 dark:text-rose-300">
              {sampleError}
            </div>
          ) : loadingSample || !activeSample ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Loading verified past-paper sample questions…
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              {/* Left: Question + Options + Immediate Feedback ABOVE Next */}
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Question {sampleIdx + 1} of {sampleQuestions.length} · {activeSample.exam} ·{' '}
                    {activeSample.subject}
                  </span>
                  <ReadAloudButton
                    text={`${activeSample.stem}. Option A: ${activeSample.options.A}. Option B: ${activeSample.options.B}. Option C: ${activeSample.options.C}. Option D: ${activeSample.options.D}.`}
                    label="Listen"
                  />
                </div>

                <div className="text-base font-semibold leading-relaxed text-slate-900 sm:text-lg dark:text-white">
                  <MathFormulaText text={activeSample.stem} />
                </div>

                <div className="mt-4 space-y-2.5">
                  {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                    const text = activeSample.options[opt];
                    if (!text) return null;
                    const isPicked = activeSamplePick === opt;
                    const isRight = opt === activeSample.correctOption;
                    const revealed = Boolean(activeSamplePick);

                    let btnClass =
                      'border-slate-200 bg-white text-slate-800 hover:border-[#0B6E4F] hover:bg-emerald-50/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-emerald-500';
                    if (revealed) {
                      if (isRight) {
                        btnClass =
                          'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100';
                      } else if (isPicked && !isRight) {
                        btnClass =
                          'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-100';
                      } else {
                        btnClass =
                          'border-slate-200 bg-slate-50/60 text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={revealed}
                        onClick={() => handleSelectSampleOption(opt)}
                        className={`flex min-h-[48px] w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${btnClass}`}
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 font-mono text-xs font-bold">
                          {opt}
                        </span>
                        <span className="min-w-0 flex-1 leading-relaxed">
                          <MathFormulaText text={text} />
                        </span>
                        {revealed && isRight && (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {revealed && isPicked && !isRight && (
                          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Screen-reader live region & concise inline correction ABOVE Previous/Next */}
                <div aria-live="polite" role="status" className="mt-4">
                  {inlineFeedback && activeSamplePick && (
                    <div
                      data-testid="landing-quiz-inline-feedback"
                      className={`rounded-xl border p-4 text-xs ${
                        inlineFeedback.isCorrect
                          ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100'
                          : 'border-amber-200 bg-amber-50/80 text-stone-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-stone-100'
                      }`}
                    >
                      <p className="font-semibold">{inlineFeedback.headline}</p>
                      <p className="mt-1 leading-relaxed text-stone-700 dark:text-stone-200">
                        <MathFormulaText text={inlineFeedback.summary} />
                      </p>

                      {activeSample.examCue && (
                        <p className="mt-2 font-medium text-[#084C37] dark:text-emerald-300">
                          Exam cue: {activeSample.examCue}
                        </p>
                      )}

                      {inlineFollowUp && (
                        <div
                          data-testid="landing-quiz-followup"
                          className="mt-3 rounded-lg border border-stone-200/90 bg-white/90 p-3 dark:border-white/10 dark:bg-[#11161B]"
                        >
                          <p className="font-semibold text-stone-900 dark:text-stone-100">
                            {inlineFollowUp.prompt}
                          </p>
                          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {inlineFollowUp.options.map((opt) => {
                              const pickedFollow = followUpPicksById[activeSample.id];
                              const isPicked = pickedFollow === opt.id;
                              const isRight = opt.id === inlineFollowUp.correctId;
                              const revealed = Boolean(pickedFollow);
                              let cls =
                                'border-stone-200 bg-[#FAF9F6] text-stone-800 hover:border-[#084C37] dark:border-white/10 dark:bg-[#0A0D10] dark:text-stone-200';
                              if (revealed) {
                                if (isRight) {
                                  cls =
                                    'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
                                } else if (isPicked) {
                                  cls =
                                    'border-amber-500 bg-amber-50 text-amber-950 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-100';
                                }
                              }
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  disabled={revealed}
                                  onClick={() =>
                                    setFollowUpPicksById((prev) =>
                                      prev[activeSample.id]
                                        ? prev
                                        : { ...prev, [activeSample.id]: opt.id }
                                    )
                                  }
                                  className={`min-h-[38px] rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium leading-snug transition-colors ${cls}`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                          {followUpPicksById[activeSample.id] && (
                            <p className="mt-2 text-[11px] font-medium text-stone-700 dark:text-stone-200">
                              {followUpPicksById[activeSample.id] === inlineFollowUp.correctId
                                ? inlineFollowUp.correctFeedback
                                : inlineFollowUp.wrongFeedback}
                            </p>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        aria-expanded={showFullWorkedInline}
                        onClick={() => setShowFullWorkedInline((v) => !v)}
                        className="mt-2.5 inline-flex items-center gap-1 font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-300"
                      >
                        {showFullWorkedInline
                          ? 'Hide worked solution & analogy'
                          : 'See full worked solution & Nigerian analogy'}
                        {showFullWorkedInline ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {showFullWorkedInline && (
                        <div className="mt-3 space-y-2.5 border-t border-stone-200/80 pt-3 text-stone-700 dark:border-white/10 dark:text-stone-200">
                          <div>
                            <p className="font-semibold text-stone-900 dark:text-white">
                              Worked steps
                            </p>
                            <p className="mt-0.5 leading-relaxed">
                              <MathFormulaText text={activeSample.workedSolution} />
                            </p>
                          </div>
                          {activeSample.nigerianAnalogy && (
                            <div>
                              <p className="font-semibold text-stone-900 dark:text-white">
                                Everyday Nigerian analogy
                              </p>
                              <p className="mt-0.5 leading-relaxed">{activeSample.nigerianAnalogy}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Previous / Next placed AFTER feedback so mobile users read why before moving on */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={sampleIdx === 0}
                    onClick={() => handleNavigateSample(Math.max(0, sampleIdx - 1))}
                    className="min-h-[42px] rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (sampleIdx < sampleQuestions.length - 1) {
                        handleNavigateSample(sampleIdx + 1);
                      } else {
                        onJumpToRegister();
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#084C37] px-4 py-2 text-xs font-semibold text-white hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    {sampleIdx < sampleQuestions.length - 1
                      ? 'Next question'
                      : 'Save progress & continue'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right: Full 9-Part Examiner Review Panel (desktop detail companion) */}
              <div className="min-w-0 rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-5 dark:border-white/[0.08] dark:bg-[#0A0D10]">
                {!activeSamplePick ? (
                  <div className="flex h-full flex-col justify-between gap-4">
                    <div>
                      <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
                        9-Part Examiner Review
                      </p>
                      <h3 className="mt-1.5 font-display text-xl font-semibold text-slate-900 dark:text-white">
                        Choose an option to inspect the full teaching breakdown
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Unlike static past-question apps that stop at “Correct answer: C”, SmartYou
                        pinpoints the exact distractor you picked and teaches the principle in plain
                        Nigerian English.
                      </p>
                    </div>
                    <ul className="space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                      <li>1. Verdict &amp; chosen-option misconception check</li>
                      <li>2. Step-by-step worked solution with KaTeX notation</li>
                      <li>3. Why every other option fails (A–D audit)</li>
                      <li>4. Familiar Nigerian everyday analogy &amp; exam cue</li>
                      <li>5. Transfer micro-check inside your student workspace</li>
                    </ul>
                  </div>
                ) : (
                  <div className="space-y-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                      <span
                        className={`font-semibold ${
                          activeSamplePick === activeSample.correctOption
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {activeSamplePick === activeSample.correctOption
                          ? `Correct — Option ${activeSample.correctOption}`
                          : `You chose ${activeSamplePick} · Correct answer is ${activeSample.correctOption}`}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-500">
                        9-Part Review
                      </span>
                    </div>

                    {activeSample.optionExplanations?.[activeSamplePick] && (
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          Why Option {activeSamplePick}{' '}
                          {activeSamplePick === activeSample.correctOption ? 'works' : 'is a trap'}
                        </p>
                        <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                          <MathFormulaText
                            text={activeSample.optionExplanations[activeSamplePick]}
                          />
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">Worked steps</p>
                      <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                        <MathFormulaText text={activeSample.workedSolution} />
                      </p>
                    </div>

                    {activeSample.nigerianAnalogy && (
                      <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          Everyday Nigerian analogy
                        </p>
                        <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                          {activeSample.nigerianAnalogy}
                        </p>
                      </div>
                    )}

                    {activeSample.optionExplanations &&
                      Object.keys(activeSample.optionExplanations).length > 1 && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setShowAllOptions((v) => !v)}
                            className="text-xs font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-400"
                          >
                            {showAllOptions
                              ? 'Hide full A–D option audit'
                              : 'Inspect why every option (A–D) is right or wrong'}
                          </button>
                          {showAllOptions && (
                            <div className="mt-2.5 space-y-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                              {(['A', 'B', 'C', 'D'] as const).map((k) => {
                                const exp = activeSample.optionExplanations[k];
                                if (!exp) return null;
                                return (
                                  <p
                                    key={k}
                                    className="leading-relaxed text-slate-600 dark:text-slate-300"
                                  >
                                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                                      {k}:
                                    </span>{' '}
                                    <MathFormulaText text={exp} />
                                  </p>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXPLORE A MARKED ESSAY (CLEARLY DISTINGUISHED FROM ORIGINAL SUBMISSION) */}
      {activeTab === 'essay' && (
        <div
          id="showcase-panel-essay"
          role="tabpanel"
          aria-labelledby="showcase-tab-essay"
          className="sy-enter rounded-2xl border border-stone-200/90 bg-white p-4 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.14)] sm:p-8 dark:border-white/[0.08] dark:bg-[#11161B]"
        >
          <div className="flex flex-col gap-3 border-b border-stone-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
            <div className="min-w-0">
              <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
                Explore a marked essay · {activeEssay.type}
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                {activeEssay.title}
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {ESSAY_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setEssayId(sample.id)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    essayId === sample.id
                      ? 'border-[#084C37] bg-[#084C37] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {sample.id === 'formal-letter' ? 'Formal Letter' : 'Argumentative Essay'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-stone-200 bg-[#FAF9F6] px-4 py-3 text-xs text-stone-700 dark:border-white/[0.08] dark:bg-[#0A0D10] dark:text-stone-300">
            <strong>Sample preview:</strong> You are inspecting a pre-marked WAEC script to see how
            SmartYou applies the 50-mark COEMA rubric. To submit and grade your own original essay,
            create a free student account below.
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sample word count:{' '}
                  <strong className="font-mono text-slate-900 tabular-nums dark:text-white">
                    {activeEssay.wordCount}
                  </strong>{' '}
                  / 450 recommended
                </span>
                <button
                  type="button"
                  onClick={() => setShowA1Rewrite((v) => !v)}
                  className="text-xs font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-400"
                >
                  {showA1Rewrite ? 'View student original opening' : 'Compare with A1 model opening'}
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 dark:border-slate-800 dark:bg-slate-950">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {showA1Rewrite ? 'Examiner A1-Band Model Opening' : 'Student Draft Opening'}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  “{showA1Rewrite ? activeEssay.a1Opening : activeEssay.originalOpening}”
                </p>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  Mechanical Accuracy Fixes (−½ Mark Traps Caught)
                </p>
                <div className="space-y-2.5">
                  {activeEssay.corrections.map((item, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-rose-600 line-through dark:text-rose-400">
                          {item.wrong}
                        </span>
                        <span className="text-slate-400">→</span>
                        <span className="font-mono font-semibold text-[#084C37] dark:text-emerald-400">
                          {item.right}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600 dark:text-slate-400">{item.rule}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="min-w-0 flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F7F8F6] p-5 dark:border-slate-800 dark:bg-slate-950">
              <div>
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                      WAEC COEMA Rubric (Sample)
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                      {activeEssay.grade}
                    </p>
                  </div>
                  <span className="font-mono text-2xl font-bold text-[#084C37] tabular-nums dark:text-emerald-400">
                    {essayTotal}/50
                  </span>
                </div>

                <div className="mt-4 space-y-3.5">
                  {[
                    { label: 'Content (C)', val: activeEssay.scores.content, max: 10 },
                    { label: 'Organisation (O)', val: activeEssay.scores.organisation, max: 10 },
                    { label: 'Expression (E)', val: activeEssay.scores.expression, max: 20 },
                    {
                      label: 'Mechanical Accuracy (MA)',
                      val: activeEssay.scores.mechanicalAccuracy,
                      max: 10,
                    },
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {row.label}
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                          {row.val} / {row.max}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[#084C37] transition-all dark:bg-emerald-500"
                          style={{ width: `${(row.val / row.max) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeEssay.examinerNote}
                </p>
              </div>

              <button
                type="button"
                onClick={onJumpToRegister}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#084C37] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                Create free account to grade your own essay
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PHONE-SAFE INTERACTIVE PAPER 3 PRACTICAL LAB (VERNIER CALIPER) */}
      {activeTab === 'practical' && (
        <div
          id="showcase-panel-practical"
          role="tabpanel"
          aria-labelledby="showcase-tab-practical"
          className="sy-enter rounded-2xl border border-stone-200/90 bg-white p-4 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.14)] sm:p-8 dark:border-white/[0.08] dark:bg-[#11161B]"
        >
          <div className="flex flex-col gap-3 border-b border-stone-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
            <div className="min-w-0">
              <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
                Lab · WASSCE Physics Paper 3 Vernier Caliper Simulator
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                Slide the Vernier Caliper jaw &amp; verify zero-error correction
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Zero error:</span>
              {[
                { label: '0.00 cm', val: 0 },
                { label: '+0.03 cm', val: 0.3 },
                { label: '−0.02 cm', val: -0.2 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setZeroErrorMm(opt.val);
                    setCaliperQuizAnswer(null);
                  }}
                  className={`min-h-[36px] rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                    zeroErrorMm === opt.val
                      ? 'border-[#084C37] bg-[#084C37] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            {/* Left: Responsive SVG Caliper Scale + Touch/Keyboard Slider */}
            <div className="min-w-0 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Scale fits screen automatically
                </span>
                <button
                  type="button"
                  aria-pressed={caliperZoomed}
                  onClick={() => setCaliperZoomed((z) => !z)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:border-[#084C37] hover:text-[#084C37] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {caliperZoomed ? 'Fit ruler to screen' : 'Magnify ruler (1.5×)'}
                </button>
              </div>

              {/* Explicitly confined ruler viewport when magnified; responsive 100% width by default */}
              <div
                aria-label={
                  caliperZoomed
                    ? 'Scrollable magnified Vernier ruler viewport'
                    : 'Vernier caliper scale'
                }
                tabIndex={caliperZoomed ? 0 : undefined}
                className="max-w-full min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-[#F7F8F6] p-3 sm:p-4 dark:border-slate-800 dark:bg-slate-950"
              >
                <svg
                  viewBox="0 0 560 156"
                  className={`block h-auto ${caliperZoomed ? 'w-[540px] max-w-none' : 'w-full max-w-full'}`}
                  role="img"
                  aria-label={`Vernier caliper reading ${vernier.observedCm.toFixed(2)} centimetres, main scale ${vernier.msrCm.toFixed(1)} centimetres, coincident division ${vernier.vernierDivision}`}
                >
                  {/* Main Scale Bar */}
                  <rect
                    x="20"
                    y="20"
                    width="520"
                    height="52"
                    rx="4"
                    className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700"
                    strokeWidth="1.5"
                  />
                  <text
                    x="28"
                    y="35"
                    className="fill-slate-500 text-[10px] font-semibold dark:fill-slate-400"
                  >
                    MAIN SCALE (cm)
                  </text>
                  {Array.from({ length: 51 }).map((_, mm) => {
                    const x = 35 + mm * 9.5;
                    const isCm = mm % 10 === 0;
                    const isHalf = mm % 5 === 0 && !isCm;
                    const tickH = isCm ? 22 : isHalf ? 15 : 10;
                    return (
                      <g key={mm}>
                        <line
                          x1={x}
                          y1={72}
                          x2={x}
                          y2={72 - tickH}
                          className="stroke-slate-700 dark:stroke-slate-300"
                          strokeWidth={isCm ? 1.6 : 1}
                        />
                        {isCm && (
                          <text
                            x={x}
                            y={46}
                            textAnchor="middle"
                            className="fill-slate-800 font-mono text-[11px] font-bold dark:fill-slate-100"
                          >
                            {mm / 10}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Sliding Vernier Scale */}
                  {(() => {
                    const vernierOriginX = 35 + vernier.observedMm * 9.5;
                    return (
                      <g>
                        <rect
                          x={vernierOriginX - 10}
                          y="74"
                          width="108"
                          height="56"
                          rx="4"
                          className="fill-emerald-50 stroke-[#0B6E4F] dark:fill-emerald-950/70 dark:stroke-emerald-500"
                          strokeWidth="1.5"
                        />
                        <text
                          x={vernierOriginX - 4}
                          y="121"
                          className="fill-[#0B6E4F] text-[9px] font-semibold dark:fill-emerald-400"
                        >
                          VERNIER (0.01 cm)
                        </text>
                        {Array.from({ length: 11 }).map((_, v) => {
                          const vx = vernierOriginX + v * (9.5 * 0.9);
                          const isCoincident = v === vernier.vernierDivision;
                          return (
                            <g key={v}>
                              <line
                                x1={vx}
                                y1={74}
                                x2={vx}
                                y2={isCoincident ? 98 : v % 5 === 0 ? 92 : 86}
                                className={
                                  isCoincident
                                    ? 'stroke-amber-600 dark:stroke-amber-400'
                                    : 'stroke-[#0B6E4F] dark:stroke-emerald-400'
                                }
                                strokeWidth={isCoincident ? 2.4 : 1.1}
                              />
                              {(v === 0 || v === 5 || v === 10 || isCoincident) && (
                                <text
                                  x={vx}
                                  y={109}
                                  textAnchor="middle"
                                  className={
                                    isCoincident
                                      ? 'fill-amber-700 font-mono text-[10px] font-bold dark:fill-amber-300'
                                      : 'fill-slate-700 font-mono text-[9px] font-semibold dark:fill-slate-300'
                                  }
                                >
                                  {v}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    );
                  })()}
                </svg>
                {caliperZoomed && (
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    Magnified ruler viewport — pan sideways inside this box to inspect tick marks.
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label
                    htmlFor="caliper-slider"
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#084C37] dark:text-emerald-400" />
                    <span>Slide jaw to measure diameter</span>
                  </label>
                  <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                    {vernier.observedCm.toFixed(2)} cm observed
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease observed reading by 0.01 cm"
                    onClick={() => nudgeCaliper(-0.1)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-[#084C37] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="caliper-slider"
                    type="range"
                    min={4.0}
                    max={41.0}
                    step={0.1}
                    value={vernier.observedMm}
                    aria-valuetext={`${vernier.observedCm.toFixed(2)} centimetres`}
                    onChange={(e) => {
                      setCaliperMm(Number(e.target.value));
                      setCaliperQuizAnswer(null);
                    }}
                    className="h-2 min-w-0 flex-1 cursor-pointer accent-[#084C37]"
                  />
                  <button
                    type="button"
                    aria-label="Increase observed reading by 0.01 cm"
                    onClick={() => nudgeCaliper(0.1)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-[#084C37] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Stacked Step-by-step Examiner Calculation (always readable on phones) */}
            <div className="min-w-0 flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950">
              <div className="space-y-3 text-xs">
                <p className="font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  Live WAEC Examiner Marking Steps
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Main Scale Reading (MSR)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {vernier.msrCm.toFixed(1)} cm
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    Coincident Vernier ({vernier.vernierDivision} × 0.01 cm)
                  </span>
                  <span className="font-mono font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                    +{vernier.vsrCm.toFixed(2)} cm
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Observed Reading</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {vernier.observedCm.toFixed(2)} cm
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    {vernier.adjustmentLabel}
                  </span>
                  <span
                    data-testid="vernier-zero-adjustment"
                    className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white"
                  >
                    {vernier.adjustmentValueLabel}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    True Corrected Diameter
                  </span>
                  <span
                    data-testid="vernier-true-reading"
                    className="font-mono text-lg font-bold text-[#084C37] tabular-nums dark:text-emerald-400"
                  >
                    {vernier.trueReadingCm.toFixed(2)} cm
                  </span>
                </div>

                {/* Quick check reflects the currently chosen zero error */}
                <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Quick Check for Your Selected Zero Error:
                  </p>
                  <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                    {vernierCheck.prompt}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {vernierCheck.options.map((opt) => {
                      const picked = caliperQuizAnswer === opt.id;
                      const isCorrectOpt = opt.id === vernierCheck.correctId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCaliperQuizAnswer(opt.id)}
                          className={`min-h-[38px] flex-1 rounded-md border px-2.5 py-1.5 font-semibold transition-colors ${
                            picked && isCorrectOpt
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : picked && !isCorrectOpt
                                ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'border-slate-200 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {caliperQuizAnswer && (
                    <p
                      role="status"
                      aria-live="polite"
                      className={`mt-2 text-[11px] font-medium leading-relaxed ${
                        caliperQuizAnswer === vernierCheck.correctId
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {caliperQuizAnswer === vernierCheck.correctId
                        ? vernierCheck.correctExplanation
                        : vernierCheck.wrongExplanation}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onJumpToRegister}
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#084C37] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                Explore all 6 Paper 3 Labs free
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SINGLE-SOURCE-OF-TRUTH ADMISSIONS WEIGHTING CALCULATOR */}
      {activeTab === 'cutoff' && (
        <div
          id="showcase-panel-cutoff"
          role="tabpanel"
          aria-labelledby="showcase-tab-cutoff"
          className="sy-enter rounded-2xl border border-stone-200/90 bg-white p-4 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.14)] sm:p-8 dark:border-white/[0.08] dark:bg-[#11161B]"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            {/* Left controls */}
            <div className="min-w-0 space-y-5">
              <div>
                <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
                  Cut-offs · Illustrative admissions weighting calculator
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                  Test how UTME, O’Level, and screening weights combine
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  One scoring definition drives the inputs, written rule, component maxima, and
                  total below. Always confirm current admission-cycle cut-offs on the university’s
                  official portal.
                </p>
              </div>

              {/* Target University & Course */}
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Course Weighting Example (UTME / O’Level / Screening)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ADMISSIONS_RULES.map((rule) => (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => setPresetId(rule.id)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                        presetId === rule.id
                          ? 'border-[#084C37] bg-emerald-50/70 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                      }`}
                    >
                      <span className="block font-semibold">
                        {rule.university} · {rule.course}
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Weights: {rule.utmeWeight} / {rule.oLevelWeight} / {rule.screeningWeight} ·{' '}
                        {rule.admissionCycle}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Full UTME scale (0–400) with proper number input + slider + validation */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label
                    htmlFor="cutoff-utme-number"
                    className="font-semibold text-slate-700 dark:text-slate-200"
                  >
                    JAMB UTME Score (0–400)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="cutoff-utme-number"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={400}
                      step={1}
                      value={utmeInput}
                      onChange={(e) => setUtmeInput(e.target.value)}
                      aria-invalid={Boolean(admissions.validationErrors.utme)}
                      className="min-h-[38px] w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-right font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-[#084C37] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <span className="font-mono text-xs text-slate-500">/ 400</span>
                  </div>
                </div>
                <input
                  id="cutoff-utme-range"
                  aria-label="JAMB UTME score slider"
                  type="range"
                  min={0}
                  max={400}
                  step={1}
                  value={admissions.utmeScore ?? 0}
                  onChange={(e) => setUtmeInput(e.target.value)}
                  className="h-2 w-full cursor-pointer accent-[#084C37]"
                />
                {admissions.validationErrors.utme && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {admissions.validationErrors.utme}
                  </p>
                )}
              </div>

              {/* O'Level Grades */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    5 Relevant WAEC O’Level Grades
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {admissions.rule.oLevelWeight > 0
                      ? `Weighted ${admissions.rule.oLevelWeight}% under this rule`
                      : 'Eligibility check only (0% weighted under this rule)'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {OLEVEL_GRADE_PROFILES.map((prof) => (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => setOLevelId(prof.id)}
                      className={`min-h-[40px] rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        oLevelId === prof.id
                          ? 'border-[#084C37] bg-[#084C37] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {prof.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Independent Screening Score Control (shown when rule weights screening > 0) */}
              {admissions.rule.screeningWeight > 0 ? (
                <div className="rounded-xl border border-stone-200/90 bg-[#FAF9F6] p-4 dark:border-white/[0.08] dark:bg-[#0A0D10]">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="cutoff-screening-number"
                      className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Post-UTME Screening Score (0–100%)
                    </label>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => setScreeningMode('hypothetical')}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          screeningMode === 'hypothetical'
                            ? 'bg-[#084C37] text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Hypothetical
                      </button>
                      <button
                        type="button"
                        onClick={() => setScreeningMode('actual')}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          screeningMode === 'actual'
                            ? 'bg-[#084C37] text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Actual
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      id="cutoff-screening-range"
                      aria-label="Post-UTME screening percentage slider"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={admissions.screeningPercent ?? 0}
                      onChange={(e) => setScreeningInput(e.target.value)}
                      className="h-2 min-w-0 flex-1 cursor-pointer accent-[#084C37]"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        id="cutoff-screening-number"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={100}
                        step={1}
                        value={screeningInput}
                        onChange={(e) => setScreeningInput(e.target.value)}
                        aria-invalid={Boolean(admissions.validationErrors.screening)}
                        className="min-h-[38px] w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-[#084C37] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                      <span className="font-mono text-xs text-slate-500">%</span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Your screening score stays independent when you change O’Level grades.
                  </p>
                  {admissions.validationErrors.screening && (
                    <p
                      role="alert"
                      className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400"
                    >
                      {admissions.validationErrors.screening}
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-stone-200/90 bg-[#FAF9F6] p-3.5 text-xs text-slate-600 dark:border-white/[0.08] dark:bg-[#0A0D10] dark:text-slate-300">
                  This rule weights <strong>UTME ({admissions.rule.utmeWeight}%)</strong> and{' '}
                  <strong>O’Level ({admissions.rule.oLevelWeight}%)</strong> only — no separate
                  Post-UTME score is weighted.
                </div>
              )}
            </div>

            {/* Right projection card */}
            <div className="min-w-0 flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  {admissions.rule.university} · {admissions.rule.course}
                </p>

                <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span
                    data-testid="admissions-total-score"
                    className="font-mono text-4xl font-bold text-slate-900 tabular-nums dark:text-white"
                  >
                    {admissions.totalPercent !== null ? `${admissions.totalPercent.toFixed(1)}%` : '—'}
                  </span>
                  <span
                    data-testid="admissions-verdict-label"
                    className="text-xs font-semibold text-amber-800 dark:text-amber-300"
                  >
                    {admissions.verdictHeadline}
                  </span>
                </div>

                {/* Rule-driven component breakdown */}
                <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                  {admissions.components.map((comp) => (
                    <div key={comp.key} className="space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {comp.label}
                        </span>
                        <span
                          data-testid={`admissions-comp-${comp.key}`}
                          className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white"
                        >
                          {comp.included
                            ? `${comp.earned.toFixed(1)} / ${comp.max}`
                            : 'Not weighted'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{comp.detail}</p>
                    </div>
                  ))}
                </div>

                {/* Separate Eligibility Checks */}
                <div className="mt-4 border-t border-slate-200 pt-3.5 text-xs dark:border-slate-800">
                  <p className="mb-2 font-semibold text-slate-800 dark:text-slate-200">
                    Eligibility Checks (separate from weighted score)
                  </p>
                  <div className="space-y-2">
                    {admissions.eligibilityChecks.map((chk) => (
                      <div key={chk.id} className="flex items-start gap-2">
                        {chk.passed ? (
                          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 dark:text-slate-100">
                            {chk.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{chk.note}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-amber-200/90 bg-amber-50/70 p-3 text-[11px] leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-100">
                  <p className="font-semibold">Rule: {admissions.formulaDescription}</p>
                  <p className="mt-1">{admissions.verdictNote}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onJumpToRegister}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#084C37] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                Build my {admissions.rule.university} study plan
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
