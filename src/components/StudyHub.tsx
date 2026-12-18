import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Compass,
  GraduationCap,
  Headphones,
  HelpCircle,
  Layers,
  Pause,
  Play,
  Search,
  Sparkles,
  Swords,
  Volume2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SEED_SKILLS } from '../data/seedSkills';

const COVERED_SUBJECTS: string[] = Array.from(new Set(SEED_SKILLS.map((sk) => sk.subject)));
import {
  JAMB_COURSES,
  LITERATURE_NOVELS,
  SYLLABUS_STUDY_NOTES,
  WORDLAB_ITEMS,
  type WordLabItem,
} from '../data/studyHubData';
import { ConceptDiagram } from './ConceptDiagram';
import { CardListSkeleton } from './UiPrimitives';

const PastPapersArchive = React.lazy(() =>
  import('./PastPapersArchive').then((m) => ({ default: m.PastPapersArchive }))
);
const DuelsAndLeaderboard = React.lazy(() =>
  import('./DuelsAndLeaderboard').then((m) => ({ default: m.DuelsAndLeaderboard }))
);

interface StudyHubProps {
  profile: any;
  initialSection?: HubSection;
  initialDuelCode?: string | null;
  onSectionChange?: (section: HubSection) => void;
  onPracticeSkill: (skillId: string) => void;
  onProfileUpdated: (updatedProfile: any) => void;
  onAttemptOrMockSaved?: () => void;
}

export type HubSection = 'papers' | 'syllabus' | 'duels' | 'wordlab' | 'novels' | 'brochure' | 'search_ask';

interface GuidedSolution {
  directAnswer: string;
  workedSteps: string[];
  plainEnglish: string;
  examCue: string;
  nigerianAnalogy: string;
  commonTrap: string;
}

const READINESS_META: Record<
  string,
  { label: string; textClass: string; barClass: string }
> = {
  priority: {
    label: 'Priority',
    textClass: 'text-amber-800',
    barClass: 'bg-amber-600',
  },
  developing: {
    label: 'Developing',
    textClass: 'text-sky-800',
    barClass: 'bg-sky-600',
  },
  strong: {
    label: 'Strong',
    textClass: 'text-[#0B6E4F]',
    barClass: 'bg-[#0B6E4F]',
  },
  still_to_check: {
    label: 'Still to check',
    textClass: 'text-slate-600',
    barClass: 'bg-slate-400',
  },
};

const WORDLAB_MODES: Array<{ id: WordLabItem['mode']; label: string }> = [
  { id: 'oral_stress', label: 'Oral Stress' },
  { id: 'nearest_opposite', label: 'Nearest / Opposite' },
  { id: 'idioms', label: 'Idioms' },
  { id: 'listen_spell', label: 'Listen & Spell' },
];

const FACULTIES = [
  'All Faculties',
  'Science & Medicine',
  'Engineering & Tech',
  'Law & Arts',
  'Social & Management',
  'Agriculture',
] as const;

