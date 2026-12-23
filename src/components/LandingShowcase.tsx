import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  FileEdit,
  FlaskConical,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { resolveApiUrl } from '../lib/api';
import { MathFormulaText } from './MathFormulaText';
import { ReadAloudButton } from './ReadAloudButton';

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
    type: 'WASSCE Paper 1 · Formal Letter',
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
        rule: 'Avoid contractions in WAEC formal letters (-½ mark per error)',
      },
    ],
    examinerNote:
      'Strong two-address layout and clear three-point body paragraphs. Replacing informal verbs and uncountable-noun slips immediately lifts Mechanical Accuracy from 7/10 to 9/10.',
  },
  {
    id: 'argumentative',
    type: 'WASSCE Paper 1 · Argumentative Essay',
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

interface CutoffPreset {
  id: string;
  university: string;
  course: string;
  meritCutoff: number;
  catchmentCutoff: number;
  formulaNote: string;
}

const CUTOFF_PRESETS: CutoffPreset[] = [
  {
    id: 'unilag-med',
    university: 'UNILAG',
    course: 'Medicine & Surgery',
    meritCutoff: 84.5,
    catchmentCutoff: 80.2,
    formulaNote: 'UTME (50%) + 5 O’Level Grades (20%) + Post-UTME Est. (30%)',
  },
  {
    id: 'unilag-cs',
    university: 'UNILAG',
    course: 'Computer Science',
    meritCutoff: 77.4,
    catchmentCutoff: 73.1,
    formulaNote: 'UTME (50%) + 5 O’Level Grades (20%) + Post-UTME Est. (30%)',
  },
  {
    id: 'ui-law',
    university: 'UI Ibadan',
    course: 'Law',
    meritCutoff: 73.8,
    catchmentCutoff: 70.5,
    formulaNote: 'UTME (50%) + Post-UTME Screening Est. (50%)',
  },
  {
    id: 'oau-eng',
    university: 'OAU Ife',
    course: 'Computer Engineering',
    meritCutoff: 74.2,
    catchmentCutoff: 70.0,
    formulaNote: 'UTME (50%) + 5 O’Level Grades (10%) + Post-UTME Est. (40%)',
  },
  {
    id: 'unn-pharm',
    university: 'UNN Nsukka',
    course: 'Pharmacy',
    meritCutoff: 75.5,
    catchmentCutoff: 72.0,
    formulaNote: 'UTME (60%) + 5 O’Level Sitting Grades (40%)',
  },
];

const OLEVEL_PROFILES = [
  { id: '5a1', label: '5 × A1', pct20: 20.0, postUtmeEst: 26.5 },
  { id: '3a1-2b2', label: '3 A1 · 2 B2', pct20: 18.4, postUtmeEst: 24.5 },
  { id: '5b3', label: '5 × B3', pct20: 16.0, postUtmeEst: 22.5 },
  { id: '3b3-2c4', label: '3 B3 · 2 C4', pct20: 14.8, postUtmeEst: 20.5 },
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

  // Tab 1: Live 15-question diagnostic
  const [sampleQuestions, setSampleQuestions] = useState<SampleQuestion[]>([]);
  const [sampleSubject, setSampleSubject] = useState<string>('All');
  const [loadingSample, setLoadingSample] = useState<boolean>(false);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [sampleAnswers, setSampleAnswers] = useState<Record<string, string>>({});
  const [showAllOptions, setShowAllOptions] = useState(false);

  // Tab 2: WAEC COEMA Essay preview
  const [essayId, setEssayId] = useState<string>('formal-letter');
  const [showA1Rewrite, setShowA1Rewrite] = useState<boolean>(true);

  // Tab 3: Interactive Vernier Caliper Practical Lab
  const [caliperMm, setCaliperMm] = useState<number>(24.7); // 2.47 cm
  const [zeroErrorMm, setZeroErrorMm] = useState<number>(0.3); // +0.03 cm
  const [caliperQuizAnswer, setCaliperQuizAnswer] = useState<string | null>(null);

  // Tab 4: JAMB + WAEC Cutoff calculator
  const [presetId, setPresetId] = useState<string>('unilag-cs');
  const [utmeScore, setUtmeScore] = useState<number>(296);
  const [olevelId, setOlevelId] = useState<string>('3a1-2b2');

  useEffect(() => {
    let cancelled = false;
    setLoadingSample(true);
    const qs =
      sampleSubject && sampleSubject !== 'All'
        ? `?subject=${encodeURIComponent(sampleSubject)}`
        : '';
    fetch(resolveApiUrl(`/api/public/sample-questions${qs}`))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setSampleQuestions(data.questions);
          setSampleIdx(0);
          setSampleAnswers({});
          setShowAllOptions(false);
        }
        if (typeof data.totalPublished === 'number' && data.totalPublished > 0) {
          onTotalBankCount?.(data.totalPublished);
        }
      })
      .catch(() => {
        // Non-blocking preview fetch
      })
      .finally(() => {
        if (!cancelled) setLoadingSample(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sampleSubject]);

  const activeSample = sampleQuestions[sampleIdx] || null;
  const activeSamplePick = activeSample ? sampleAnswers[activeSample.id] : undefined;
  const sampleCorrectCount = sampleQuestions.filter(
    (q) => sampleAnswers[q.id] && sampleAnswers[q.id] === q.correctOption
  ).length;
  const sampleAnsweredCount = Object.keys(sampleAnswers).length;

  const activeEssay = ESSAY_SAMPLES.find((e) => e.id === essayId) || ESSAY_SAMPLES[0];
  const essayTotal =
    activeEssay.scores.content +
    activeEssay.scores.organisation +
    activeEssay.scores.expression +
    activeEssay.scores.mechanicalAccuracy;

  // Vernier caliper math (cm)
  const observedCm = caliperMm / 10;
  const msrCm = Math.floor(caliperMm) / 10;
  const vernierDivision = Math.round((caliperMm - Math.floor(caliperMm)) * 10);
  const vsrCm = vernierDivision * 0.01;
  const zeroErrorCm = zeroErrorMm / 10;
  const trueReadingCm = Math.max(0, Number((observedCm - zeroErrorCm).toFixed(2)));

  // Cutoff math
  const activePreset = CUTOFF_PRESETS.find((p) => p.id === presetId) || CUTOFF_PRESETS[0];
  const activeOlevel = OLEVEL_PROFILES.find((o) => o.id === olevelId) || OLEVEL_PROFILES[1];
  const utmePart = (utmeScore / 400) * 50;
  const aggregateScore = Number((utmePart + activeOlevel.pct20 + activeOlevel.postUtmeEst).toFixed(1));
  const meritGap = Number((aggregateScore - activePreset.meritCutoff).toFixed(1));
  const meetsMerit = aggregateScore >= activePreset.meritCutoff;
  const meetsCatchment = aggregateScore >= activePreset.catchmentCutoff;

  const TABS: { id: ShowcaseTab; label: string; sub: string; icon: React.ReactNode }[] = [
    {
      id: 'diagnostic',
      label: '9-Part Diagnostic',
      sub: '15 live questions',
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'essay',
      label: 'WAEC COEMA Essay',
      sub: '50-mark rubric',
      icon: <FileEdit className="h-4 w-4" />,
    },
    {
      id: 'practical',
      label: 'Paper 3 Practical Lab',
      sub: 'Live Vernier scale',
      icon: <FlaskConical className="h-4 w-4" />,
    },
    {
      id: 'cutoff',
      label: 'JAMB + WAEC Cutoff',
      sub: 'Merit calculator',
      icon: <Calculator className="h-4 w-4" />,
    },
  ];

  return (
    <section
      id="try-sample"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="mb-9 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="font-display text-sm italic text-[#084C37] dark:text-[#D4AF6A]">
            Interactive workspace preview · zero sign-up required
          </p>
          <h2 className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl dark:text-stone-50">
            Test four examiner-grade study tools right now
          </h2>
          <p className="mt-3 text-sm leading-[1.7] text-stone-600 sm:text-base dark:text-stone-300">
            Switch between live past questions, WAEC 50-mark essay grading, an interactive Physics
            Paper 3 caliper, and a live Nigerian university cutoff calculator before creating an
            account.
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToRegister}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 whitespace-nowrap transition-colors hover:border-[#084C37] hover:text-[#084C37] md:self-auto dark:border-white/15 dark:bg-[#11161B] dark:text-stone-100 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
        >
          Save my progress free
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Architectural 4-Tab Segmented Selector */}
      <div
        role="tablist"
        aria-label="Interactive SmartYou study tools"
        className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-stone-200/90 bg-white p-1.5 lg:grid-cols-4 dark:border-white/[0.08] dark:bg-[#11161B]"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[58px] items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors ${
                isActive
                  ? 'bg-[#084C37] text-white dark:bg-emerald-600'
                  : 'text-stone-700 hover:bg-[#FAF9F6] hover:text-stone-950 dark:text-stone-300 dark:hover:bg-white/[0.04] dark:hover:text-white'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'bg-[#FAF9F6] text-[#084C37] dark:bg-white/[0.06] dark:text-emerald-300'
                }`}
              >
                {tab.icon}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{tab.label}</span>
                <span
                  className={`block truncate text-xs ${
                    isActive ? 'text-emerald-100/90' : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {tab.sub}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LIVE 15-QUESTION 9-PART DIAGNOSTIC */}
      {activeTab === 'diagnostic' && (
        <div className="sy-enter rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.14)] sm:p-8 dark:border-white/[0.08] dark:bg-[#11161B]">
          {/* Top toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              <label htmlFor="landing-subject-select" className="font-semibold text-slate-700 dark:text-slate-200">
                Subject:
              </label>
              <select
                id="landing-subject-select"
                value={sampleSubject}
                onChange={(e) => setSampleSubject(e.target.value)}
                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                Score {sampleCorrectCount}/{sampleAnsweredCount || 0}
              </span>
              {sampleAnsweredCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSampleAnswers({});
                    setSampleIdx(0);
                    setShowAllOptions(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* 1–15 Question Palette */}
          {sampleQuestions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {sampleQuestions.map((q, idx) => {
                const picked = sampleAnswers[q.id];
                const isCurrent = idx === sampleIdx;
                const isCorrect = picked && picked === q.correctOption;
                const isWrong = picked && picked !== q.correctOption;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setSampleIdx(idx);
                      setShowAllOptions(false);
                    }}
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

          {loadingSample || !activeSample ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Loading verified past-paper sample questions…
            </div>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              {/* Left: Question + Options */}
              <div className="lg:col-span-7">
                <div className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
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
                        onClick={() =>
                          setSampleAnswers((prev) => ({ ...prev, [activeSample.id]: opt }))
                        }
                        className={`flex min-h-[48px] w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${btnClass}`}
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 font-mono text-xs font-bold">
                          {opt}
                        </span>
                        <span className="flex-1 leading-relaxed">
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

                <div className="mt-4 flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={sampleIdx === 0}
                    onClick={() => {
                      setSampleIdx((i) => Math.max(0, i - 1));
                      setShowAllOptions(false);
                    }}
                    className="min-h-[40px] rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (sampleIdx < sampleQuestions.length - 1) {
                        setSampleIdx((i) => i + 1);
                        setShowAllOptions(false);
                      } else {
                        onJumpToRegister();
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095c41]"
                  >
                    {sampleIdx < sampleQuestions.length - 1
                      ? 'Next question'
                      : 'Unlock full adaptive plan'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right: 9-Part Examiner Review Panel */}
              <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-5 lg:col-span-5 dark:border-white/[0.08] dark:bg-[#0A0D10]">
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
                        diagnoses the exact distractor you picked and teaches the principle in plain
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
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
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
                      <span className="font-mono text-[11px] text-slate-500">9-Part Review</span>
                    </div>

                    {activeSample.optionExplanations?.[activeSamplePick] && (
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          Why Option {activeSamplePick} {activeSamplePick === activeSample.correctOption ? 'works' : 'is a trap'}
                        </p>
                        <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                          <MathFormulaText
                            text={activeSample.optionExplanations[activeSamplePick]}
                          />
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Worked steps
                      </p>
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

                    {activeSample.examCue && (
                      <div className="flex items-start justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                        <div>
                          <p className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                            Exam-hall cue
                          </p>
                          <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                            {activeSample.examCue}
                          </p>
                        </div>
                      </div>
                    )}

                    {activeSample.optionExplanations &&
                      Object.keys(activeSample.optionExplanations).length > 1 && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setShowAllOptions((v) => !v)}
                            className="text-xs font-semibold text-[#0B6E4F] underline-offset-4 hover:underline dark:text-emerald-400"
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

      {/* TAB 2: WAEC 50-MARK COEMA ESSAY STUDIO PREVIEW */}
      {activeTab === 'essay' && (
        <div className="sy-enter rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.14)] sm:p-8 dark:border-white/[0.08] dark:bg-[#11161B]">
          <div className="flex flex-col gap-3 border-b border-stone-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
            <div>
              <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
                {activeEssay.type}
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                {activeEssay.title}
              </h3>
            </div>
            <div className="flex gap-2">
              {ESSAY_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setEssayId(sample.id)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    essayId === sample.id
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {sample.id === 'formal-letter' ? 'Formal Letter' : 'Argumentative Essay'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Left: Script opening comparison & inline error fixes */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Word count: <strong className="font-mono text-slate-900 tabular-nums dark:text-white">{activeEssay.wordCount}</strong> / 450 recommended
                </span>
                <button
                  type="button"
                  onClick={() => setShowA1Rewrite((v) => !v)}
                  className="text-xs font-semibold text-[#0B6E4F] underline-offset-4 hover:underline dark:text-emerald-400"
                >
                  {showA1Rewrite ? 'View student original opening' : 'Compare with A1 examiner opening'}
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
                        <span className="font-mono font-semibold text-[#0B6E4F] dark:text-emerald-400">
                          {item.right}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600 dark:text-slate-400">{item.rule}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: 50-Mark COEMA Scorecard */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F7F8F6] p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950">
              <div>
                <div className="flex items-baseline justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                      Official WAEC COEMA Rubric
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                      {activeEssay.grade}
                    </p>
                  </div>
                  <span className="font-mono text-2xl font-bold text-[#0B6E4F] tabular-nums dark:text-emerald-400">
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
                          className="h-full rounded-full bg-[#0B6E4F] transition-all dark:bg-emerald-500"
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
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#095c41]"
              >
                Grade your own WAEC essay free
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE PAPER 3 PRACTICAL LAB (VERNIER CALIPER) */}
      {activeTab === 'practical' && (
        <div className="sy-enter rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.14)] sm:p-8 dark:border-white/[0.08] dark:bg-[#11161B]">
          <div className="flex flex-col gap-3 border-b border-stone-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
            <div>
              <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
                WASSCE Physics Paper 3 · Interactive Bench Simulator
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                Slide the Vernier Caliper jaw &amp; verify zero-error correction
              </h3>
            </div>
            <div className="flex items-center gap-2 text-xs">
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
                  className={`min-h-[34px] rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                    zeroErrorMm === opt.val
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Left: Interactive SVG Caliper Scale + Slider */}
            <div className="space-y-5 lg:col-span-7">
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 dark:border-slate-800 dark:bg-slate-950">
                <svg
                  viewBox="0 0 560 156"
                  className="h-auto w-full min-w-[440px]"
                  role="img"
                  aria-label={`Vernier caliper reading ${observedCm.toFixed(2)} centimetres`}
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
                    const vernierOriginX = 35 + caliperMm * 9.5;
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
                          const isCoincident = v === vernierDivision;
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
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <label
                    htmlFor="caliper-slider"
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                    Slide movable jaw to measure cylinder diameter
                  </label>
                  <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                    {observedCm.toFixed(2)} cm observed
                  </span>
                </div>
                <input
                  id="caliper-slider"
                  type="range"
                  min={4.0}
                  max={41.0}
                  step={0.1}
                  value={caliperMm}
                  onChange={(e) => {
                    setCaliperMm(Number(e.target.value));
                    setCaliperQuizAnswer(null);
                  }}
                  className="h-2 w-full cursor-pointer accent-[#0B6E4F]"
                />
              </div>
            </div>

            {/* Right: Step-by-step Examiner Calculation */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F7F8F6] p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950">
              <div className="space-y-3 text-xs">
                <p className="font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  Live WAEC Examiner Marking Steps
                </p>
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Main Scale Reading (MSR)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {msrCm.toFixed(1)} cm
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    Coincident Vernier ({vernierDivision} × 0.01 cm)
                  </span>
                  <span className="font-mono font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                    +{vsrCm.toFixed(2)} cm
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Observed Reading</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {observedCm.toFixed(2)} cm
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    Zero Error Adjustment ({zeroErrorCm >= 0 ? 'subtract' : 'add'})
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {zeroErrorCm >= 0 ? `−${zeroErrorCm.toFixed(2)}` : `+${Math.abs(zeroErrorCm).toFixed(2)}`} cm
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 text-sm">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    True Corrected Diameter
                  </span>
                  <span className="font-mono text-lg font-bold text-[#0B6E4F] tabular-nums dark:text-emerald-400">
                    {trueReadingCm.toFixed(2)} cm
                  </span>
                </div>

                {/* Quick 1-tap practical check */}
                <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Quick WAEC Paper 3 Trap Check:
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    When a caliper has a <strong>positive</strong> zero error (+0.03 cm), you must:
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCaliperQuizAnswer('subtract')}
                      className={`flex-1 rounded-md border py-1.5 font-semibold transition-colors ${
                        caliperQuizAnswer === 'subtract'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:text-slate-200'
                      }`}
                    >
                      Subtract 0.03 cm
                    </button>
                    <button
                      type="button"
                      onClick={() => setCaliperQuizAnswer('add')}
                      className={`flex-1 rounded-md border py-1.5 font-semibold transition-colors ${
                        caliperQuizAnswer === 'add'
                          ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:text-slate-200'
                      }`}
                    >
                      Add 0.03 cm
                    </button>
                  </div>
                  {caliperQuizAnswer && (
                    <p
                      className={`mt-2 text-[11px] font-medium ${
                        caliperQuizAnswer === 'subtract'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {caliperQuizAnswer === 'subtract'
                        ? 'Spot on! Positive zero error means the jaw starts ahead of zero, so subtract it from every observed reading.'
                        : 'Careful — positive zero error already inflates the reading, so you must SUBTRACT it (True = Observed − Zero Error).'}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onJumpToRegister}
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#095c41]"
              >
                Explore all 6 Physics, Chem &amp; Bio Paper 3 Labs
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LIVE JAMB + WAEC CUTOFF CALCULATOR */}
      {activeTab === 'cutoff' && (
        <div className="sy-enter rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.14)] sm:p-8 dark:border-white/[0.08] dark:bg-[#11161B]">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left controls */}
            <div className="space-y-5 lg:col-span-7">
              <div>
                <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
                  Nigerian admissions benchmark
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                  Check your live JAMB + WAEC merit readiness
                </h3>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Target University &amp; Course
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CUTOFF_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPresetId(p.id)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                        presetId === p.id
                          ? 'border-[#0B6E4F] bg-emerald-50/70 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                      }`}
                    >
                      <span className="block font-semibold">
                        {p.university} · {p.course}
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Merit benchmark: {p.meritCutoff}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <label htmlFor="cutoff-utme" className="font-semibold text-slate-700 dark:text-slate-200">
                    Projected JAMB UTME Score
                  </label>
                  <span className="font-mono text-base font-bold text-[#0B6E4F] tabular-nums dark:text-emerald-400">
                    {utmeScore} / 400
                  </span>
                </div>
                <input
                  id="cutoff-utme"
                  type="range"
                  min={180}
                  max={360}
                  step={2}
                  value={utmeScore}
                  onChange={(e) => setUtmeScore(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#0B6E4F]"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  5 Core WAEC O’Level Grades (One Sitting)
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {OLEVEL_PROFILES.map((prof) => (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => setOlevelId(prof.id)}
                      className={`min-h-[40px] rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        olevelId === prof.id
                          ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {prof.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right projection card */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F7F8F6] p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  {activePreset.university} · {activePreset.course}
                </p>

                <div className="mt-3 flex items-baseline gap-3">
                  <span className="font-mono text-4xl font-bold text-slate-900 tabular-nums dark:text-white">
                    {aggregateScore}%
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      meetsMerit
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : meetsCatchment
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {meetsMerit
                      ? `Above Merit (+${meritGap.toFixed(1)} pts)`
                      : meetsCatchment
                        ? `Within Catchment (${Math.abs(meritGap).toFixed(1)} pts to Merit)`
                        : `${Math.abs(meritGap).toFixed(1)} pts below Merit`}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">UTME Contribution (50%)</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {utmePart.toFixed(1)} / 50
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">WAEC O’Level Profile (20%)</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {activeOlevel.pct20.toFixed(1)} / 20
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">Post-UTME Estimate (30%)</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {activeOlevel.postUtmeEst.toFixed(1)} / 30
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2.5 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-300">Merit / Catchment Benchmarks</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {activePreset.meritCutoff}% / {activePreset.catchmentCutoff}%
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {activePreset.formulaNote}. Inside SmartYou, compare all 12 Nigerian universities
                  with JAMB subject-combo checks and let your daily study queue target the topics
                  that close this point gap fastest.
                </p>
              </div>

              <button
                type="button"
                onClick={onJumpToRegister}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#095c41]"
              >
                Build my {activePreset.university} study plan
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
