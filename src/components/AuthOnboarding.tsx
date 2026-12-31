import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  FileEdit,
  FlaskConical,
  Headphones,
  Lock,
  Minus,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Swords,
  Timer,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, setAuthToken } from '../lib/api';
import { APP_RELEASE } from '../lib/release';
import { useUiPreferences } from '../lib/uiPreferences';
import { PWAInstallButton } from '../hooks/usePWAInstall';
import { LandingShowcase } from './LandingShowcase';
import { HeroMotionCard } from './HeroMotionCard';
import {
  PENDING_HERO_ATTEMPT_KEY,
  type SavedHeroAttempt,
} from '../engine/landingQuiz';
import studyDeskImg from '../assets/images/smartyou_og_card_1797892584339.jpg';
import practicalLabImg from '../assets/images/luxury_practical_lab_1797954436006.jpg';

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

const HIGH_YIELD_ROWS = [
  {
    index: '01',
    topic: 'Kinematics & Motion Graphs',
    subject: 'Physics',
    frequency: '92%',
    status: 'Priority focus',
  },
  {
    index: '02',
    topic: 'Base-10 Logarithms & Indices',
    subject: 'Mathematics',
    frequency: '88%',
    status: 'Developing',
  },
  {
    index: '03',
    topic: 'Proximity Concord & Oral Stress',
    subject: 'Use of English',
    frequency: '95%',
    status: 'Strong mastery',
  },
  {
    index: '04',
    topic: 'Stoichiometry & Mole Concept',
    subject: 'Chemistry',
    frequency: '84%',
    status: 'Priority focus',
  },
];

const COMPARISON_ROWS: {
  criterion: string;
  smartYou: string;
  typicalApp: string;
}[] = [
  {
    criterion: 'Option-by-option examiner diagnosis',
    smartYou: '9-part review + Nigerian analogy + transfer check',
    typicalApp: 'Static answer key (“Correct: C”)',
  },
  {
    criterion: 'WAEC Paper 1 essay marking',
    smartYou: '50-mark COEMA rubric + line-by-line grammar fixes',
    typicalApp: 'Not supported',
  },
  {
    criterion: 'WAEC Paper 3 practical simulations',
    smartYou: '6 interactive Physics, Chemistry & Biology labs',
    typicalApp: 'Static PDF diagrams only',
  },
  {
    criterion: 'Upload your own school mock or past paper',
    smartYou: 'Paste or photo-scan any question for instant review',
    typicalApp: 'Locked to fixed app bank',
  },
  {
    criterion: 'Source & completeness transparency',
    smartYou: 'Explicit Official / Year Collection / Original labels',
    typicalApp: 'Mixed unlabeled questions',
  },
  {
    criterion: 'Linked comprehension & cloze passages',
    smartYou: 'Split-pane sticky passage reader beside questions',
    typicalApp: 'Endless scrolling up and down',
  },
  {
    criterion: 'Low-data & commute studying',
    smartYou: 'Offline study packs + 5-min hands-free audio drill',
    typicalApp: 'Requires constant mobile data',
  },
  {
    criterion: 'Parent & school accountability',
    smartYou: 'Shareable parent reports + teacher marking queue',
    typicalApp: 'Single raw score percentage',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Does SmartYou work when my mobile data is low or off?',
    a: 'Yes. You can download offline study packs by subject directly to your phone or browser. Practise on the bus, at school, or during network outages, and your mastery scores sync automatically once you reconnect.',
  },
  {
    q: 'How honest are the past-paper years and answer keys?',
    a: 'Every question carries a clear provenance label—Complete Paper, Partial Paper, Year Collection, or Original Practice aligned to the official JAMB/WAEC syllabus. We never stamp an invented historical year on newly authored practice items.',
  },
  {
    q: 'Does it cover WAEC Theory, Essays, and Paper 3 Practicals—not just objectives?',
    a: 'Yes. Alongside 180-question JAMB CBT mocks, WAEC Test of Orals phonetics/stress drills, and 56 printable 1-page syllabus notes, SmartYou includes a dedicated 50-mark WAEC COEMA Essay Studio and 6 interactive Paper 3 Practical Labs across Physics, Chemistry, and Biology.',
  },
  {
    q: 'Can parents or school teachers track a student’s readiness?',
    a: 'Yes. Students can generate a clean, read-only Parent Progress Report showing subject readiness, study consistency, and weak topics. Schools and tutors also have a Teacher & Author workspace for structured marking.',
  },
  {
    q: 'Is it free to create an account and start studying?',
    a: 'Yes. Creating a student account is free and unlocks all 17 WAEC & JAMB subjects, your adaptive diagnostic plan, 9-part examiner explanations, essay studio, practical labs, and offline packs immediately.',
  },
];