export const StudyHub: React.FC<StudyHubProps> = ({
  profile,
  initialSection = 'papers',
  initialDuelCode = null,
  onSectionChange,
  onPracticeSkill,
  onProfileUpdated,
  onAttemptOrMockSaved,
}) => {
  const [section, setSection] = useState<HubSection>(initialSection);

  const selectSection = (next: HubSection) => {
    setSection(next);
    if (onSectionChange) onSectionChange(next);
  };

  useEffect(() => {
    if (initialSection) {
      setSection(initialSection);
    }
  }, [initialSection]);

  // Shared live student readiness & verified question bank
  const [readinessBySkill, setReadinessBySkill] = useState<Record<string, string>>({});
  const [verifiedQuestions, setVerifiedQuestions] = useState<any[]>([]);
  const [skillCounts, setSkillCounts] = useState<Record<string, number>>({});
  const [totalBankCount, setTotalBankCount] = useState<number>(0);
  const [loadingBank, setLoadingBank] = useState(true);

  // Syllabus & Notes state
  const studentSubjects: string[] = Array.isArray(profile?.subjects) ? profile.subjects : [];
  const defaultSubject =
    studentSubjects.find((s) => COVERED_SUBJECTS.includes(s)) || COVERED_SUBJECTS[0];
  const [selectedSubject, setSelectedSubject] = useState<string>(defaultSubject);
  const [selectedSkillId, setSelectedSkillId] = useState<string>('');

  // WordLab state
  const [wordMode, setWordMode] = useState<WordLabItem['mode']>('oral_stress');
  const [wordIndex, setWordIndex] = useState(0);
  const [selectedWordOption, setSelectedWordOption] = useState('');
  const [spellInput, setSpellInput] = useState('');
  const [wordSubmitted, setWordSubmitted] = useState(false);
  const [wordScore, setWordScore] = useState({ correct: 0, total: 0 });
  const [savedCardIds, setSavedCardIds] = useState<Record<string, boolean>>({});
  const [savingCardId, setSavingCardId] = useState<string | null>(null);
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );

  // Novels & Audio state
  const [selectedNovelId, setSelectedNovelId] = useState<string>(LITERATURE_NOVELS[0].id);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [novelAnswers, setNovelAnswers] = useState<Record<string, string>>({});

  // JAMB Brochure Checker state
  const [courseQuery, setCourseQuery] = useState('');
  const [facultyFilter, setFacultyFilter] = useState<string>('All Faculties');
  const [updatingCourseId, setUpdatingCourseId] = useState<string | null>(null);
  const [brochureNotice, setBrochureNotice] = useState<string | null>(null);

  // Search & Guided Ask state (text + multimodal photo solver)
  const [searchQuery, setSearchQuery] = useState('');
  const [askSubject, setAskSubject] = useState<string>(defaultSubject);
  const [askExam, setAskExam] = useState<string>('JAMB UTME');
  const [askText, setAskText] = useState('');
  const [askPhotoPreview, setAskPhotoPreview] = useState<string | null>(null);
  const [askPhotoBase64, setAskPhotoBase64] = useState<string | null>(null);
  const [askPhotoMime, setAskPhotoMime] = useState<'image/jpeg' | 'image/png' | 'image/webp' | null>(null);
  const [askPhotoName, setAskPhotoName] = useState<string | null>(null);
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askResult, setAskResult] = useState<{
    solution: GuidedSolution;
    notice: string;
    usedPhoto?: boolean;
  } | null>(null);

  // Load live readiness & verified question bank
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingBank(true);
      try {
        const [progRes, qRes] = await Promise.all([
          apiFetch<{ skillStates: Array<{ skillId: string; status: string }> }>('/api/progress'),
          apiFetch<{
            questions: any[];
            skillCounts?: Record<string, number>;
            totalBankCount?: number;
          }>('/api/questions?limit=60'),
        ]);
        if (!active) return;
        const map: Record<string, string> = {};
        for (const st of progRes.skillStates || []) {
          map[st.skillId] = st.status;
        }
        setReadinessBySkill(map);
        setVerifiedQuestions(qRes.questions || []);
        setSkillCounts(qRes.skillCounts || {});
        setTotalBankCount(qRes.totalBankCount || (qRes.questions || []).length);
      } catch {
        // Non-blocking: static syllabus notes still render cleanly
      } finally {
        if (active) setLoadingBank(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  // Server-side search across the full 9,000+ verified question bank when user types in Search & Ask
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (section !== 'search_ask') return;
    const timer = setTimeout(async () => {
      try {
        const qs = trimmed
          ? `/api/questions?search=${encodeURIComponent(trimmed)}&limit=30`
          : '/api/questions?limit=30';
        const res = await apiFetch<{ questions: any[]; totalBankCount?: number }>(qs);
        setVerifiedQuestions(res.questions || []);
        if (res.totalBankCount) setTotalBankCount(res.totalBankCount);
      } catch {
        // Retain current results if offline
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, section]);

  // Stop speech synthesis cleanly on unmount or section/novel switch
  const stopAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Topics for selected subject, ranked by examWeightPct descending
  const rankedSubjectTopics = useMemo(() => {
    return SEED_SKILLS.filter((sk) => sk.subject === selectedSubject)
      .map((sk) => {
        const note = SYLLABUS_STUDY_NOTES[sk.id];
        const status = readinessBySkill[sk.id] || 'still_to_check';
        const questionCount =
          skillCounts[sk.id] ?? verifiedQuestions.filter((q) => q.skillId === sk.id).length;
        return {
          skill: sk,
          note,
          status,
          weight: note?.examWeightPct ?? 75,
          questionCount,
        };
      })
      .sort((a, b) => b.weight - a.weight);
  }, [selectedSubject, readinessBySkill, skillCounts, verifiedQuestions]);

  // Keep selectedSkillId synced when subject changes
  useEffect(() => {
    if (
      rankedSubjectTopics.length > 0 &&
      !rankedSubjectTopics.some((t) => t.skill.id === selectedSkillId)
    ) {
      setSelectedSkillId(rankedSubjectTopics[0].skill.id);
    }
  }, [rankedSubjectTopics, selectedSkillId]);

  const activeTopic =
    rankedSubjectTopics.find((t) => t.skill.id === selectedSkillId) || rankedSubjectTopics[0];

  // WordLab items for active mode
  const modeItems = useMemo(
    () => WORDLAB_ITEMS.filter((item) => item.mode === wordMode),
    [wordMode]
  );
  const activeWordItem = modeItems[wordIndex % Math.max(1, modeItems.length)];

  const speakText = (text: string, rate = 1.0) => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.rate = rate;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCheckWord = () => {
    if (!activeWordItem || wordSubmitted) return;
    const answer =
      activeWordItem.mode === 'listen_spell' ? spellInput.trim() : selectedWordOption;
    if (!answer) return;

    const isCorrect =
      answer.toLowerCase() === activeWordItem.correctAnswer.trim().toLowerCase();
    setWordSubmitted(true);
    setWordScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
  };

  const handleNextWord = () => {
    setWordIndex((idx) => (idx + 1) % Math.max(1, modeItems.length));
    setSelectedWordOption('');
    setSpellInput('');
    setWordSubmitted(false);
  };

  const handleSaveWordToFlashcards = async (item: WordLabItem) => {
    setSavingCardId(item.id);
    try {
      await apiFetch('/api/flashcards', {
        method: 'POST',
        body: JSON.stringify({
          misconceptionId: `wordlab_${item.id}`,
          subject: 'Use of English',
          skillId: 'eng_oral_stress',
          front: item.targetWord
            ? `Spell & use correctly: ${item.targetWord}`
            : item.prompt,
          back: `${item.correctAnswer} — ${item.explanation}`,
          example: item.examTip,
          source: 'wordlab_english',
        }),
      });
      setSavedCardIds((prev) => ({ ...prev, [item.id]: true }));
    } catch {
      // Keep button retryable
    } finally {
      setSavingCardId(null);
    }
  };

  // Active novel
  const activeNovel =
    LITERATURE_NOVELS.find((n) => n.id === selectedNovelId) || LITERATURE_NOVELS[0];

  // Filtered JAMB courses
  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    return JAMB_COURSES.filter((c) => {
      if (facultyFilter !== 'All Faculties' && c.faculty !== facultyFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.course.toLowerCase().includes(q) ||
        c.faculty.toLowerCase().includes(q) ||
        c.requiredUtme.some((s) => s.toLowerCase().includes(q)) ||
        c.sampleUniversities.toLowerCase().includes(q)
      );
    });
  }, [courseQuery, facultyFilter]);

  const handleAddMissingSubjects = async (courseId: string, missing: string[]) => {
    if (missing.length === 0) return;
    setUpdatingCourseId(courseId);
    setBrochureNotice(null);
    try {
      const merged = Array.from(new Set([...studentSubjects, ...missing]));
      const res = await apiFetch<{ profile: any }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ subjects: merged }),
      });
      onProfileUpdated(res.profile);
      setBrochureNotice(
        `Added ${missing.join(', ')} to your SmartYou study plan.`
      );
    } catch (err: any) {
      setBrochureNotice(err?.message || 'Could not update your subjects right now.');
    } finally {
      setUpdatingCourseId(null);
    }
  };

  // Instant Verified Question & Syllabus Search
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        skills: SEED_SKILLS.slice(0, 6),
        questions: verifiedQuestions.slice(0, 6),
      };
    }
    const matchedSkills = SEED_SKILLS.filter(
      (sk) =>
        sk.name.toLowerCase().includes(q) ||
        sk.subject.toLowerCase().includes(q) ||
        sk.topic.toLowerCase().includes(q) ||
        sk.syllabusRef.toLowerCase().includes(q)
    ).slice(0, 8);

    const matchedQuestions = verifiedQuestions
      .filter(
        (item) =>
          String(item.stem || '').toLowerCase().includes(q) ||
          String(item.subject || '').toLowerCase().includes(q) ||
          String(item.topic || '').toLowerCase().includes(q) ||
          String(item.syllabusRef || '').toLowerCase().includes(q)
      )
      .slice(0, 12);

    return { skills: matchedSkills, questions: matchedQuestions };
  }, [searchQuery, verifiedQuestions]);

  const handlePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAskError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setAskError('Please choose a JPEG, PNG, or WebP photo of your question.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setAskError('Photo must be under 4 MB. Take a closer crop or choose a smaller photo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        setAskError('Could not read the selected image.');
        return;
      }
      setAskPhotoPreview(dataUrl);
      setAskPhotoBase64(dataUrl.slice(commaIdx + 1));
      setAskPhotoMime(file.type as 'image/jpeg' | 'image/png' | 'image/webp');
      setAskPhotoName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const clearPhoto = () => {
    setAskPhotoPreview(null);
    setAskPhotoBase64(null);
    setAskPhotoMime(null);
    setAskPhotoName(null);
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setAskError(null);
    if (!askPhotoBase64 && askText.trim().length < 10) {
      setAskError('Please paste at least 10 characters of the question OR upload a clear photo.');
      return;
    }
    setAskLoading(true);
    try {
      const res = await apiFetch<{ solution: GuidedSolution; notice: string; usedPhoto?: boolean }>('/api/ai/ask', {
        method: 'POST',
        body: JSON.stringify({
          subject: askSubject,
          exam: askExam,
          questionText: askText.trim(),
          imageBase64: askPhotoBase64 || undefined,
          imageMimeType: askPhotoMime || undefined,
        }),
      });
      setAskResult(res);
    } catch (err: any) {
      setAskError(err?.message || 'Could not generate a guided walkthrough right now.');
    } finally {
      setAskLoading(false);
    }
  };

  const navItems: Array<{
    id: HubSection;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'papers',
      label: 'Papers (2000–2026)',
      subtitle: `27 annual papers × ${COVERED_SUBJECTS.length} subjects`,
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      id: 'syllabus',
      label: 'Syllabus & Notes',
      subtitle: 'Exam weight × your readiness',
      icon: <Compass className="h-4 w-4" />,
    },
    {
      id: 'duels',
      label: '1v1 Duels & Board',
      subtitle: 'Timed sprints & class consistency',
      icon: <Swords className="h-4 w-4" />,
    },
    {
      id: 'wordlab',
      label: 'WordLab English',
      subtitle: 'Oral stress, idioms & dictation',
      icon: <Volume2 className="h-4 w-4" />,
    },
    {
      id: 'novels',
      label: 'Novels & Audio',
      subtitle: 'JAMB & WAEC set-books',
      icon: <Headphones className="h-4 w-4" />,
    },
    {
      id: 'brochure',
      label: 'Course Checker',
      subtitle: 'JAMB subject combinations',
      icon: <GraduationCap className="h-4 w-4" />,
    },
    {
      id: 'search_ask',
      label: 'Search & Ask',
      subtitle: 'Verified bank + 5-part solver',
      icon: <HelpCircle className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-6 sy-enter">
      {/* Page Heading */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
            WASSCE &amp; JAMB UTME Study Hub
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
            2000–2026 Papers, Syllabus, Duels &amp; WordLab
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Practise complete annual exam papers from 2000 to 2026 across all {COVERED_SUBJECTS.length}{' '}
            subjects, challenge classmates to 1v1 timed duels, review high-frequency syllabus notes,
            and verify your JAMB subject combination.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            stopAudio();
            selectSection('search_ask');
          }}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start sm:self-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          <HelpCircle className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
          Ask a question
        </button>
      </div>

      {/* Mobile Section Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {navItems.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                stopAudio();
                selectSection(item.id);
              }}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Desktop 2-Column Workspace: Crisp Left Rail + Main Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 space-y-1.5 sticky top-6">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  stopAudio();
                  selectSection(item.id);
                }}
                className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                  active
                    ? 'border-[#0B6E4F]/30 dark:border-emerald-700/60 bg-emerald-50/70 dark:bg-emerald-950/45 text-[#0B6E4F] dark:text-emerald-300'
                    : 'border-transparent bg-transparent text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900 hover:border-slate-200 dark:hover:border-slate-800'
                }`}
              >
                <span className="mt-0.5 shrink-0">{item.icon}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold leading-snug">{item.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.subtitle}</span>
                </span>
              </button>
            );
          })}

          <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Your registered subjects
            </p>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {studentSubjects.length > 0 ? studentSubjects.join(' · ') : 'None selected yet'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Use the Course Checker to match your subjects against Nigerian university requirements.
            </p>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="lg:col-span-9 min-w-0">
          {/* ===================== 0. ANNUAL PAPERS ARCHIVE (2000–2026) ===================== */}
          {section === 'papers' && (
            <React.Suspense fallback={<CardListSkeleton rows={4} />}>
              <PastPapersArchive
                profile={profile}
                onAttemptOrMockSaved={onAttemptOrMockSaved}
              />
            </React.Suspense>
          )}

          {/* ===================== 0B. 1v1 TIMED DUELS & CLASSROOM BOARD ===================== */}
          {section === 'duels' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <DuelsAndLeaderboard
                profile={profile}
                initialDuelCode={initialDuelCode}
                onProfileUpdated={onProfileUpdated}
                onAttemptOrMockSaved={onAttemptOrMockSaved}
              />
            </React.Suspense>
          )}

          {/* ===================== 1. SYLLABUS & SMART STUDY NOTES ===================== */}
          {section === 'syllabus' && (
            <div className="space-y-6">
              {/* Subject Selector */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-950">
                      Most Examined Topics × Your Live Readiness
                    </h2>
                    <p className="text-xs text-slate-600">
                      Ranked by official WASSCE &amp; JAMB syllabus weight alongside your current mastery state.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    {COVERED_SUBJECTS.length} covered subjects · {SEED_SKILLS.length} verified skills
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {COVERED_SUBJECTS.map((subj) => {
                    const active = selectedSubject === subj;
                    const inPlan = studentSubjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setSelectedSubject(subj)}
                        className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {subj}
                        {inPlan && !active ? ' · In plan' : ''}
                      </button>
                    );
                  })}
                </div>

                {/* High-Yield Ranked List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {rankedSubjectTopics.map((item, idx) => {
                    const selected = activeTopic?.skill.id === item.skill.id;
                    const meta = READINESS_META[item.status] || READINESS_META.still_to_check;
                    return (
                      <button
                        key={item.skill.id}
                        type="button"
                        onClick={() => setSelectedSkillId(item.skill.id)}
                        className={`flex flex-col gap-2.5 rounded-xl border p-4 text-left transition-colors ${
                          selected
                            ? 'border-[#0B6E4F] bg-emerald-50/40'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-baseline gap-2.5 min-w-0">
                            <span className="font-mono text-xs font-bold text-[#0B6E4F] tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 leading-snug">
                                {item.skill.name}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {item.note?.examFrequencyLabel || item.skill.topic}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-bold text-slate-900 tabular-nums shrink-0">
                            {item.weight}%
                          </span>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${meta.barClass}`}
                            style={{ width: `${item.weight}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-semibold ${meta.textClass}`}>
                            Your readiness: {meta.label}
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            {item.questionCount} verified item{item.questionCount === 1 ? '' : 's'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Page Smart Study Note */}
              {activeTopic && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        {activeTopic.skill.subject} · {activeTopic.skill.topic} ·{' '}
                        <span className="font-mono">{activeTopic.skill.syllabusRef}</span>
                      </p>
                      <h3 className="mt-1 text-xl font-extrabold text-slate-950">
                        1-Page Study Note: {activeTopic.skill.name}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => onPracticeSkill(activeTopic.skill.id)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09593F] shrink-0"
                    >
                      Practise this topic now
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  {activeTopic.note && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F]">
                          Core exam rule
                        </p>
                        <p className="text-sm leading-relaxed text-slate-800">
                          {activeTopic.note.coreRule}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 space-y-1.5 text-white">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                          Formula / Pattern to remember
                        </p>
                        <p className="font-mono text-sm leading-relaxed text-slate-100">
                          {activeTopic.note.formulaOrPattern}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Inline SVG Concept Diagram (auto-hides if skill has no diagram) */}
                  <ConceptDiagram skillId={activeTopic.skill.id} />

                  {activeTopic.note && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                          Worked exam example
                        </p>
                        <p className="text-sm leading-relaxed text-slate-800">
                          {activeTopic.note.workedExample}
                        </p>
                      </div>

                      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                          Common WAEC / JAMB traps
                        </p>
                        <ul className="space-y-1.5 text-sm text-amber-950 list-disc pl-4">
                          {activeTopic.note.commonTraps.map((trap, i) => (
                            <li key={i}>{trap}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ===================== 2. WORDLAB (USE OF ENGLISH) ===================== */}
          {section === 'wordlab' && activeWordItem && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-950">
                    Adaptive WordLab — Use of English
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Rapid JAMB &amp; WASSCE drills for Oral Stress, Lexis, Idioms, and Listen &amp; Spell — save any tricky word straight to your Flashcards.
                  </p>
                </div>
                <div className="text-xs font-semibold text-slate-700 tabular-nums">
                  Session score:{' '}
                  <strong className="text-[#0B6E4F]">
                    {wordScore.correct}/{wordScore.total}
                  </strong>
                </div>
              </div>

              {/* Mode Selector */}
              <div className="flex flex-wrap gap-2">
                {WORDLAB_MODES.map((m) => {
                  const active = wordMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setWordMode(m.id);
                        setWordIndex(0);
                        setSelectedWordOption('');
                        setSpellInput('');
                        setWordSubmitted(false);
                      }}
                      className={`min-h-[42px] rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Active Drill Card */}
              <div className="rounded-xl border border-slate-200 bg-[#F7F8F6] p-5 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold uppercase tracking-wider">
                    {WORDLAB_MODES.find((m) => m.id === wordMode)?.label}
                  </span>
                  <span className="font-mono tabular-nums">
                    Item {(wordIndex % modeItems.length) + 1} of {modeItems.length}
                  </span>
                </div>

                <p className="text-base font-bold text-slate-950 leading-relaxed">
                  {activeWordItem.prompt}
                </p>

                {/* Listen & Spell Audio Bar */}
                {activeWordItem.mode === 'listen_spell' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          speakText(
                            `${activeWordItem.targetWord}. ${activeWordItem.spokenSentence || ''}`,
                            0.9
                          )
                        }
                        disabled={!speechSupported}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
                      >
                        <Volume2 className="h-4 w-4" />
                        {isSpeaking ? 'Speaking…' : 'Hear word & sentence'}
                      </button>
                      {!speechSupported && (
                        <span className="text-xs text-amber-800">
                          Audio dictation unavailable in this browser — use the sentence clue below.
                        </span>
                      )}
                    </div>

                    {activeWordItem.spokenSentence && (
                      <p className="text-xs text-slate-600">
                        Context clue: “
                        {activeWordItem.spokenSentence.replace(
                          new RegExp(activeWordItem.correctAnswer, 'ig'),
                          '________'
                        )}
                        ”
                      </p>
                    )}

                    <input
                      type="text"
                      value={spellInput}
                      disabled={wordSubmitted}
                      onChange={(e) => setSpellInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCheckWord();
                      }}
                      placeholder="Type the exact spelling here…"
                      className="w-full max-w-md min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-[#0B6E4F] focus:outline-none"
                    />
                  </div>
                )}

                {/* Multiple-Choice Options */}
                {activeWordItem.options && activeWordItem.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeWordItem.options.map((opt) => {
                      const picked = selectedWordOption === opt;
                      const isCorrectOpt = opt === activeWordItem.correctAnswer;
                      let stateStyle =
                        'border-slate-200 bg-white text-slate-800 hover:border-slate-400';
                      if (wordSubmitted) {
                        if (isCorrectOpt) {
                          stateStyle =
                            'border-[#0B6E4F] bg-emerald-50 text-emerald-950 font-semibold';
                        } else if (picked && !isCorrectOpt) {
                          stateStyle = 'border-red-300 bg-red-50 text-red-900';
                        }
                      } else if (picked) {
                        stateStyle =
                          'border-[#0B6E4F] bg-emerald-50/70 text-[#0B6E4F] font-semibold';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={wordSubmitted}
                          onClick={() => setSelectedWordOption(opt)}
                          className={`min-h-[48px] rounded-xl border px-4 py-3 text-left text-sm transition-colors ${stateStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Action Row */}
                {!wordSubmitted ? (
                  <button
                    type="button"
                    onClick={handleCheckWord}
                    disabled={
                      activeWordItem.mode === 'listen_spell'
                        ? !spellInput.trim()
                        : !selectedWordOption
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-40"
                  >
                    Check answer
                  </button>
                ) : (
                  <div className="space-y-4 border-t border-slate-200 pt-4">
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-950">
                        Correct answer:{' '}
                        <span className="text-[#0B6E4F]">{activeWordItem.correctAnswer}</span>
                      </p>
                      <p className="text-sm text-slate-700">{activeWordItem.explanation}</p>
                      <p className="text-xs font-semibold text-slate-600 pt-1">
                        Exam tip: {activeWordItem.examTip}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleNextWord}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09593F]"
                      >
                        Next drill
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        disabled={
                          savingCardId === activeWordItem.id ||
                          Boolean(savedCardIds[activeWordItem.id])
                        }
                        onClick={() => handleSaveWordToFlashcards(activeWordItem)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                      >
                        {savedCardIds[activeWordItem.id] ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-[#0B6E4F]" />
                            Saved to Flashcards
                          </>
                        ) : (
                          <>
                            <Layers className="h-4 w-4 text-[#0B6E4F]" />
                            {savingCardId === activeWordItem.id
                              ? 'Saving…'
                              : 'Save to Flashcards'}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================== 3. JAMB & WAEC NOVELS + AUDIO ===================== */}
          {section === 'novels' && (
            <div className="space-y-5">
              {/* Novel Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LITERATURE_NOVELS.map((novel) => {
                  const active = novel.id === activeNovel.id;
                  return (
                    <button
                      key={novel.id}
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setSelectedNovelId(novel.id);
                      }}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-[#0B6E4F] bg-emerald-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0B6E4F]">
                        {novel.examTag}
                      </p>
                      <p className="mt-1 text-base font-bold text-slate-950">{novel.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {novel.author} · {novel.genre}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Selected Novel Detail & Audio Player */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-5">
                  <div>
                    <p className="text-xs font-semibold text-[#0B6E4F]">
                      {activeNovel.examTag} · {activeNovel.genre}
                    </p>
                    <h2 className="mt-1 text-2xl font-extrabold text-slate-950">
                      {activeNovel.title}
                    </h2>
                    <p className="text-sm text-slate-600">by {activeNovel.author}</p>
                  </div>

                  {/* Audio Read-Aloud Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!speechSupported}
                      onClick={() => {
                        if (isSpeaking) {
                          stopAudio();
                        } else {
                          speakText(activeNovel.audioScript, speechRate);
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
                    >
                      {isSpeaking ? (
                        <>
                          <Pause className="h-4 w-4" />
                          Stop audio summary
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          Listen to summary
                        </>
                      )}
                    </button>

                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1">
                      {[0.9, 1.0, 1.15].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => {
                            setSpeechRate(rate);
                            if (isSpeaking) {
                              speakText(activeNovel.audioScript, rate);
                            }
                          }}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums ${
                            speechRate === rate
                              ? 'bg-white text-[#0B6E4F] shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          {rate}×
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-slate-700">{activeNovel.overview}</p>

                {/* Themes & Key Characters */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Examinable themes
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-800 list-disc pl-4">
                      {activeNovel.themes.map((theme, idx) => (
                        <li key={idx}>{theme}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Key characters
                    </h3>
                    <dl className="space-y-2 text-sm">
                      {activeNovel.characters.map((ch) => (
                        <div key={ch.name}>
                          <dt className="font-bold text-slate-900">{ch.name}</dt>
                          <dd className="text-xs text-slate-600 leading-relaxed">{ch.role}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                {/* Chapter Summaries */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-950">Plot &amp; Section Breakdown</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {activeNovel.chapters.map((ch, idx) => (
                      <div
                        key={ch.title}
                        className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5"
                      >
                        <p className="font-mono text-xs font-bold text-[#0B6E4F]">
                          Part {idx + 1}
                        </p>
                        <p className="text-sm font-bold text-slate-900">{ch.title}</p>
                        <p className="text-xs leading-relaxed text-slate-600">{ch.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Instant Comprehension Self-Check */}
                <div className="space-y-3 border-t border-slate-100 pt-5">
                  <h3 className="text-sm font-bold text-slate-950">
                    Quick Exam Self-Check ({activeNovel.checkQuestions.length} questions)
                  </h3>
                  <div className="space-y-4">
                    {activeNovel.checkQuestions.map((cq, qIdx) => {
                      const key = `${activeNovel.id}_${qIdx}`;
                      const chosen = novelAnswers[key];
                      const isRight = chosen === cq.correct;
                      return (
                        <div
                          key={key}
                          className="rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 space-y-3"
                        >
                          <p className="text-sm font-bold text-slate-900">
                            {qIdx + 1}. {cq.q}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {cq.options.map((opt) => {
                              const picked = chosen === opt;
                              let cls =
                                'border-slate-200 bg-white text-slate-800 hover:border-slate-400';
                              if (chosen) {
                                if (opt === cq.correct) {
                                  cls =
                                    'border-[#0B6E4F] bg-emerald-50 text-emerald-950 font-semibold';
                                } else if (picked) {
                                  cls = 'border-red-300 bg-red-50 text-red-900';
                                }
                              }
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setNovelAnswers((prev) => ({ ...prev, [key]: opt }))
                                  }
                                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-left text-xs transition-colors ${cls}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {chosen && (
                            <p
                              className={`text-xs font-medium ${
                                isRight ? 'text-emerald-900' : 'text-amber-900'
                              }`}
                            >
                              {isRight ? 'Correct: ' : `Answer is "${cq.correct}": `}
                              {cq.why}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================== 4. JAMB BROCHURE & COURSE CHECKER ===================== */}
          {section === 'brochure' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="space-y-1 border-b border-slate-100 pb-4">
                <h2 className="text-xl font-extrabold text-slate-950">
                  JAMB Brochure &amp; Subject-Combination Checker
                </h2>
                <p className="text-xs text-slate-600">
                  Cross-check Nigerian university courses against your SmartYou subjects so you
                  never register a wrong UTME combination.
                </p>
              </div>

              {brochureNotice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
                  {brochureNotice}
                </div>
              )}

              {/* Search + Faculty Filter */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={courseQuery}
                    onChange={(e) => setCourseQuery(e.target.value)}
                    placeholder="Search course, university (e.g. Medicine, Law, UNILAG)…"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none"
                  />
                </div>

                <select
                  aria-label="Filter by faculty"
                  value={facultyFilter}
                  onChange={(e) => setFacultyFilter(e.target.value)}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-[#0B6E4F] focus:outline-none"
                >
                  {FACULTIES.map((fac) => (
                    <option key={fac} value={fac}>
                      {fac}
                    </option>
                  ))}
                </select>
              </div>

              {/* Course Cards */}
              <div className="space-y-3">
                {filteredCourses.map((course) => {
                  const missing = course.requiredUtme.filter(
                    (subj) => !studentSubjects.includes(subj)
                  );
                  const isMatch = missing.length === 0;
                  return (
                    <div
                      key={course.id}
                      className="rounded-xl border border-slate-200 bg-[#F7F8F6] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-xs font-semibold text-slate-500">
                            {course.faculty} · Competitive target{' '}
                            <span className="font-mono font-bold text-slate-900 tabular-nums">
                              {course.competitiveTarget}+/400
                            </span>
                          </p>
                          <h3 className="text-base font-extrabold text-slate-950 mt-0.5">
                            {course.course}
                          </h3>
                        </div>

                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${
                            isMatch ? 'text-[#0B6E4F]' : 'text-amber-800'
                          }`}
                        >
                          {isMatch ? (
                            <>
                              <CheckCircle2 className="h-4 w-4" />
                              Ready match
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="h-4 w-4" />
                              Missing {missing.length} subject{missing.length === 1 ? '' : 's'}
                            </>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                          <p className="font-bold text-slate-900">Compulsory UTME Subjects</p>
                          <p className="text-slate-700">{course.requiredUtme.join(' · ')}</p>
                          <p className="text-slate-500 pt-0.5">{course.optionalUtmeNote}</p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                          <p className="font-bold text-slate-900">O-Level &amp; Sample Schools</p>
                          <p className="text-slate-700">{course.olevelRequirements}</p>
                          <p className="text-slate-500 pt-0.5">
                            Schools: {course.sampleUniversities}
                          </p>
                        </div>
                      </div>

                      {!isMatch && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <p className="text-xs font-medium text-amber-900">
                            Missing from your SmartYou profile:{' '}
                            <strong>{missing.join(', ')}</strong>
                          </p>
                          <button
                            type="button"
                            disabled={updatingCourseId === course.id}
                            onClick={() => handleAddMissingSubjects(course.id, missing)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
                          >
                            {updatingCourseId === course.id
                              ? 'Updating plan…'
                              : 'Add missing subjects to my plan'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {filteredCourses.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No courses matched “{courseQuery}”. Try searching for Medicine, Law, Nursing,
                    Accounting, or Computer Science.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ===================== 5. INSTANT SEARCH & ASK A QUESTION ===================== */}
          {section === 'search_ask' && (
            <div className="space-y-6">
              {/* Instant Verified Bank Search */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-950">
                    Instant Verified Question &amp; Syllabus Search
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Search across all {(totalBankCount || verifiedQuestions.length).toLocaleString()} verified questions and{' '}
                    {SEED_SKILLS.length} WAEC/JAMB skills immediately.
                  </p>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search topic, formula, or keyword (e.g. logarithm, concord, elasticity, Ohm)…"
                    className="w-full min-h-[46px] rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none"
                  />
                </div>

                {loadingBank ? (
                  <p className="text-xs text-slate-500">Loading verified item bank…</p>
                ) : (
                  <div className="space-y-4">
                    {searchResults.skills.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Matching Syllabus Skills ({searchResults.skills.length})
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {searchResults.skills.map((sk) => (
                            <div
                              key={sk.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F7F8F6] p-3"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {sk.name}
                                </p>
                                <p className="text-xs text-slate-500 truncate">
                                  {sk.subject} · {sk.syllabusRef}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onPracticeSkill(sk.id)}
                                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-white border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:border-[#0B6E4F] hover:text-[#0B6E4F] shrink-0"
                              >
                                Practise
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Verified Questions ({searchResults.questions.length} shown)
                      </p>
                      {searchResults.questions.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2">
                          No verified bank item matched “{searchQuery}”. Paste it in the Guided
                          Question Solver below!
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                          {searchResults.questions.map((q) => (
                            <div
                              key={q.id}
                              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between p-3.5"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-[11px] font-semibold text-slate-500">
                                  {q.subject} · {q.topic} · {q.exam}
                                </p>
                                <p className="text-sm font-medium text-slate-900 line-clamp-2">
                                  {q.stem}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onPracticeSkill(q.skillId)}
                                className="inline-flex min-h-[38px] items-center gap-1 self-start sm:self-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-[#0B6E4F] hover:text-[#0B6E4F] shrink-0"
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                Practise skill
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Guided 5-Part Question Solver */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F]">
                      Guided 5-Part Tutor Walkthrough
                    </p>
                    <h2 className="mt-0.5 text-xl font-extrabold text-slate-950">
                      Snap or Paste Any Homework / Past-Paper Question
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      Snap a clear photo of a textbook/notebook problem (even equations or circuit
                      diagrams) or paste it below. SmartYou breaks down the steps, plain-English
                      rule, exam cue, Nigerian analogy, and common trap.
                    </p>
                  </div>
                  <Sparkles className="h-5 w-5 text-[#0B6E4F] shrink-0 mt-1" />
                </div>

                <form onSubmit={handleAskQuestion} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Subject
                      </label>
                      <select
                        value={askSubject}
                        onChange={(e) => setAskSubject(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none"
                      >
                        {COVERED_SUBJECTS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                        <option value="Other WAEC/JAMB Subject">Other WAEC/JAMB Subject</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Exam</label>
                      <select
                        value={askExam}
                        onChange={(e) => setAskExam(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none"
                      >
                        <option value="JAMB UTME">JAMB UTME</option>
                        <option value="WASSCE Theory / Objective">WASSCE Theory / Objective</option>
                      </select>
                    </div>
                  </div>

                  {/* Snap-a-Question Photo Upload */}
                  <div className="rounded-xl border border-dashed border-slate-300 bg-[#F7F8F6] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-slate-800">
                          Snap or upload a question photo (optional)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          JPEG, PNG, or WebP up to 4 MB · works with phone cameras on past-paper booklets
                        </p>
                      </div>
                      <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#0B6E4F] hover:text-[#0B6E4F]">
                        <Camera className="h-4 w-4 text-[#0B6E4F]" />
                        {askPhotoPreview ? 'Change photo' : 'Snap / upload photo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          capture="environment"
                          onChange={handlePhotoSelected}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    {askPhotoPreview && (
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5">
                        <img
                          src={askPhotoPreview}
                          alt="Uploaded homework question preview"
                          className="h-16 w-20 rounded-md object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {askPhotoName || 'Question photo ready'}
                          </p>
                          <p className="text-[11px] text-[#0B6E4F]">
                            Ready — SmartYou will read equations &amp; diagrams directly from this photo.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={clearPhoto}
                          aria-label="Remove uploaded question photo"
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {askPhotoPreview ? 'Optional note (e.g. "Solve part b only")' : 'Paste your question'}
                    </label>
                    <textarea
                      rows={3}
                      value={askText}
                      onChange={(e) => setAskText(e.target.value)}
                      placeholder="Example: A car accelerates uniformly from rest to 20 m/s in 8 seconds. Calculate the distance covered."
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-[#0B6E4F] focus:outline-none"
                    />
                  </div>

                  {askError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
                      {askError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={askLoading}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
                  >
                    <BookMarked className="h-4 w-4" />
                    {askLoading
                      ? askPhotoPreview
                        ? 'Reading photo & building 5-part walkthrough…'
                        : 'Building 5-part walkthrough…'
                      : askPhotoPreview
                        ? 'Solve photo with 5-part walkthrough'
                        : 'Get 5-part guided walkthrough'}
                  </button>
                </form>

                {askResult && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4">
                    <div className="border-b border-emerald-200/70 pb-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F]">
                        1. Direct Answer
                      </p>
                      <p className="mt-1 text-base font-extrabold text-slate-950">
                        {askResult.solution.directAnswer}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        2. Worked Steps
                      </p>
                      <ol className="mt-1.5 space-y-1.5 list-decimal pl-5 text-sm text-slate-800">
                        {askResult.solution.workedSteps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                          3. Plain English Rule
                        </p>
                        <p className="text-slate-800">{askResult.solution.plainEnglish}</p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                          4. Exam Hall Cue
                        </p>
                        <p className="text-slate-800">{askResult.solution.examCue}</p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F]">
                          5. Nigerian Analogy
                        </p>
                        <p className="text-slate-800">{askResult.solution.nigerianAnalogy}</p>
                      </div>
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                          Common Trap to Avoid
                        </p>
                        <p className="text-amber-950">{askResult.solution.commonTrap}</p>
                      </div>
                    </div>

                    <p className="text-[11px] font-medium text-slate-600">
                      {askResult.notice}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
