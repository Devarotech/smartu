import React, { useEffect, useRef, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Headphones,
  Lock,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Swords,
  Timer,
  XCircle,
} from 'lucide-react';
import { auth, googleAuthProvider } from '../lib/firebase';
import { apiFetch, setAuthToken } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { PWAInstallButton } from '../hooks/usePWAInstall';
import { MathFormulaText } from './MathFormulaText';
import heroStudyImg from '../assets/images/hero_nigerian_study_1797525906937.jpg';
import cbtHallImg from '../assets/images/cbt_exam_hall_1797525908765.jpg';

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

const WASSCE_GRADES = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6'];

const SAMPLE_HIGH_YIELD_TOPICS = [
  { index: '01', topic: 'Kinematics & Motion Graphs', subject: 'Physics', freq: 92, readiness: 'Priority' },
  { index: '02', topic: 'Base-10 Logarithms & Indices', subject: 'Mathematics', freq: 88, readiness: 'Developing' },
  { index: '03', topic: 'Proximity Concord & Oral Stress', subject: 'Use of English', freq: 95, readiness: 'Strong' },
  { index: '04', topic: 'Stoichiometry & Mole Concept', subject: 'Chemistry', freq: 84, readiness: 'Priority' },
];

interface SampleQuestion {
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

interface AuthOnboardingProps {
  pendingDuelCode?: string | null;
  onAuthenticated: (payload: {
    user: { id: number; email: string; firstName: string; role: string };
    profile: any;
    justRegistered?: boolean;
  }) => void;
}

export const AuthOnboarding: React.FC<AuthOnboardingProps> = ({
  pendingDuelCode,
  onAuthenticated,
}) => {
  const { theme, toggleTheme } = useUiPreferences();
  const authSectionRef = useRef<HTMLElement | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [cbtImgFailed, setCbtImgFailed] = useState(false);

  // Interactive landing sample quiz state (15 questions, mixed or per-subject)
  const [sampleQuestions, setSampleQuestions] = useState<SampleQuestion[]>([]);
  const [sampleSubject, setSampleSubject] = useState<string>('All');
  const [loadingSample, setLoadingSample] = useState<boolean>(false);
  const [totalBankCount, setTotalBankCount] = useState<number>(17689);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [sampleAnswers, setSampleAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    setLoadingSample(true);
    const qs =
      sampleSubject && sampleSubject !== 'All'
        ? `?subject=${encodeURIComponent(sampleSubject)}`
        : '';
    fetch(`/api/public/sample-questions${qs}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setSampleQuestions(data.questions);
          setSampleIdx(0);
          setSampleAnswers({});
        }
        if (typeof data.totalPublished === 'number' && data.totalPublished > 0) {
          setTotalBankCount(data.totalPublished);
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

  const [mode, setMode] = useState<'register' | 'login'>(pendingDuelCode ? 'login' : 'register');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [exams, setExams] = useState<string[]>(['UTME']);
  const [subjects, setSubjects] = useState<string[]>([
    'Use of English',
    'Mathematics',
    'Physics',
    'Chemistry',
  ]);
  const [utmeTarget, setUtmeTarget] = useState(300);
  const [wassceTargets, setWassceTargets] = useState<Record<string, string>>(
    Object.fromEntries(AVAILABLE_SUBJECTS.map((s) => [s, 'C6']))
  );
  const [utmeDate, setUtmeDate] = useState('2027-04-24');
  const [wassceDate, setWassceDate] = useState('2027-05-18');
  const [dailyMinutes, setDailyMinutes] = useState(20);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const jumpToAuth = (targetMode: 'register' | 'login') => {
    setMode(targetMode);
    setError(null);
    authSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleExam = (exam: string) => {
    setExams((prev) => {
      const next = prev.includes(exam) ? prev.filter((e) => e !== exam) : [...prev, exam];
      if (next.length === 0) return prev;
      if (next.includes('UTME') && !subjects.includes('Use of English')) {
        setSubjects((s) => ['Use of English', ...s]);
      }
      return next;
    });
  };

  const toggleSubject = (subject: string) => {
    if (subject === 'Use of English' && exams.includes('UTME')) return;
    setSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (subjects.length === 0) {
      setError('Select at least one subject to practise.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          firstName,
          email,
          password,
          exams,
          subjects,
          utmeTarget,
          wassceTargets,
          examDates: {
            utme: exams.includes('UTME') ? utmeDate : undefined,
            wassce: exams.includes('WASSCE') ? wassceDate : undefined,
          },
          dailyMinutes,
          timezone: 'Africa/Lagos',
        }),
      });
      setAuthToken(res.token);
      onAuthenticated({ user: res.user, profile: res.profile, justRegistered: true });
    } catch (err: any) {
      setError(err.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      onAuthenticated({ user: res.user, profile: res.profile, justRegistered: false });
    } catch (err: any) {
      setError(err.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'SmartYou2026!' }),
      });
      setAuthToken(res.token);
      onAuthenticated({ user: res.user, profile: res.profile, justRegistered: false });
    } catch (err: any) {
      setError(err.message || 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      setAuthToken(idToken);
      const me = await apiFetch('/api/auth/me');
      onAuthenticated({
        user: me.user,
        profile: me.profile,
        justRegistered: !me.profile?.onboardingCompleted,
      });
    } catch (err: any) {
      setError(
        err?.code === 'auth/popup-closed-by-user'
          ? 'Google sign-in popup was closed before completing.'
          : err.message || 'Google sign-in failed. You can sign in with email and password below.'
      );
    } finally {
      setLoading(false);
    }
  };

  const activeSample = sampleQuestions[sampleIdx] || null;
  const activeSamplePick = activeSample ? sampleAnswers[activeSample.id] : undefined;
  const sampleCorrectCount = sampleQuestions.filter(
    (q) => sampleAnswers[q.id] && sampleAnswers[q.id] === q.correctOption
  ).length;
  const sampleAnsweredCount = Object.keys(sampleAnswers).length;

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract: Wordmark | 4 single-line links | 1 Primary CTA */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 dark:text-white"
          >
            SmartYou
          </a>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a href="#try-sample" className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Try sample
            </a>
            <a href="#how-it-works" className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              How it works
            </a>
            <a href="#proof" className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Pilot proof
            </a>
            <a
              href="#auth-portal"
              onClick={(e) => {
                e.preventDefault();
                jumpToAuth('login');
              }}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Sign in
            </a>
          </nav>

          <button
            type="button"
            onClick={() => jumpToAuth('register')}
            className="min-h-[40px] rounded-lg bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09593F] transition-colors whitespace-nowrap shrink-0"
          >
            Create account
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Contextual Banner when visiting a shared 1v1 Duel invite link */}
        {pendingDuelCode && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-4 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100">
            <div className="flex items-center gap-3">
              <Swords className="h-5 w-5 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
              <p>
                You were invited to 1v1 Subject Duel{' '}
                <strong className="font-mono tracking-wider">{pendingDuelCode}</strong>. Sign in or
                create a free account to jump straight into the match.
              </p>
            </div>
            <button
              type="button"
              onClick={() => jumpToAuth('login')}
              className="min-h-[40px] rounded-lg bg-[#0B6E4F] px-4 text-xs font-semibold text-white hover:bg-[#09593F] whitespace-nowrap"
            >
              Sign in to join duel
            </button>
          </div>
        )}

        {/* 1. HERO SPLIT SECTION (1440px full presence, balanced 2-column stretch) */}
        <section className="grid grid-cols-1 gap-8 py-10 lg:grid-cols-12 lg:items-stretch lg:py-16">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-semibold text-[#0B6E4F] dark:text-emerald-400">
              WASSCE &amp; JAMB UTME Adaptive Study Platform
            </p>
            <h1 className="text-[clamp(2.25rem,4.2vw,3.5rem)] font-bold tracking-tight text-slate-950 leading-[1.08] max-w-xl text-balance dark:text-white">
              Pass WAEC and JAMB at your first sitting.
            </h1>
            <p className="max-w-xl text-base sm:text-lg text-slate-600 leading-relaxed dark:text-slate-300">
              Static past-question apps let you memorise answers without fixing the mistake behind
              them. SmartYou pinpoints the exact step you missed, explains it in plain Nigerian
              English, and retests you on a fresh question days later until it sticks.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => jumpToAuth('register')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-6 py-3 text-sm font-semibold text-white hover:bg-[#09593F] transition-colors whitespace-nowrap"
              >
                Start free student account
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#try-sample"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Try 15 questions first
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span>17 Verified Subjects</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalBankCount.toLocaleString()}+ Verified Questions</span>
              <span aria-hidden="true">·</span>
              <span>Full 180-Q JAMB CBT</span>
              <span aria-hidden="true">·</span>
              <span>Photo Question Solver</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[320px] lg:min-h-[440px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
              {!heroImgFailed ? (
                <img
                  src={heroStudyImg}
                  alt="Two Nigerian secondary-school students studying physics equations together in a sunlit Lagos library"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-800 p-8 text-center text-white">
                  <div className="space-y-2">
                    <BookOpen className="mx-auto h-10 w-10 text-emerald-400" />
                    <p className="text-sm font-semibold">SmartYou WAEC &amp; JAMB Adaptive Study</p>
                  </div>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-6 pt-16 text-white">
                <p className="text-xs font-semibold text-emerald-300">
                  Same score, different error — different lesson tomorrow
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-100">
                  Amina picked <strong>C (v × t)</strong> and gets a velocity-time average-speed
                  analogy. Chidi picked <strong>D (½at)</strong> and practises squaring time first.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. FULL-WIDTH 4-COLUMN QUANTITATIVE PROOF STRIP */}
        <section
          id="proof"
          aria-label="Measured learning outcomes"
          className="grid grid-cols-2 gap-4 border-y border-slate-200 py-8 lg:grid-cols-4 dark:border-slate-800"
        >
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
              +31 pp
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
              Delayed unseen retention gain
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              SS3 pilot (24 students, Day 1 vs Day 5+ unseen twin questions)
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tabular-nums">
              −64%
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
              Fewer repeated step mistakes
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Diagnosed per wrong option with targeted spaced-repetition cards
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tabular-nums">
              {totalBankCount.toLocaleString()}+
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
              Verified questions (1,000+ per subject)
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              All 17 Science, Commercial &amp; Arts subjects with option-level diagnostics
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tabular-nums">
              100%
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
              Zero-data offline study packs
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Save subjects to your phone and sync answers cleanly later
            </p>
          </div>
        </section>

        {/* 2.5 INTERACTIVE TRY-BEFORE-SIGNUP 15-QUESTION SAMPLE QUIZ */}
        {activeSample && (
          <section id="try-sample" className="scroll-mt-20 py-14">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                    Try 15 real questions right now — no sign-up required
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                    Test {sampleQuestions.length} verified questions and see SmartYou diagnose every choice
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={sampleSubject}
                    onChange={(e) => setSampleSubject(e.target.value)}
                    aria-label="Choose subject for 15-question preview"
                    className="min-h-[40px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="All">Mixed (15 subjects)</option>
                    {AVAILABLE_SUBJECTS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj} (15 Q)
                      </option>
                    ))}
                  </select>
                  <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                    Score: {sampleCorrectCount}/{sampleAnsweredCount}
                  </span>
                  {sampleAnsweredCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSampleAnswers({});
                        setSampleIdx(0);
                      }}
                      title="Reset 15-question preview"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* Compact 1–15 Question Palette */}
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="15 sample questions">
                {sampleQuestions.map((q, idx) => {
                  const picked = sampleAnswers[q.id];
                  const isCorrect = picked && picked === q.correctOption;
                  const isWrong = picked && picked !== q.correctOption;
                  const active = idx === sampleIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      title={`Question ${idx + 1}: ${q.subject} — ${q.topic}`}
                      onClick={() => setSampleIdx(idx)}
                      className={`min-h-[36px] min-w-[36px] rounded-lg border px-2 font-mono text-xs font-bold tabular-nums transition-colors ${
                        active
                          ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                          : isCorrect
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : isWrong
                              ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {loadingSample ? (
                <div className="h-44 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          Q{sampleIdx + 1}/{sampleQuestions.length}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                          {activeSample.exam}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{activeSample.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeSample.topic}</span>
                      </div>
                    </div>
                    <p className="text-base sm:text-lg font-semibold leading-relaxed text-slate-950 dark:text-white">
                      <MathFormulaText text={activeSample.stem} />
                    </p>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                        const text = activeSample.options[opt];
                        if (!text) return null;
                        const chosen = activeSamplePick === opt;
                        const isCorrectOpt = opt === activeSample.correctOption;
                        const revealed = Boolean(activeSamplePick);

                        let btnStyle =
                          'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-[#0B6E4F] hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:hover:border-emerald-500';
                        if (revealed && isCorrectOpt) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100';
                        } else if (revealed && chosen && !isCorrectOpt) {
                          btnStyle =
                            'border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-100';
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setSampleAnswers((prev) => ({ ...prev, [activeSample.id]: opt }))
                            }
                            className={`flex min-h-[52px] items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-colors ${btnStyle}`}
                          >
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/25 font-mono text-xs font-bold">
                              {opt}
                            </span>
                            <span className="leading-snug">
                              <MathFormulaText text={text} />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={sampleIdx === 0}
                        onClick={() => setSampleIdx((i) => Math.max(0, i - 1))}
                        className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={sampleIdx >= sampleQuestions.length - 1}
                        onClick={() =>
                          setSampleIdx((i) => Math.min(sampleQuestions.length - 1, i + 1))
                        }
                        className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
                      >
                        Next question
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    {!activeSamplePick ? (
                      <div className="flex h-full flex-col justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-800/40">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          Pick an option (A–D) to see SmartYou&apos;s 5-part diagnosis
                        </p>
                        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed dark:text-slate-400">
                          Even if you choose a wrong answer on purpose, you&apos;ll see why that
                          specific distractor traps students—plus the exam cue and worked steps.
                        </p>
                      </div>
                    ) : (
                      <div className="sy-enter space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-5 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800/70">
                        <div className="flex items-center gap-2 font-bold text-sm">
                          {activeSamplePick === activeSample.correctOption ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-emerald-800 dark:text-emerald-300">
                                Correct — Option {activeSample.correctOption}
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                              <span className="text-rose-800 dark:text-rose-300">
                                You picked {activeSamplePick} · Correct answer is {activeSample.correctOption}
                              </span>
                            </>
                          )}
                        </div>

                        {activeSample.optionExplanations?.[activeSamplePick] && (
                          <p className="text-slate-800 dark:text-slate-200">
                            <strong>Why option {activeSamplePick}:</strong>{' '}
                            <MathFormulaText text={activeSample.optionExplanations[activeSamplePick]} />
                          </p>
                        )}
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong>Worked solution:</strong>{' '}
                          <MathFormulaText text={activeSample.workedSolution} />
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong>Exam cue:</strong>{' '}
                          <MathFormulaText text={activeSample.examCue} />
                        </p>
                        {activeSample.nigerianAnalogy && (
                          <p className="text-slate-700 dark:text-slate-300">
                            <strong>Everyday picture:</strong> {activeSample.nigerianAnalogy}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                          {sampleIdx < sampleQuestions.length - 1 ? (
                            <button
                              type="button"
                              onClick={() => setSampleIdx((i) => i + 1)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3.5 text-xs font-semibold text-white hover:bg-[#09593F]"
                            >
                              Next question ({sampleIdx + 2}/{sampleQuestions.length})
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => jumpToAuth('register')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3.5 text-xs font-semibold text-white hover:bg-[#09593F]"
                            >
                              Unlock all {totalBankCount.toLocaleString()} questions free
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            Score: {sampleCorrectCount}/{sampleAnsweredCount}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {sampleAnsweredCount === sampleQuestions.length && sampleQuestions.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 p-4">
                  <div className="text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
                    <strong>
                      15-question trial complete: {sampleCorrectCount}/{sampleQuestions.length} correct!
                    </strong>{' '}
                    Create a free student account to save your strengths, fix missed topics with
                    flashcards, and unlock full 180-question JAMB CBT mocks.
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToAuth('register')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-4 text-xs font-semibold text-white hover:bg-[#09593F] whitespace-nowrap"
                  >
                    Create free account
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. ASYMMETRIC BENTO CAPABILITIES (WHY SMARTYOU BEATS STATIC QUESTION BANKS) */}
        <section id="how-it-works" className="py-10 sm:py-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              Built to beat static past-question apps
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance dark:text-white">
              Everything Nigerian candidates rely on — upgraded with real adaptive memory.
            </h2>
          </div>

          <div id="study-tools" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 01: Wide card — Exam Frequency x Personal Readiness */}
            <article className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  01. High-Yield Syllabus Hub × Your Live Readiness
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed dark:text-slate-300">
                  See which WAEC and JAMB topics appear most frequently alongside your own live
                  readiness state, paired with 1-page Study Notes, worked examples, and inline
                  diagrams before you practise.
                </p>
              </div>

              <div className="divide-y divide-slate-100 border-t border-slate-200 pt-2 dark:divide-slate-800 dark:border-slate-800">
                {SAMPLE_HIGH_YIELD_TOPICS.map((row) => (
                  <div key={row.index} className="flex items-center justify-between gap-4 py-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono font-bold text-[#0B6E4F] dark:text-emerald-400">
                          {row.index}
                        </span>
                        <span className="font-semibold text-slate-900 truncate dark:text-slate-100">
                          {row.topic}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full max-w-xs rounded-full bg-slate-100 overflow-hidden dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[#0B6E4F] dark:bg-emerald-500"
                          style={{ width: `${row.freq}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {row.freq}% exam weight
                      </span>
                      <span
                        className={`font-semibold ${
                          row.readiness === 'Priority'
                            ? 'text-red-700 dark:text-rose-400'
                            : row.readiness === 'Developing'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {row.readiness}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            {/* 02: Five-Part Explanation & Mistake Retests */}
            <article className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  02. Option-Specific Diagnosis &amp; Mastery Checks
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed dark:text-slate-300">
                  Every distractor (A, B, C, or D) explains what your chosen answer represents,
                  where the step broke, the worked route, the exam cue, and a Nigerian everyday
                  analogy.
                </p>
              </div>
              <div className="space-y-3 border-t border-slate-100 pt-4 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">Zero cramming illusion:</strong>{' '}
                    Immediate retries never count as mastery; you prove mastery on unseen twin
                    questions across separate days.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">Ask a Question solver:</strong>{' '}
                    Paste any tough textbook problem for a guided 5-part breakdown clearly separated
                    from verified exam keys.
                  </span>
                </div>
              </div>
            </article>

            {/* 03: WordLab, Audio Novels & JAMB Brochure */}
            <article className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  03. WordLab, Audio Novels &amp; Course Checker
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed dark:text-slate-300">
                  Master Use of English and plan your admission in one workspace without ad clutter.
                </p>
              </div>
              <ul className="space-y-3 border-t border-slate-100 pt-4 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">Adaptive WordLab:</strong>{' '}
                    Oral English stress, idioms, antonyms, and Listen &amp; Spell drills that save
                    missed words straight to your flashcards.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">Set-Book Audio Reader:</strong>{' '}
                    Chapter summaries and browser audio read-aloud for JAMB &amp; WAEC novels with
                    zero extra audio downloads.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">
                      JAMB Subject-Combination Checker:
                    </strong>{' '}
                    Cross-check your subjects against Medicine, Computer Science, Law, Engineering,
                    and 14 more courses.
                  </span>
                </li>
              </ul>
            </article>

            {/* 04: Authentic JAMB CBT & WASSCE Theory with Editorial Image */}
            <article className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 grid grid-cols-1 gap-6 sm:grid-cols-12 items-center dark:border-slate-800 dark:bg-slate-900">
              <div className="sm:col-span-7 space-y-3">
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  04. Authentic JAMB CBT &amp; WASSCE Theory Marking
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed dark:text-slate-300">
                  Practise timed 4-subject UTME papers with subject tabs, keyboard keys (
                  <code className="font-mono text-xs">A–D</code>,{' '}
                  <code className="font-mono text-xs">N/P</code>,{' '}
                  <code className="font-mono text-xs">F</code>,{' '}
                  <code className="font-mono text-xs">S</code>), built-in calculator, and honest
                  score ranges.
                </p>
                <div className="flex items-start gap-2.5 pt-1 text-xs text-slate-700 dark:text-slate-300">
                  <Timer className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  <span>
                    WASSCE theory questions award{' '}
                    <strong className="text-slate-900 dark:text-white">M1/A1</strong> method marks
                    and route alternative solutions straight to the Teacher Marking Queue.
                  </span>
                </div>
              </div>
              <div className="sm:col-span-5">
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                  {!cbtImgFailed ? (
                    <img
                      src={cbtHallImg}
                      alt="Bright Nigerian school computer lab arranged for JAMB CBT mock examination practice"
                      referrerPolicy="no-referrer"
                      onError={() => setCbtImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      JAMB CBT Exam Hall
                    </div>
                  )}
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* 4. STUDENT REGISTRATION & RETURNING LOGIN PORTAL */}
        <section
          id="auth-portal"
          ref={authSectionRef}
          className="scroll-mt-20 border-t border-slate-200 py-14 dark:border-slate-800"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Left column: Account guide + instant demo switcher */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                  Student &amp; Teacher Access
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance dark:text-white">
                  Create your study profile or sign right back in.
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed dark:text-slate-300">
                  New students start with a short, pressure-free first check across their chosen
                  subjects. Returning students land straight on their personalised daily briefing
                  with persistent cookie sign-in across refreshes.
                </p>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-5 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <p>
                  <strong className="text-slate-900 dark:text-white">Your data stays yours:</strong>{' '}
                  Sign out cleanly on shared school computers — local offline caches wipe
                  automatically on logout.
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-white">Low-data friendly:</strong>{' '}
                  Download your subjects as offline packs and sync completed answers when network
                  returns.
                </p>
              </div>

              {/* Instant Reproducible Proof & Teacher Demo Accounts */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Or explore with a ready-made account
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Compare Amina vs Chidi (same score, different errors) or sign in as Mrs. Adeyemi
                    to test the Teacher Marking Queue.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('amina@smartyou.ng')}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-left text-xs font-semibold text-slate-900 hover:bg-emerald-50 hover:border-emerald-300 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-950/40"
                  >
                    Sign in as Amina
                    <span className="block font-normal text-slate-600 dark:text-slate-400">
                      Picked C (v × t) in Physics
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('chidi@smartyou.ng')}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-left text-xs font-semibold text-slate-900 hover:bg-emerald-50 hover:border-emerald-300 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-950/40"
                  >
                    Sign in as Chidi
                    <span className="block font-normal text-slate-600 dark:text-slate-400">
                      Picked D (½at, forgot t²)
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('teacher@smartyou.ng')}
                    className="sm:col-span-2 min-h-[44px] rounded-xl border border-emerald-300 bg-emerald-50/70 px-3.5 py-2 text-left text-xs font-semibold text-emerald-950 hover:bg-emerald-100/70 transition-colors dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
                  >
                    Sign in as Teacher (Mrs. Adeyemi)
                    <span className="block font-normal text-emerald-800 dark:text-emerald-300">
                      WASSCE Theory Marking Queue, Class Misconceptions &amp; STEM Generator
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right column: Registration + Login Form Card */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError(null);
                      }}
                      className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                        mode === 'register'
                          ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-900 dark:text-white'
                          : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      Register as student
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError(null);
                      }}
                      className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                        mode === 'login'
                          ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-900 dark:text-white'
                          : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      Log in
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleSignIn}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    Continue with Google
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
                  >
                    {error}
                  </div>
                )}

                {mode === 'login' ? (
                  <form onSubmit={handleLogin} className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                      >
                        Email address
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@school.ng"
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                      >
                        Password
                      </label>
                      <input
                        id="login-password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
                    >
                      {loading ? 'Signing in...' : 'Sign in to my study plan'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <p className="text-center text-xs text-slate-600 dark:text-slate-400 pt-1">
                      New to SmartYou?{' '}
                      <button
                        type="button"
                        onClick={() => setMode('register')}
                        className="font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
                      >
                        Create a free student account
                      </button>
                    </p>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="mt-6 space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="reg-name"
                          className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                        >
                          First name (what we should call you)
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          required
                          autoComplete="given-name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="e.g. Tunde or Amina"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reg-email"
                          className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                        >
                          Email address
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="student@school.ng"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                      >
                        Password (minimum 6 characters)
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a private password"
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>

                    {/* Exams */}
                    <div>
                      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                        Which exam(s) are you preparing for?
                      </span>
                      <div className="mt-2 grid grid-cols-2 gap-3">
                        {(['UTME', 'WASSCE'] as const).map((ex) => {
                          const active = exams.includes(ex);
                          return (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => toggleExam(ex)}
                              className={`min-h-[44px] flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                                active
                                  ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              <span>{ex === 'UTME' ? 'JAMB UTME' : 'WAEC WASSCE'}</span>
                              {active && <Check className="h-4 w-4" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subjects — all 17 covered subjects */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                          Subjects ({subjects.length} selected · 17 available)
                        </span>
                        {exams.includes('UTME') && (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Use of English is compulsory for UTME
                          </span>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {AVAILABLE_SUBJECTS.map((subj) => {
                          const locked = subj === 'Use of English' && exams.includes('UTME');
                          const selected = subjects.includes(subj);
                          return (
                            <button
                              key={subj}
                              type="button"
                              onClick={() => toggleSubject(subj)}
                              disabled={locked}
                              className={`min-h-[44px] flex items-center justify-between rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors ${
                                selected
                                  ? 'border-[#0B6E4F] bg-emerald-50 text-slate-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100'
                                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              <span className="truncate">{subj}</span>
                              {locked ? (
                                <Lock
                                  className="h-3.5 w-3.5 shrink-0 text-[#0B6E4F] dark:text-emerald-400"
                                  aria-label="Compulsory"
                                />
                              ) : selected ? (
                                <Check className="h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Targets & Dates & Daily Minutes */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      {exams.includes('UTME') && (
                        <div>
                          <label
                            htmlFor="utme-target"
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            UTME target (out of 400)
                          </label>
                          <input
                            id="utme-target"
                            type="number"
                            min={160}
                            max={400}
                            step={5}
                            value={utmeTarget}
                            onChange={(e) => setUtmeTarget(Number(e.target.value))}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </div>
                      )}
                      {exams.includes('UTME') && (
                        <div>
                          <label
                            htmlFor="utme-date"
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            UTME exam date
                          </label>
                          <input
                            id="utme-date"
                            type="date"
                            value={utmeDate}
                            onChange={(e) => setUtmeDate(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </div>
                      )}
                      {exams.includes('WASSCE') && (
                        <div>
                          <label
                            htmlFor="wassce-date"
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            WASSCE exam date
                          </label>
                          <input
                            id="wassce-date"
                            type="date"
                            value={wassceDate}
                            onChange={(e) => setWassceDate(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </div>
                      )}
                      <div>
                        <label
                          htmlFor="daily-minutes"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Daily study minutes
                        </label>
                        <select
                          id="daily-minutes"
                          value={dailyMinutes}
                          onChange={(e) => setDailyMinutes(Number(e.target.value))}
                          className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        >
                          <option value={15}>15 minutes / day</option>
                          <option value={20}>20 minutes / day</option>
                          <option value={30}>30 minutes / day</option>
                          <option value={45}>45 minutes / day</option>
                          <option value={60}>60 minutes / day</option>
                        </select>
                      </div>
                    </div>

                    {exams.includes('WASSCE') && subjects.length > 0 && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                        <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                          WASSCE target grade per subject (default credit C6 or better)
                        </span>
                        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                          {subjects.map((subj) => (
                            <div key={subj} className="flex items-center justify-between gap-2 text-xs">
                              <label
                                htmlFor={`grade-${subj}`}
                                className="truncate text-slate-700 dark:text-slate-300"
                              >
                                {subj}
                              </label>
                              <select
                                id={`grade-${subj}`}
                                value={wassceTargets[subj] || 'C6'}
                                onChange={(e) =>
                                  setWassceTargets((prev) => ({ ...prev, [subj]: e.target.value }))
                                }
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              >
                                {WASSCE_GRADES.map((g) => (
                                  <option key={g} value={g}>
                                    {g}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
                    >
                      {loading ? 'Creating your profile...' : 'Create account & begin first check'}
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="text-center text-xs text-slate-600 dark:text-slate-400">
                      Already registered?{' '}
                      <button
                        type="button"
                        onClick={() => setMode('login')}
                        className="font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
                      >
                        Log in with your email and password
                      </button>
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 text-xs text-slate-600 dark:text-slate-400">
          <div className="space-y-1">
            <span className="text-sm font-bold text-slate-950 dark:text-white">SmartYou</span>
            <p>
              WAEC WASSCE &amp; JAMB UTME adaptive tutor · Honest content coverage across 17
              verified subjects.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
              {theme === 'dark' ? 'Light mode' : 'Night mode'}
            </button>
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => jumpToAuth('login')}
              className="font-semibold text-slate-800 hover:text-[#0B6E4F] dark:text-slate-200 dark:hover:text-emerald-400"
            >
              Student sign-in
            </button>
            <button
              type="button"
              onClick={() => jumpToAuth('register')}
              className="font-semibold text-slate-800 hover:text-[#0B6E4F] dark:text-slate-200 dark:hover:text-emerald-400"
            >
              Register free
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