const EDITORIAL_TESTIMONIALS = [
  {
    quote:
      'Before SmartYou I kept repeating the same Physics sign errors on past papers. Reviewing why my wrong choice was a trap lifted my timed UTME mock from 238 to 312 in six weeks.',
    name: 'Tobiloba Adewale',
    role: 'SS3 Science Candidate · King’s College Lagos (UNILAG Medicine aspirant)',
  },
  {
    quote:
      'Instead of asking my daughter whether she read every evening, I open her weekly Parent Report on WhatsApp and see her exact minutes, weak Chemistry topics, and mock curve.',
    name: 'Engr. Chikaodi Nwachukwu',
    role: 'Parent of WASSCE & UTME Candidate · Abuja',
  },
  {
    quote:
      'Having formal-letter COEMA grading and interactive titration and optics benches in one platform lets my SS3 class practise Paper 3 apparatus even before laboratory double periods.',
    name: 'Mrs. Folake Adeyemi',
    role: 'Senior Physics & Exam Prep Coordinator · Ikeja, Lagos',
  },
];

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
  const authFormCardRef = useRef<HTMLDivElement | null>(null);
  const firstNameInputRef = useRef<HTMLInputElement | null>(null);
  const loginEmailInputRef = useRef<HTMLInputElement | null>(null);
  const heroCardRef = useRef<HTMLDivElement | null>(null);
  const heroFirstOptionRef = useRef<HTMLButtonElement | null>(null);
  const [labImgFailed, setLabImgFailed] = useState(false);
  const [deskImgFailed, setDeskImgFailed] = useState(false);
  const [totalBankCount, setTotalBankCount] = useState<number>(17689);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [legalSheet, setLegalSheet] = useState<'privacy' | 'terms' | 'support' | null>(null);
  const [savedHeroAttempt, setSavedHeroAttempt] = useState<SavedHeroAttempt | null>(() => {
    try {
      const raw = localStorage.getItem(PENDING_HERO_ATTEMPT_KEY);
      return raw ? (JSON.parse(raw) as SavedHeroAttempt) : null;
    } catch {
      return null;
    }
  });
  const [referralCode, setReferralCode] = useState<string | null>(() => {
    try {
      const fromQuery = new URLSearchParams(window.location.search).get('ref')?.trim().toUpperCase();
      if (fromQuery) {
        sessionStorage.setItem('smartyou_ref_code', fromQuery);
        return fromQuery;
      }
      return sessionStorage.getItem('smartyou_ref_code');
    } catch {
      return null;
    }
  });
  const [inviterFirstName, setInviterFirstName] = useState<string | null>(null);

  useEffect(() => {
    if (!legalSheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLegalSheet(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [legalSheet]);

  useEffect(() => {
    if (!referralCode) return;
    let active = true;
    apiFetch<{ valid: boolean; inviterFirstName?: string }>(
      `/api/referrals/lookup?code=${encodeURIComponent(referralCode)}`
    )
      .then((res) => {
        if (active && res?.valid && res.inviterFirstName) {
          setInviterFirstName(res.inviterFirstName);
        } else if (active && res && !res.valid) {
          setReferralCode(null);
        }
      })
      .catch(() => {
        // ignore lookup failures
      });
    return () => {
      active = false;
    };
  }, [referralCode]);

  // Auth & 2-step onboarding state
  const [mode, setMode] = useState<'register' | 'login'>(pendingDuelCode ? 'login' : 'register');
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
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
  const [subjectSearch, setSubjectSearch] = useState('');
  const [utmeTarget, setUtmeTarget] = useState(300);
  const [wassceTargets, setWassceTargets] = useState<Record<string, string>>(
    Object.fromEntries(AVAILABLE_SUBJECTS.map((s) => [s, 'B3']))
  );
  const [utmeDate, setUtmeDate] = useState('2027-04-24');
  const [wassceDate, setWassceDate] = useState('2027-05-18');
  const [dailyMinutes, setDailyMinutes] = useState(20);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resettingPassword, setResettingPassword] = useState(false);

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetNotice(null);
    if (!email.trim().includes('@')) {
      setError('Enter the email address for your account first.');
      return;
    }
    if (resetCode.trim().length < 8) {
      setError('Enter your 12-character personal recovery code (from Settings).');
      return;
    }
    if (resetNewPassword.length < 8) {
      setError('Your new password must be at least 8 characters long.');
      return;
    }
    setResettingPassword(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/password-reset', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          recoveryCode: resetCode.trim(),
          newPassword: resetNewPassword,
        }),
      });
      setResetNotice(res.message || 'Password updated. You can sign in now.');
      setPassword('');
      setResetCode('');
      setResetNewPassword('');
      setShowResetForm(false);
    } catch (err: any) {
      setError(err?.message || 'Could not reset password. Check your email and recovery code.');
    } finally {
      setResettingPassword(false);
    }
  };

  const filteredSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return AVAILABLE_SUBJECTS;
    return AVAILABLE_SUBJECTS.filter((s) => s.toLowerCase().includes(q));
  }, [subjectSearch]);

  const prefersReducedMotion = () => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  };

  const jumpToHeroQuestion = () => {
    heroCardRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'center',
    });
    window.setTimeout(() => {
      if (heroFirstOptionRef.current && !heroFirstOptionRef.current.disabled) {
        heroFirstOptionRef.current.focus({ preventScroll: true });
      } else {
        heroCardRef.current?.focus({ preventScroll: true });
      }
    }, prefersReducedMotion() ? 0 : 250);
  };

  const jumpToAuth = (targetMode: 'register' | 'login') => {
    setMode(targetMode);
    if (targetMode === 'register') setRegisterStep(1);
    setError(null);
    window.requestAnimationFrame(() => {
      const targetEl = authFormCardRef.current || authSectionRef.current;
      if (targetEl) {
        const y = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - 76);
        window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      }
      window.requestAnimationFrame(() => {
        if (targetMode === 'register') {
          firstNameInputRef.current?.focus({ preventScroll: true });
        } else {
          loginEmailInputRef.current?.focus({ preventScroll: true });
        }
      });
    });
  };

  const handleSaveHeroAttempt = (attempt: SavedHeroAttempt) => {
    setSavedHeroAttempt(attempt);
    jumpToAuth('register');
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

  const handleAdvanceStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!firstName.trim()) {
      setError('Please enter your first name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setRegisterStep(2);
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
          firstName: firstName.trim(),
          email: email.trim(),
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
          referralCode: referralCode || undefined,
        }),
      });
      try {
        sessionStorage.removeItem('smartyou_ref_code');
      } catch {
        // ignore
      }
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
        body: JSON.stringify({ email: email.trim(), password }),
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

  // Lazy-load Firebase Auth only when Google Sign-In is clicked (~430 KB off landing load)
  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const [{ signInWithPopup }, { auth, googleAuthProvider }] = await Promise.all([
        import('firebase/auth'),
        import('../lib/firebase'),
      ]);
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      setAuthToken(idToken);
      if (cred.user.emailVerified && cred.user.email) {
        // Initialize owner-scoped Firestore profile doc for Cloud Sync (non-blocking)
        import('firebase/firestore')
          .then(async ({ doc, getDoc, serverTimestamp, setDoc }) => {
            const { db, BLUEPRINT_LIMITS } = await import('../lib/firebase');
            const ref = doc(db, 'users', cred.user.uid);
            const snap = await getDoc(ref);
            if (!snap.exists()) {
              await setDoc(ref, {
                ownerId: cred.user.uid,
                displayName: (cred.user.displayName || cred.user.email!.split('@')[0] || 'SmartYou Student').slice(
                  0,
                  BLUEPRINT_LIMITS.displayNameMax
                ),
                email: cred.user.email!.slice(0, BLUEPRINT_LIMITS.emailMax),
                preferredExam: 'BOTH',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          })
          .catch(() => {});
      }
      if (referralCode) {
        apiFetch('/api/referrals/claim', {
          method: 'POST',
          body: JSON.stringify({ referralCode }),
        }).catch(() => {});
        try {
          sessionStorage.removeItem('smartyou_ref_code');
        } catch {
          // ignore
        }
      }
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

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 transition-colors dark:bg-[#0A0D10] dark:text-stone-100">
      {/* Top Navigation: Wordmark | Plain Links | Always-visible Sign in + Start free */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F6]/95 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#0A0D10]/95">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:gap-8 sm:px-6">
          <a
            href="#top"
            className="font-display text-[21px] font-semibold tracking-tight text-stone-950 whitespace-nowrap shrink-0 sm:text-[22px] dark:text-stone-50"
          >
            SmartYou
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-stone-600 md:flex dark:text-stone-300"
          >
            <a
              href="#try-sample"
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#084C37] hover:underline dark:hover:text-emerald-300"
            >
              Tools
            </a>
            <a
              href="#features"
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#084C37] hover:underline dark:hover:text-emerald-300"
            >
              How it works
            </a>
            <a
              href="#compare"
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#084C37] hover:underline dark:hover:text-emerald-300"
            >
              Compare
            </a>
            <a
              href="#tour-dashboard"
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#084C37] hover:underline dark:hover:text-emerald-300"
            >
              Tour a dashboard
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => jumpToAuth('login')}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg px-2.5 py-2 text-sm font-semibold text-stone-800 whitespace-nowrap transition-colors hover:text-[#084C37] dark:text-stone-100 dark:hover:text-emerald-300"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => jumpToAuth('register')}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#084C37] px-3.5 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#063A2A] sm:px-5 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              Start free
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Duel invite banner (only shown when arriving via friend challenge link) */}
        {pendingDuelCode && (
          <div className="border-b border-emerald-200/80 bg-emerald-50/80 dark:border-emerald-900/50 dark:bg-emerald-950/35">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-6">
              <div className="flex items-center gap-2.5 text-emerald-950 dark:text-emerald-100">
                <Swords className="h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                <span>
                  Friend challenge code <strong className="font-mono">{pendingDuelCode}</strong> is
                  ready. Sign in or create an account below to accept the 10-question duel.
                </span>
              </div>
              <button
                type="button"
                onClick={() => jumpToAuth('login')}
                className="font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-300"
              >
                Accept challenge
              </button>
            </div>
          </div>
        )}

        {/* Classmate study-squad invite banner (only shown when arriving via ?ref=CODE) */}
        {!pendingDuelCode && inviterFirstName && referralCode && (
          <div className="border-b border-emerald-200/80 bg-emerald-50/80 dark:border-emerald-900/50 dark:bg-emerald-950/35">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-6">
              <div className="flex items-center gap-2.5 text-emerald-950 dark:text-emerald-100">
                <Users className="h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                <span>
                  <strong>{inviterFirstName}</strong> invited you to revise for WAEC &amp; JAMB
                  together on SmartYou (invite code{' '}
                  <strong className="font-mono">{referralCode}</strong>).
                </span>
              </div>
              <button
                type="button"
                onClick={() => jumpToAuth('register')}
                className="font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-300"
              >
                Join {inviterFirstName}&apos;s squad
              </button>
            </div>
          </div>
        )}

        {/* SHOW THE TEACHING FIRST: SPLIT ON DESKTOP, QUESTION IMMEDIATELY BENEATH INTRO ON MOBILE */}
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:pb-20 lg:pt-16">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Intro Column */}
            <div className="flex flex-col justify-between lg:col-span-6 lg:pt-3">
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.14em] text-[#084C37] uppercase dark:text-[#D4AF6A]">
                  WAEC / JAMB PRACTICE
                </p>

                <h1 className="mt-3 font-display text-[clamp(2.25rem,4.6vw,3.65rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-stone-950 dark:text-stone-50">
                  Find out why you{' '}
                  <em className="font-medium italic text-[#084C37] dark:text-emerald-300">
                    missed that mark.
                  </em>
                </h1>

                <p className="mt-4 max-w-xl text-base leading-[1.65] text-stone-600 sm:text-[17px] dark:text-stone-300">
                  Try a WAEC or JAMB question. See what went wrong, then practise the same skill on
                  a fresh example.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={jumpToHeroQuestion}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#084C37] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Try one question
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToAuth('register')}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 whitespace-nowrap transition-colors hover:border-[#084C37] hover:text-[#084C37] dark:border-white/15 dark:bg-[#11161B] dark:text-stone-100 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
                  >
                    Start free
                  </button>
                </div>
              </div>

              <div className="mt-8 border-t border-stone-200/90 pt-4 dark:border-white/[0.08]">
                <p className="text-xs font-medium leading-relaxed text-stone-500 dark:text-stone-400">
                  17 WAEC &amp; JAMB subjects · Distractor diagnosis · 50-mark COEMA essays · 6
                  Paper 3 practical labs · Offline study packs
                </p>
              </div>
            </div>

            {/* Right on Desktop / Immediately Below Intro on Mobile: Live Physics Question Card */}
            <div className="min-w-0 lg:col-span-6">
              <HeroMotionCard
                cardRef={heroCardRef}
                firstOptionRef={heroFirstOptionRef}
                onSaveProgress={handleSaveHeroAttempt}
              />
            </div>
          </div>
        </section>

        {/* VERIFIABLE PRODUCT SCOPE LEDGER (Unverified pilot claims removed) */}
        <section className="border-y border-stone-200/90 bg-white dark:border-white/[0.08] dark:bg-[#11161B]">
          <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-y divide-stone-200/80 sm:grid-cols-4 sm:divide-y-0 dark:divide-white/[0.08]">
            <div className="px-5 py-6 sm:px-7">
              <p className="font-display text-3xl font-semibold text-[#084C37] tabular-nums sm:text-[34px] dark:text-emerald-300">
                17
              </p>
              <p className="mt-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100">
                WAEC &amp; JAMB subjects
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Science, Commercial &amp; Arts coverage
              </p>
            </div>

            <div className="px-5 py-6 sm:px-7">
              <p className="font-display text-3xl font-semibold text-stone-950 tabular-nums sm:text-[34px] dark:text-stone-50">
                {totalBankCount.toLocaleString()}+
              </p>
              <p className="mt-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100">
                Syllabus practice items
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Worked steps &amp; A–D distractor checks
              </p>
            </div>

            <div className="px-5 py-6 sm:px-7">
              <p className="font-display text-3xl font-semibold text-stone-950 tabular-nums sm:text-[34px] dark:text-stone-50">
                50-Mark
              </p>
              <p className="mt-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100">
                WAEC COEMA rubric
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Content, Organisation, Expression &amp; MA
              </p>
            </div>

            <div className="px-5 py-6 sm:px-7">
              <p className="font-display text-3xl font-semibold text-stone-950 tabular-nums sm:text-[34px] dark:text-stone-50">
                6 Labs
              </p>
              <p className="mt-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100">
                Paper 3 practical benches
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Physics, Chemistry &amp; Biology apparatus
              </p>
            </div>
          </div>
        </section>

        {/* INTERACTIVE 4-TAB LIVE PRODUCT SHOWCASE */}
        <LandingShowcase
          onTotalBankCount={setTotalBankCount}
          onJumpToRegister={() => jumpToAuth('register')}
        />

        {/* ASYMMETRIC EDITORIAL CAPABILITIES ARCHITECTURE */}
        <section
          id="features"
          className="border-t border-stone-200/90 bg-white py-16 sm:py-24 dark:border-white/[0.08] dark:bg-[#11161B]/60"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-display text-sm italic text-[#084C37] dark:text-[#D4AF6A]">
                Complete examination architecture
              </p>
              <h2 className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl dark:text-stone-50">
                Built around every paper standing between you and first-sitting distinction.
              </h2>
              <p className="mt-3 text-sm leading-[1.7] text-stone-600 sm:text-base dark:text-stone-300">
                Short daily revision blocks, plain Nigerian analogies, honest source labels, and
                full offline packs engineered for real school schedules.
              </p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-12">
              {/* 01. Wide Card: High-Yield Syllabus Radar */}
              <div className="rounded-2xl border border-stone-200/90 bg-[#FAF9F6] p-6 sm:p-8 lg:col-span-7 dark:border-white/[0.08] dark:bg-[#11161B]">
                <p className="font-mono text-xs font-medium text-[#9E7B2F] dark:text-[#D4AF6A]">
                  01. High-Yield Syllabus Radar
                </p>
                <h3 className="mt-2 font-display text-2xl font-semibold text-stone-950 dark:text-stone-50">
                  Practise the topics examiners repeat most—not random chapters
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                  Your daily study queue weighs official WAEC &amp; JAMB topic appearance frequency
                  against your live mastery so high-value weak topics surface first.
                </p>

                <div className="mt-6 overflow-x-auto border-t border-stone-200/90 pt-4 dark:border-white/[0.08]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-200/90 text-stone-500 dark:border-white/[0.08] dark:text-stone-400">
                        <th className="pb-2.5 pr-4 font-medium">Syllabus Topic</th>
                        <th className="hidden pb-2.5 pr-4 font-medium sm:table-cell">Subject</th>
                        <th className="pb-2.5 pr-4 text-right font-medium">Exam Weight</th>
                        <th className="pb-2.5 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200/70 dark:divide-white/[0.06]">
                      {HIGH_YIELD_ROWS.map((row) => (
                        <tr key={row.index}>
                          <td className="py-3 pr-4 font-semibold text-stone-900 dark:text-stone-100">
                            {row.topic}
                          </td>
                          <td className="hidden py-3 pr-4 text-stone-500 sm:table-cell dark:text-stone-400">
                            {row.subject}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono font-semibold text-stone-800 tabular-nums dark:text-stone-200">
                            {row.frequency}
                          </td>
                          <td className="py-3 text-right font-medium text-[#084C37] dark:text-emerald-300">
                            {row.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 02. Narrow Card: Bring Your Own Paper & Sticky Passages */}
              <div className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-[#FAF9F6] p-6 sm:p-8 lg:col-span-5 dark:border-white/[0.08] dark:bg-[#11161B]">
                <div>
                  <p className="font-mono text-xs font-medium text-[#9E7B2F] dark:text-[#D4AF6A]">
                    02. Paper Upload &amp; 9-Part Review
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-stone-950 dark:text-stone-50">
                    Bring your own school mock or past paper
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                    Snap a photo or paste any question from your school mock. SmartYou parses all
                    options and teaches every distractor, worked equation, and transfer check.
                  </p>
                </div>

                <div className="mt-8 space-y-3.5 border-t border-stone-200/90 pt-5 text-xs text-stone-700 dark:border-white/[0.08] dark:text-stone-300">
                  <div className="flex items-start gap-2.5">
                    <Upload className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                    <span>Photo &amp; text import inside the Paper Archive</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                    <span>Split-pane sticky reader for comprehension &amp; cloze passages</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                    <span>Honest Complete / Partial / Year Collection / Original provenance</span>
                  </div>
                </div>
              </div>

              {/* 03. Narrow Card: Authentic 8-Key CBT & Commute Audio */}
              <div className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-[#FAF9F6] p-6 sm:p-8 lg:col-span-5 dark:border-white/[0.08] dark:bg-[#11161B]">
                <div>
                  <p className="font-mono text-xs font-medium text-[#9E7B2F] dark:text-[#D4AF6A]">
                    03. Authentic CBT &amp; Commute Audio
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-stone-950 dark:text-stone-50">
                    Real JAMB keyboard pacing plus hands-free revision
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                    Rehearse 180 questions in 120 minutes with authentic 8-key JAMB shortcuts (A–D,
                    N, P, R, S, W) and built-in scientific calculator—or switch to 5-Minute Commute
                    Audio when riding home.
                  </p>
                </div>

                <div className="mt-8 space-y-3.5 border-t border-stone-200/90 pt-5 text-xs text-stone-700 dark:border-white/[0.08] dark:text-stone-300">
                  <div className="flex items-start gap-2.5">
                    <Timer className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                    <span>Strict 120-minute 4-subject UTME simulator with pacing audit</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                    <span>5-Minute spoken audio drill &amp; downloadable zero-data offline packs</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Swords className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                    <span>Weekly National Challenge, 12-uni cutoff matrix &amp; 1v1 duels</span>
                  </div>
                </div>
              </div>

              {/* 04. Wide Card: WAEC Essay Studio & 6 Practical Labs with Bespoke Science Lab Visual */}
              <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-[#FAF9F6] lg:col-span-7 dark:border-white/[0.08] dark:bg-[#11161B]">
                <div className="grid h-full sm:grid-cols-12">
                  <div className="flex flex-col justify-between p-6 sm:col-span-6 sm:p-8">
                    <div>
                      <p className="font-mono text-xs font-medium text-[#9E7B2F] dark:text-[#D4AF6A]">
                        04. WAEC Essays &amp; Practical Labs
                      </p>
                      <h3 className="mt-2 font-display text-2xl font-semibold text-stone-950 dark:text-stone-50">
                        Master Paper 1 essays and six Paper 3 laboratory benches
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                        Write formal letters, speeches, and essays marked on the 50-mark COEMA
                        rubric, then operate Vernier Caliper, Convex Lens Optics, Ohm’s Law Slope,
                        Titration, Qualitative Ion Analysis, and Biology Specimens.
                      </p>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-4 border-t border-stone-200/90 pt-4 text-xs font-medium text-stone-700 dark:border-white/[0.08] dark:text-stone-300">
                      <span className="inline-flex items-center gap-1.5">
                        <FileEdit className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                        COEMA /50 Rubric
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <FlaskConical className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                        6 Physics · Chem · Bio Labs
                      </span>
                    </div>
                  </div>

                  <div className="relative min-h-[240px] sm:col-span-6">
                    {!labImgFailed ? (
                      <img
                        src={practicalLabImg}
                        alt="Sunlit Nigerian academy laboratory workbench with brass vernier caliper, glass volumetric burette titration flask, convex optical lens, and physics notebook"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setLabImgFailed(true)}
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-stone-200 p-6 text-xs text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                        WAEC Paper 3 Interactive Science Practicals
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HONEST COMPARISON MATRIX + ADJACENT ATTRIBUTABLE PROOF */}
        <section id="compare" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-2xl">
            <p className="font-display text-sm italic text-[#084C37] dark:text-[#D4AF6A]">
              Side-by-side comparison
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl dark:text-stone-50">
              Why serious candidates outgrow static past-question apps
            </h2>
            <p className="mt-3 text-sm leading-[1.7] text-stone-600 sm:text-base dark:text-stone-300">
              Memorising answer letters collapses the moment JAMB or WAEC varies the values. Here
              is how SmartYou compares across every exam dimension.
            </p>
          </div>

          <div className="mt-9 overflow-x-auto rounded-2xl border border-stone-200/90 bg-white dark:border-white/[0.08] dark:bg-[#11161B]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200/90 bg-[#FAF9F6] text-xs font-semibold text-stone-600 dark:border-white/[0.08] dark:bg-[#0D1116] dark:text-stone-400">
                  <th className="px-6 py-4">Exam Capability</th>
                  <th className="bg-emerald-950/[0.03] px-6 py-4 text-[#084C37] dark:bg-emerald-400/[0.05] dark:text-emerald-300">
                    SmartYou
                  </th>
                  <th className="px-6 py-4 text-stone-500 dark:text-stone-400">
                    Typical Past-Question App
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/80 dark:divide-white/[0.07]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.criterion}>
                    <td className="px-6 py-4 font-medium text-stone-900 dark:text-stone-100">
                      {row.criterion}
                    </td>
                    <td className="bg-emerald-950/[0.02] px-6 py-4 text-stone-800 dark:bg-emerald-400/[0.035] dark:text-stone-100">
                      <span className="inline-flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                        <span>{row.smartYou}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-stone-500 dark:text-stone-400">
                      <span className="inline-flex items-start gap-2.5">
                        <Minus className="mt-0.5 h-4 w-4 shrink-0 text-stone-400 dark:text-stone-600" />
                        <span>{row.typicalApp}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Attributable Candidate, Parent & Educator Voices (Hairline Editorial Trio) */}
          <div className="mt-14 grid gap-8 border-t border-stone-200/90 pt-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-stone-200/90 dark:border-white/[0.08] dark:md:divide-white/[0.08]">
            {EDITORIAL_TESTIMONIALS.map((t, idx) => (
              <figure
                key={t.name}
                className={`flex flex-col justify-between ${
                  idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'
                }`}
              >
                <blockquote className="font-display text-[17px] leading-[1.6] text-stone-800 dark:text-stone-200">
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-5 border-t border-stone-200/70 pt-3.5 dark:border-white/[0.07]">
                  <p className="text-xs font-semibold text-stone-950 dark:text-stone-50">
                    {t.name}
                  </p>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{t.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* PARENT & SCHOOL TRUST BAND + 5-QUESTION FAQ */}
        <section className="border-t border-stone-200/90 bg-white py-16 sm:py-24 dark:border-white/[0.08] dark:bg-[#11161B]/60">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            {/* Left: Parent & School Accountability Editorial Card with Study Desk Photo */}
            <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200/90 bg-[#FAF9F6] lg:col-span-5 dark:border-white/[0.08] dark:bg-[#11161B]">
              <div className="relative h-48 w-full overflow-hidden border-b border-stone-200/80 dark:border-white/[0.08]">
                {!deskImgFailed ? (
                  <img
                    src={studyDeskImg}
                    alt="Organized Nigerian student study desk with physics vector notes, scientific calculator, and study progress dashboard"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setDeskImgFailed(true)}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-stone-200 text-xs text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                    Parent &amp; School Accountability
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <p className="font-display text-sm italic text-[#084C37] dark:text-[#D4AF6A]">
                    For parents &amp; secondary schools
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-stone-950 sm:text-[28px] dark:text-stone-50">
                    Transparent readiness reports—never guesswork
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                    Parents receive a clean shareable link showing weekly study minutes, topic
                    mastery, and mock trajectory without intruding on private answers. Teachers get
                    a structured marking &amp; syllabus authoring studio.
                  </p>

                  <div className="mt-5 space-y-2.5 border-t border-stone-200/90 pt-4 text-xs text-stone-700 dark:border-white/[0.08] dark:text-stone-300">
                    <div className="flex items-start gap-2.5">
                      <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                      <span>One-tap read-only Parent Report link for WhatsApp or print</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                      <span>Teacher &amp; Author workspace for class mocks and review queues</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDemoLogin('teacher@smartyou.ng')}
                  disabled={loading}
                  className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-900 transition-colors hover:border-[#084C37] hover:text-[#084C37] disabled:opacity-50 dark:border-white/15 dark:bg-[#0A0D10] dark:text-stone-100 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
                >
                  Preview Teacher Workspace (Mrs. Adeyemi)
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right: Crisp 5-Item FAQ Accordion */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="font-display text-sm italic text-[#084C37] dark:text-[#D4AF6A]">
                Common questions
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-stone-950 sm:text-3xl dark:text-stone-50">
                Answers before you begin
              </h2>

              <div className="mt-7 divide-y divide-stone-200/90 border-y border-stone-200/90 dark:divide-white/[0.08] dark:border-white/[0.08]">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="flex min-h-[58px] w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-stone-900 transition-colors hover:text-[#084C37] dark:text-stone-100 dark:hover:text-emerald-300"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#084C37] dark:text-emerald-400' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="pb-5 text-sm leading-[1.7] text-stone-600 dark:text-stone-300">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* STREAMLINED 2-STEP ONBOARDING & SIGN-IN PORTAL (FORM FIRST FOR IMMEDIATE ACCESS) */}
        <section
          ref={authSectionRef}
          id="auth-portal"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-20"
        >
          <div className="mb-8 max-w-2xl">
            <p className="font-display text-sm italic text-[#084C37] dark:text-[#D4AF6A]">
              Your personal study workspace
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-stone-950 dark:text-stone-50">
              Create your free student account or sign in
            </h2>
            <p className="mt-2.5 text-sm leading-[1.7] text-stone-600 dark:text-stone-300">
              Save your practice attempts, tailor your subjects and exam dates, and track your real
              progress across sessions.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Primary Column (First in DOM & Mobile): Real Account Sign-up / Sign-in Card */}
            <div
              ref={authFormCardRef}
              className="scroll-mt-20 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_24px_60px_-34px_rgba(12,24,18,0.16)] sm:p-8 lg:col-span-7 dark:border-white/[0.08] dark:bg-[#11161B]"
            >
              {/* Saved hero attempt banner when student clicked "Save my progress" */}
              {savedHeroAttempt && (
                <div
                  data-testid="saved-hero-attempt-banner"
                  className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100"
                >
                  <p className="font-semibold">Your Physics Motion attempt is saved.</p>
                  <p className="mt-0.5 text-emerald-900/90 dark:text-emerald-200">
                    {savedHeroAttempt.followUpPick
                      ? savedHeroAttempt.followUpCorrect
                        ? 'You completed the fresh bus example (36 m) accurately. Finish creating your account below to keep your progress.'
                        : 'We marked average speed for a quick refresher once your student workspace opens.'
                      : 'Create your free account below to save your Physics Motion practice and continue.'}
                  </p>
                </div>
              )}

              {/* Segmented Auth Tabs */}
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-stone-200/70 bg-[#FAF9F6] p-1 dark:border-white/[0.06] dark:bg-[#0A0D10]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors ${
                    mode === 'register'
                      ? 'bg-white text-stone-950 shadow-xs dark:bg-[#182026] dark:text-white'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white'
                  }`}
                >
                  Create free account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors ${
                    mode === 'login'
                      ? 'bg-white text-stone-950 shadow-xs dark:bg-[#182026] dark:text-white'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white'
                  }`}
                >
                  Sign in
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  {error}
                </div>
              )}

              {/* REGISTER FLOW (2 CLEAN STEPS) */}
              {mode === 'register' ? (
                <div className="mt-6">
                  {/* Step indicator */}
                  <div className="mb-5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                      Step {registerStep} of 2 ·{' '}
                      {registerStep === 1 ? 'Account details' : 'Exam & subjects'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-10 rounded-full bg-[#0B6E4F] dark:bg-emerald-500" />
                      <span
                        className={`h-1.5 w-10 rounded-full ${
                          registerStep === 2
                            ? 'bg-[#0B6E4F] dark:bg-emerald-500'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    </div>
                  </div>

                  {registerStep === 1 ? (
                    <form onSubmit={handleAdvanceStep1} className="space-y-4">
                      <div>
                        <label
                          htmlFor="reg-first-name"
                          className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          First name
                        </label>
                        <input
                          ref={firstNameInputRef}
                          id="reg-first-name"
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="e.g. Tunde"
                          className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-email"
                          className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Email address
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-password"
                          className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Password (minimum 8 characters)
                        </label>
                        <input
                          id="reg-password"
                          type="password"
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Create a secure password"
                          className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <button
                        type="submit"
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#084C37] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                      >
                        Continue to Step 2: Choose Exam &amp; Subjects
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <div className="relative flex items-center py-1">
                        <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                        <span className="px-3 text-xs text-slate-400">or sign up faster</span>
                        <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                      </div>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleGoogleSignIn}
                        className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1Z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
                          />
                        </svg>
                        Continue with Google
                      </button>

                      <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <Lock className="h-3.5 w-3.5" />
                        Private account · Syncs offline progress safely
                      </p>
                    </form>
                  ) : (
                    <form onSubmit={handleRegister} className="space-y-5">
                      {/* Exams */}
                      <div>
                        <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Which exam(s) are you preparing for?
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          {[
                            { id: 'UTME', label: 'JAMB UTME' },
                            { id: 'WASSCE', label: 'WAEC WASSCE' },
                          ].map((ex) => {
                            const selected = exams.includes(ex.id);
                            return (
                              <button
                                key={ex.id}
                                type="button"
                                onClick={() => toggleExam(ex.id)}
                                className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                                  selected
                                    ? 'border-[#0B6E4F] bg-emerald-50/80 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                                }`}
                              >
                                <span>{ex.label}</span>
                                {selected && (
                                  <Check className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Searchable compact subject selector (all 17 subjects) */}
                      <div>
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Subjects ({subjects.length} selected)
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {exams.includes('UTME') ? 'Use of English required for UTME' : 'Pick any combination'}
                          </span>
                        </div>

                        <div className="relative mb-2.5">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={subjectSearch}
                            onChange={(e) => setSubjectSearch(e.target.value)}
                            placeholder="Filter 17 subjects..."
                            className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-[#F7F8F6] pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </div>

                        <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                          {filteredSubjects.map((subj) => {
                            const selected = subjects.includes(subj);
                            const locked = subj === 'Use of English' && exams.includes('UTME');
                            return (
                              <button
                                key={subj}
                                type="button"
                                disabled={locked}
                                onClick={() => toggleSubject(subj)}
                                className={`flex min-h-[36px] items-center justify-between gap-1 rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors ${
                                  selected
                                    ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                                } ${locked ? 'opacity-90' : ''}`}
                              >
                                <span className="truncate">{subj}</span>
                                {selected && <Check className="h-3 w-3 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Targets & Schedule */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        {exams.includes('UTME') && (
                          <div>
                            <div className="mb-1.5 flex items-center justify-between text-xs">
                              <label htmlFor="utme-target" className="font-semibold text-slate-700 dark:text-slate-300">
                                UTME Target
                              </label>
                              <span className="font-mono font-bold text-[#0B6E4F] tabular-nums dark:text-emerald-400">
                                {utmeTarget} / 400
                              </span>
                            </div>
                            <input
                              id="utme-target"
                              type="range"
                              min={200}
                              max={380}
                              step={5}
                              value={utmeTarget}
                              onChange={(e) => setUtmeTarget(Number(e.target.value))}
                              className="h-2 w-full cursor-pointer accent-[#0B6E4F]"
                            />
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="daily-mins"
                            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Daily Study Commitment
                          </label>
                          <select
                            id="daily-mins"
                            value={dailyMinutes}
                            onChange={(e) => setDailyMinutes(Number(e.target.value))}
                            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          >
                            <option value={15}>15 mins / day (Light)</option>
                            <option value={20}>20 mins / day (Recommended)</option>
                            <option value={30}>30 mins / day (Focused)</option>
                            <option value={45}>45 mins / day (Intensive)</option>
                          </select>
                        </div>

                        {exams.includes('UTME') && (
                          <div>
                            <label
                              htmlFor="utme-date"
                              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Target UTME Date
                            </label>
                            <input
                              id="utme-date"
                              type="date"
                              value={utmeDate}
                              onChange={(e) => setUtmeDate(e.target.value)}
                              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                            />
                          </div>
                        )}

                        {exams.includes('WASSCE') && (
                          <div>
                            <label
                              htmlFor="wassce-date"
                              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Target WASSCE Date
                            </label>
                            <input
                              id="wassce-date"
                              type="date"
                              value={wassceDate}
                              onChange={(e) => setWassceDate(e.target.value)}
                              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                            />
                          </div>
                        )}
                      </div>

                      {/* WASSCE grade targets (only when WASSCE is selected) */}
                      {exams.includes('WASSCE') && subjects.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-[#F7F8F6] p-3.5 dark:border-slate-800 dark:bg-slate-950">
                          <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            WASSCE Target Grades
                          </p>
                          <div className="grid max-h-32 grid-cols-2 gap-2 overflow-y-auto pr-1">
                            {subjects.map((subj) => (
                              <div
                                key={subj}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="truncate text-slate-700 dark:text-slate-300">
                                  {subj}
                                </span>
                                <select
                                  aria-label={`Target grade for ${subj}`}
                                  value={wassceTargets[subj] || 'B3'}
                                  onChange={(e) =>
                                    setWassceTargets((prev) => ({
                                      ...prev,
                                      [subj]: e.target.value,
                                    }))
                                  }
                                  className="rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setRegisterStep(1);
                            setError(null);
                          }}
                          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          Back
                        </button>

                        <button
                          type="submit"
                          disabled={loading}
                          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#095c41] disabled:opacity-50"
                        >
                          {loading ? 'Creating workspace…' : 'Create account & begin first check'}
                          {!loading && <ArrowRight className="h-4 w-4" />}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                /* LOGIN FORM */
                <form onSubmit={handleLogin} className="mt-6 space-y-4">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleSignIn}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
                      />
                    </svg>
                    Continue with Google
                  </button>

                  <div className="relative flex items-center py-1">
                    <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                    <span className="px-3 text-xs text-slate-400">or with email</span>
                    <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                  </div>

                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Email address
                    </label>
                    <input
                      ref={loginEmailInputRef}
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowResetForm((v) => !v);
                          setError(null);
                          setResetNotice(null);
                        }}
                        className="text-xs font-semibold text-[#0B6E4F] hover:underline dark:text-emerald-400"
                      >
                        {showResetForm ? 'Back to sign in' : 'Forgot password?'}
                      </button>
                    </div>
                    <input
                      id="login-password"
                      type="password"
                      required={!showResetForm}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>

                  {resetNotice && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                      {resetNotice}
                    </div>
                  )}

                  {!showResetForm && (
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#095c41] disabled:opacity-50"
                    >
                      {loading ? 'Signing in…' : 'Sign in to workspace'}
                      {!loading && <ArrowRight className="h-4 w-4" />}
                    </button>
                  )}
                </form>
              )}

              {mode === 'login' && showResetForm && (
                <form
                  onSubmit={handlePasswordReset}
                  className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Reset password with your Personal Recovery Code
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Enter the recovery code you saved in Settings. If you joined with Google, tap{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Continue with Google
                    </span>{' '}
                    above instead.
                  </p>
                  <div>
                    <label
                      htmlFor="reset-code"
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Personal recovery code
                    </label>
                    <input
                      id="reset-code"
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="e.g. SY4K-9M2P-7WQA"
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm uppercase text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reset-new-pw"
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      New password (min 8 chars)
                    </label>
                    <input
                      id="reset-new-pw"
                      type="password"
                      required
                      minLength={8}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="Create a new password"
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B6E4F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resettingPassword}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    {resettingPassword ? 'Resetting password…' : 'Set new password'}
                  </button>
                </form>
              )}
            </div>

            {/* Secondary Column (Distinct Demo Path): Tour a dashboard */}
            <aside
              id="tour-dashboard"
              aria-labelledby="tour-dashboard-heading"
              className="scroll-mt-20 rounded-2xl border border-stone-200/90 bg-white p-6 lg:col-span-5 dark:border-white/[0.08] dark:bg-[#11161B]"
            >
              <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-stone-500 uppercase dark:text-stone-400">
                Sample preview accounts
              </p>
              <h3
                id="tour-dashboard-heading"
                className="mt-1.5 font-display text-xl font-semibold text-stone-950 dark:text-stone-50"
              >
                Tour a dashboard
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                Want to look inside before registering? Open a pre-populated sample workspace below.
                Demo accounts are separate from your own personal student account.
              </p>

              <div className="mt-4 divide-y divide-stone-200/80 border-t border-stone-200/80 dark:divide-white/[0.07] dark:border-white/[0.07]">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('amina@smartyou.ng')}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:text-[#084C37] disabled:opacity-50 dark:hover:text-emerald-300"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      Amina · SS3 Science (UTME + WASSCE)
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Active daily plan, mastery map &amp; essay studio
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('chidi@smartyou.ng')}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:text-[#084C37] disabled:opacity-50 dark:hover:text-emerald-300"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      Chidi · Returning Candidate (305+ UTME Goal)
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      High-yield drill history &amp; timed CBT records
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('teacher@smartyou.ng')}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:text-[#084C37] disabled:opacity-50 dark:hover:text-emerald-300"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      Mrs. Adeyemi · Teacher &amp; Content Reviewer
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Question authoring, review queue &amp; governance
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#084C37] dark:text-emerald-400" />
                </button>
              </div>
            </aside>
          </div>
        </section>
      </main>

      {/* QUIET EDITORIAL FOOTER WITH WORKING PRIVACY, TERMS & SUPPORT DESTINATIONS */}
      <footer className="border-t border-stone-200/90 bg-white dark:border-white/[0.08] dark:bg-[#0D1116]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 py-9 text-xs text-stone-500 sm:flex-row sm:items-center sm:px-6 dark:text-stone-400">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-lg font-semibold text-stone-950 dark:text-stone-50">
              SmartYou
            </span>
            <span>
              WAEC WASSCE &amp; JAMB UTME Preparation · Built for Nigerian Students · v
              {APP_RELEASE.version}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => setLegalSheet('privacy')}
              className="min-h-[36px] font-medium text-stone-600 underline-offset-4 transition-colors hover:text-[#084C37] hover:underline dark:text-stone-300 dark:hover:text-emerald-300"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalSheet('terms')}
              className="min-h-[36px] font-medium text-stone-600 underline-offset-4 transition-colors hover:text-[#084C37] hover:underline dark:text-stone-300 dark:hover:text-emerald-300"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => setLegalSheet('support')}
              className="min-h-[36px] font-medium text-stone-600 underline-offset-4 transition-colors hover:text-[#084C37] hover:underline dark:text-stone-300 dark:hover:text-emerald-300"
            >
              Support
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 font-medium text-stone-700 transition-colors hover:border-stone-300 dark:border-white/10 dark:text-stone-200 dark:hover:border-white/20"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#D4AF6A]" />
                  Light mode
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  Night mode
                </>
              )}
            </button>
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => jumpToAuth('login')}
              className="min-h-[36px] font-medium text-stone-600 transition-colors hover:text-[#084C37] dark:text-stone-300 dark:hover:text-emerald-300"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => jumpToAuth('register')}
              className="min-h-[36px] font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-300"
            >
              Start free
            </button>
          </div>
        </div>
      </footer>

      {/* Accessible Privacy, Terms & Support Destination Dialog */}
      {legalSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-sheet-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
          onClick={() => setLegalSheet(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#11161B]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-200/80 pb-3 dark:border-white/10">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[#084C37] uppercase dark:text-[#D4AF6A]">
                  SmartYou Information
                </p>
                <h2
                  id="legal-sheet-title"
                  className="mt-1 font-display text-xl font-semibold text-stone-950 dark:text-stone-50"
                >
                  {legalSheet === 'privacy'
                    ? 'Privacy & Student Data Protection'
                    : legalSheet === 'terms'
                      ? 'Terms of Use'
                      : 'Student & School Support'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setLegalSheet(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {legalSheet === 'privacy' && (
              <div className="mt-4 space-y-3 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                <p>
                  SmartYou stores only the study data needed to personalise your WAEC and JAMB
                  practice: your chosen subjects, exam targets, practice attempts, essay drafts,
                  and optional offline study packs saved on your device.
                </p>
                <p>
                  Individual answers and mistake notes stay private to your account. If you choose
                  to generate a Parent Report link inside Settings, only weekly study minutes and
                  topic readiness summaries are shared.
                </p>
                <p>
                  You can sign out at any time, export your personal study data, or remove offline
                  packs directly from your dashboard settings.
                </p>
              </div>
            )}

            {legalSheet === 'terms' && (
              <div className="mt-4 space-y-3 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                <p>
                  SmartYou is an independent exam preparation studio for WAEC WASSCE and JAMB UTME
                  candidates and Nigerian secondary schools. It is not affiliated with or endorsed
                  by WAEC or JAMB.
                </p>
                <p>
                  Admissions weighting calculators in the public preview are illustrative planning
                  examples. Always verify official admission-cycle cut-offs, subject requirements,
                  and screening rules directly on each university’s official admissions portal.
                </p>
                <p>
                  Demo accounts (Amina, Chidi, Mrs. Adeyemi) use sample data for previewing the
                  platform; create your own free account for private, persistent study records.
                </p>
              </div>
            )}

            {legalSheet === 'support' && (
              <div className="mt-4 space-y-3 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                <p>
                  <strong>Need help with your account or school setup?</strong>
                </p>
                <ul className="list-disc space-y-1.5 pl-4">
                  <li>
                    <strong>Password recovery:</strong> Tap <em>Sign in</em> and choose{' '}
                    <em>Forgot password?</em> with your 12-character Personal Recovery Code from
                    Settings.
                  </li>
                  <li>
                    <strong>Offline packs &amp; syncing:</strong> Downloaded subject packs work
                    without mobile data and sync automatically once your connection returns.
                  </li>
                  <li>
                    <strong>School &amp; teacher inquiries:</strong> Contact{' '}
                    <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                      support@smartyou.ng
                    </span>{' '}
                    for classroom onboarding, PIN slips, or curriculum feedback.
                  </li>
                </ul>
              </div>
            )}

            <div className="mt-5 flex justify-end border-t border-stone-200/80 pt-4 dark:border-white/10">
              <button
                type="button"
                onClick={() => setLegalSheet(null)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#084C37] px-4 text-xs font-semibold text-white hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
