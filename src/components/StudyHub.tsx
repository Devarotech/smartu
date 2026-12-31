import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Atom,
  BookMarked,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Columns2,
  Compass,
  Download,
  FlaskConical,
  GraduationCap,
  Headphones,
  HelpCircle,
  Layers,
  Pause,
  PenTool,
  Play,
  Printer,
  Search,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  AlertTriangle,
  Calculator,
  Gamepad2,
  Presentation,
  School,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { downloadPrintableSheet } from '../lib/printableExport';
import { SEED_SKILLS } from '../data/seedSkills';

const COVERED_SUBJECTS: string[] = Array.from(new Set(SEED_SKILLS.map((sk) => sk.subject)));
import {
  JAMB_COURSES,
  LITERATURE_NOVELS,
  SYLLABUS_STUDY_NOTES,
  WORDLAB_ITEMS,
  type WordLabItem,
} from '../data/studyHubData';
import { evaluateCourseEligibility } from '../engine/courseEligibility';
import { ConceptDiagram } from './ConceptDiagram';
import { MathFormulaText } from './MathFormulaText';
import { ReferenceDrawer } from './ReferenceDrawer';
import { CardListSkeleton } from './UiPrimitives';

const PastPapersArchive = React.lazy(() =>
  import('./PastPapersArchive').then((m) => ({ default: m.PastPapersArchive }))
);
const DuelsAndLeaderboard = React.lazy(() =>
  import('./DuelsAndLeaderboard').then((m) => ({ default: m.DuelsAndLeaderboard }))
);
const WaecEssayStudio = React.lazy(() =>
  import('./WaecEssayStudio').then((m) => ({ default: m.WaecEssayStudio }))
);
const WaecPracticalLabs = React.lazy(() =>
  import('./WaecPracticalLabs').then((m) => ({ default: m.WaecPracticalLabs }))
);
const LinkedPassageReader = React.lazy(() =>
  import('./LinkedPassageReader').then((m) => ({ default: m.LinkedPassageReader }))
);
const WeeklyChallengeAndCutoff = React.lazy(() =>
  import('./WeeklyChallengeAndCutoff').then((m) => ({ default: m.WeeklyChallengeAndCutoff }))
);
const CommuteAudioDrill = React.lazy(() =>
  import('./CommuteAudioDrill').then((m) => ({ default: m.CommuteAudioDrill }))
);
const AiStudyStudio = React.lazy(() =>
  import('./AiStudyStudio').then((m) => ({ default: m.AiStudyStudio }))
);
const SmartBoardTeacher = React.lazy(() =>
  import('./SmartBoardTeacher').then((m) => ({ default: m.SmartBoardTeacher }))
);
const FormulaVault = React.lazy(() =>
  import('./FormulaVault').then((m) => ({ default: m.FormulaVault }))
);
const PostUtmeHub = React.lazy(() =>
  import('./PostUtmeHub').then((m) => ({ default: m.PostUtmeHub }))
);
const NigerianCbtArcade = React.lazy(() =>
  import('./NigerianCbtArcade').then((m) => ({ default: m.NigerianCbtArcade }))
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

export type HubSection =
  | 'papers'
  | 'post_utme'
  | 'essays'
  | 'labs'
  | 'passages'
  | 'weekly'
  | 'audio_drill'
  | 'arcade'
  | 'syllabus'
  | 'smartboard'
  | 'formulas'
  | 'duels'
  | 'wordlab'
  | 'novels'
  | 'brochure'
  | 'search_ask'
  | 'ai_studio';

interface GuidedSolution {
  verdictOnStudentAttempt: string;
  examinerFocus: string;
  directAnswer: string;
  workedSteps: string[];
  plainEnglish: string;
  optionBreakdown: Array<{ option: string; verdict: 'correct' | 'wrong'; reason: string }>;
  examCue: string;
  commonTrap: string;
  watchOutAction: string;
  nigerianAnalogy: string;
  analogyBoundary: string;
  memoryTrick: string;
  keyTakeaway: string;
  checkUnderstanding: {
    label: string;
    prompt: string;
    answer: string;
  };
}

const READINESS_META: Record<
  string,
  { label: string; textClass: string; barClass: string }
> = {
  priority: {
    label: 'Priority',
    textClass: 'text-amber-800 dark:text-amber-400',
    barClass: 'bg-amber-600 dark:bg-amber-500',
  },
  developing: {
    label: 'Developing',
    textClass: 'text-sky-800 dark:text-sky-400',
    barClass: 'bg-sky-600 dark:bg-sky-500',
  },
  strong: {
    label: 'Strong',
    textClass: 'text-[#0B6E4F] dark:text-emerald-400',
    barClass: 'bg-[#0B6E4F] dark:bg-emerald-500',
  },
  still_to_check: {
    label: 'Still to check',
    textClass: 'text-slate-600 dark:text-slate-400',
    barClass: 'bg-slate-400 dark:bg-slate-600',
  },
};

const WORDLAB_MODES: Array<{ id: WordLabItem['mode']; label: string }> = [
  { id: 'oral_stress', label: 'Oral Stress' },
  { id: 'phonetics_rhyme', label: 'Phonetics & Rhyme' },
  { id: 'emphatic_stress', label: 'Emphatic Stress' },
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
  const [refDrawerOpen, setRefDrawerOpen] = useState(false);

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
  const [scoredWordIds, setScoredWordIds] = useState<Record<string, boolean>>({});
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
  const [askStudentAttempt, setAskStudentAttempt] = useState('');
  const [revealCheckAnswer, setRevealCheckAnswer] = useState(false);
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
    // Score each unique WordLab item once per session so cycling never inflates accuracy
    if (!scoredWordIds[activeWordItem.id]) {
      setScoredWordIds((prev) => ({ ...prev, [activeWordItem.id]: true }));
      setWordScore((prev) => ({
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
      }));
    }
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
    setRevealCheckAnswer(false);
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
          studentAttempt: askStudentAttempt.trim() || undefined,
          imageBase64: askPhotoBase64 || undefined,
          imageMimeType: askPhotoMime || undefined,
        }),
      });
      setAskResult(res);
    } catch (err: any) {
      setAskError(err?.message || 'Could not generate a guided 9-part review right now.');
    } finally {
      setAskLoading(false);
    }
  };

  type PillarId = 'exam_prep' | 'revision' | 'sprints';

  const navPillars: Array<{
    id: PillarId;
    title: string;
    shortTitle: string;
    items: Array<{
      id: HubSection;
      label: string;
      subtitle: string;
      icon: React.ReactNode;
    }>;
  }> = [
    {
      id: 'exam_prep',
      title: 'Exam Prep & Labs',
      shortTitle: 'Papers & Labs',
      items: [
        {
          id: 'papers',
          label: 'Exam & Practice Papers',
          subtitle: '27 syllabus sets + licensed & uploads',
          icon: <Calendar className="h-4 w-4" />,
        },
        {
          id: 'post_utme',
          label: 'Post-UTME & NECO',
          subtitle: '12 uni calculators, drills & dates',
          icon: <School className="h-4 w-4" />,
        },
        {
          id: 'essays',
          label: 'WAEC Essay Studio',
          subtitle: '50-mark COEMA grading & fixes',
          icon: <PenTool className="h-4 w-4" />,
        },
        {
          id: 'labs',
          label: 'WAEC Practical Labs',
          subtitle: '6 Physics, Chem & Bio Paper 3 labs',
          icon: <FlaskConical className="h-4 w-4" />,
        },
        {
          id: 'passages',
          label: 'Linked Passages',
          subtitle: 'Split-pane comprehension & tables',
          icon: <Columns2 className="h-4 w-4" />,
        },
      ],
    },
    {
      id: 'revision',
      title: 'Guided Revision & English',
      shortTitle: 'Notes & AI Board',
      items: [
        {
          id: 'smartboard',
          label: 'SmartBoard AI',
          subtitle: 'Chalkboard classes + oral /10 grader',
          icon: <Presentation className="h-4 w-4" />,
        },
        {
          id: 'formulas',
          label: 'Formula Vault',
          subtitle: 'Symbol meanings & infinite examples',
          icon: <Calculator className="h-4 w-4" />,
        },
        {
          id: 'syllabus',
          label: 'Syllabus & Notes',
          subtitle: '56 printable 1-page topic notes',
          icon: <Compass className="h-4 w-4" />,
        },
        {
          id: 'wordlab',
          label: 'WordLab English',
          subtitle: 'Test of Orals, phonetics & dictation',
          icon: <Volume2 className="h-4 w-4" />,
        },
        {
          id: 'novels',
          label: 'Novels & Audio',
          subtitle: '2026–2030 WAEC & JAMB set-books',
          icon: <BookMarked className="h-4 w-4" />,
        },
        {
          id: 'search_ask',
          label: 'Search & Ask',
          subtitle: 'Verified bank + 9-part tutor',
          icon: <HelpCircle className="h-4 w-4" />,
        },
        {
          id: 'ai_studio',
          label: 'AI Docs & Cloud',
          subtitle: 'PDF/Office, embeddings, rubric & research',
          icon: <Sparkles className="h-4 w-4" />,
        },
      ],
    },
    {
      id: 'sprints',
      title: 'Sprints, Games & Admissions',
      shortTitle: 'Mocks & Games',
      items: [
        {
          id: 'arcade',
          label: 'Nigerian CBT Arcade',
          subtitle: 'Danfo Dash, Penalty Shootout & Ijapa',
          icon: <Gamepad2 className="h-4 w-4" />,
        },
        {
          id: 'weekly',
          label: 'Weekly Mock & Cutoff',
          subtitle: 'National sprint & 12-uni cutoff',
          icon: <Trophy className="h-4 w-4" />,
        },
        {
          id: 'duels',
          label: '1v1 Duels & Board',
          subtitle: 'Timed sprints & class consistency',
          icon: <Swords className="h-4 w-4" />,
        },
        {
          id: 'audio_drill',
          label: '5-Min Audio Drill',
          subtitle: 'Hands-free commute voice revision',
          icon: <Headphones className="h-4 w-4" />,
        },
        {
          id: 'brochure',
          label: 'Course Checker',
          subtitle: 'JAMB subject combinations',
          icon: <GraduationCap className="h-4 w-4" />,
        },
      ],
    },
  ];

  const activePillar =
    navPillars.find((p) => p.items.some((item) => item.id === section)) || navPillars[0];

  return (
    <div className="space-y-6 sy-enter">
      {/* Page Heading */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
            WASSCE &amp; JAMB UTME Study Hub
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
            Papers, Essay Studio, Practical Labs &amp; Drills
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Practise syllabus-aligned paper sets and licensed past papers across {COVERED_SUBJECTS.length} subjects, get 50-mark WAEC COEMA essay grading, run interactive Paper 3 practical labs, and benchmark against national weekly mocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setRefDrawerOpen(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Atom className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
            Periodic Table &amp; Formulas
          </button>
          <button
            type="button"
            onClick={() => {
              stopAudio();
              selectSection('search_ask');
            }}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <HelpCircle className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
            Ask a question
          </button>
        </div>
      </div>

      {/* Mobile Categorised 3-Pillar Navigation (3 pillars + 4 focused tools, zero cramped scroll) */}
      <div className="no-print space-y-3 lg:hidden">
        <div
          role="tablist"
          aria-label="Study Hub categories"
          className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1"
        >
          {navPillars.map((pillar) => {
            const isActivePillar = pillar.id === activePillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                aria-selected={isActivePillar}
                onClick={() => {
                  stopAudio();
                  if (!isActivePillar) {
                    selectSection(pillar.items[0].id);
                  }
                }}
                className={`min-h-[40px] rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition-colors ${
                  isActivePillar
                    ? 'bg-[#0B6E4F] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {pillar.shortTitle}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {activePillar.items.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  stopAudio();
                  selectSection(item.id);
                }}
                className={`flex min-h-[46px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop 2-Column Workspace: Categorised 3-Pillar Left Rail + Main Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="no-print hidden lg:block lg:col-span-3 space-y-4 sticky top-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 divide-y divide-slate-100 dark:divide-slate-800">
            {navPillars.map((pillar, pIdx) => (
              <div key={pillar.id} className={pIdx === 0 ? 'pb-3' : 'pt-3 pb-3 last:pb-0'}>
                <p className="px-2.5 pb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  {pillar.title}
                </p>
                <div className="space-y-1">
                  {pillar.items.map((item) => {
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          stopAudio();
                          selectSection(item.id);
                        }}
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-2.5 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#0B6E4F]/30 dark:border-emerald-700/60 bg-emerald-50/70 dark:bg-emerald-950/45 text-[#0B6E4F] dark:text-emerald-300'
                            : 'border-transparent bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">{item.icon}</span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold leading-snug">{item.label}</span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                            {item.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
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

          {/* ===================== 0C. WAEC ENGLISH ESSAY COEMA STUDIO ===================== */}
          {section === 'essays' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <WaecEssayStudio />
            </React.Suspense>
          )}

          {/* ===================== 0D. INTERACTIVE WAEC PRACTICAL LABS ===================== */}
          {section === 'labs' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <WaecPracticalLabs />
            </React.Suspense>
          )}

          {/* ===================== 0E. LINKED PASSAGES SPLIT READER ===================== */}
          {section === 'passages' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <LinkedPassageReader />
            </React.Suspense>
          )}

          {/* ===================== 0F. WEEKLY NATIONAL MOCK & CUTOFF SIMULATOR ===================== */}
          {section === 'weekly' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <WeeklyChallengeAndCutoff />
            </React.Suspense>
          )}

          {/* ===================== 0G. 5-MIN COMMUTE AUDIO DRILL ===================== */}
          {section === 'audio_drill' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <CommuteAudioDrill />
            </React.Suspense>
          )}

          {/* ===================== 0H. AI DOCS, SEMANTIC MATCH, DECISIONS & CLOUD STUDIO ===================== */}
          {section === 'ai_studio' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <AiStudyStudio
                profile={profile}
                onPracticeSkill={onPracticeSkill}
              />
            </React.Suspense>
          )}

          {/* ===================== 0I. SMARTBOARD CHALKBOARD AI TEACHER & ORAL PARTNER ===================== */}
          {section === 'smartboard' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <SmartBoardTeacher />
            </React.Suspense>
          )}

          {/* ===================== 0J. INTERACTIVE FORMULA VAULT ===================== */}
          {section === 'formulas' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <FormulaVault />
            </React.Suspense>
          )}

          {/* ===================== 0K. POST-UTME & NECO UNIVERSITY SCREENING HUB ===================== */}
          {section === 'post_utme' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <PostUtmeHub />
            </React.Suspense>
          )}

          {/* ===================== 0L. NIGERIAN CBT ARCADE (DANFO DASH & PENALTY SHOOTOUT) ===================== */}
          {section === 'arcade' && (
            <React.Suspense fallback={<CardListSkeleton rows={3} />}>
              <NigerianCbtArcade verifiedQuestions={verifiedQuestions} />
            </React.Suspense>
          )}

          {/* ===================== 1. SYLLABUS & SMART STUDY NOTES ===================== */}
          {section === 'syllabus' && (
            <div className="space-y-6">
              {/* Subject Selector */}
              <div className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-950 dark:text-slate-50">
                      Most Examined Topics × Your Live Readiness
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Ranked by official WASSCE &amp; JAMB syllabus weight alongside your current mastery state.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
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
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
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
                            ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/40'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-baseline gap-2.5 min-w-0">
                            <span className="font-mono text-xs font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                                {item.skill.name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {item.note?.examFrequencyLabel || item.skill.topic}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                            {item.weight}%
                          </span>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${meta.barClass}`}
                            style={{ width: `${item.weight}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-semibold ${meta.textClass}`}>
                            Your readiness: {meta.label}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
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
                <div className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {activeTopic.skill.subject} · {activeTopic.skill.topic} ·{' '}
                        <span className="font-mono">{activeTopic.skill.syllabusRef}</span>
                      </p>
                      <h3 className="mt-1 text-xl font-extrabold text-slate-950 dark:text-slate-50">
                        1-Page Study Note: {activeTopic.skill.name}
                      </h3>
                    </div>

                    <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const note = activeTopic.note;
                          downloadPrintableSheet({
                            filename: `smartyou-note-${activeTopic.skill.id}`,
                            title: `1-Page Study Note: ${activeTopic.skill.name}`,
                            subtitle: `${activeTopic.skill.subject} · ${activeTopic.skill.topic} · ${activeTopic.skill.syllabusRef}`,
                            sections: [
                              {
                                heading: 'Exam Weight & Frequency',
                                body: note
                                  ? `${note.examFrequencyLabel} (${note.examWeightPct}% syllabus weight)`
                                  : activeTopic.skill.description,
                              },
                              { heading: 'Core Exam Rule', body: note?.coreRule || activeTopic.skill.description },
                              { heading: 'Formula / Pattern to Remember', body: note?.formulaOrPattern || '', mono: true },
                              { heading: 'Worked Example', body: note?.workedExample || '' },
                              {
                                heading: 'Common Exam Traps',
                                body: note?.commonTraps?.length
                                  ? note.commonTraps.map((t, idx) => `${idx + 1}. ${t}`).join('\n')
                                  : '',
                              },
                            ],
                          });
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 whitespace-nowrap"
                      >
                        <Download className="h-4 w-4" />
                        Download Sheet
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 whitespace-nowrap"
                      >
                        <Printer className="h-4 w-4" />
                        Print / PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => onPracticeSkill(activeTopic.skill.id)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09593F] whitespace-nowrap"
                      >
                        Practise this topic now
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {activeTopic.note && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-4 space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                          Core exam rule
                        </p>
                        <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                          {activeTopic.note.coreRule}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 p-4 space-y-1.5 text-white">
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
                      <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/35 p-4 space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                          Worked exam example
                        </p>
                        <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                          {activeTopic.note.workedExample}
                        </p>
                      </div>

                      <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/35 p-4 space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                          Common WAEC / JAMB traps
                        </p>
                        <ul className="space-y-1.5 text-sm text-amber-950 dark:text-amber-100 list-disc pl-4">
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
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-950 dark:text-slate-50">
                    Adaptive WordLab — Use of English
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Rapid JAMB &amp; WAEC Paper 3 Test of Orals drills for Word Stress, Phonetics &amp; Rhyme, Emphatic Stress, Lexis, Idioms, and Listen &amp; Spell — save any tricky word straight to your Flashcards.
                  </p>
                </div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  Session score:{' '}
                  <strong className="text-[#0B6E4F] dark:text-emerald-400">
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
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Active Drill Card */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-5 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold uppercase tracking-wider">
                    {WORDLAB_MODES.find((m) => m.id === wordMode)?.label}
                  </span>
                  <span className="font-mono tabular-nums">
                    Item {(wordIndex % modeItems.length) + 1} of {modeItems.length}
                  </span>
                </div>

                <p className="text-base font-bold text-slate-950 dark:text-slate-50 leading-relaxed">
                  {activeWordItem.prompt}
                </p>

                {/* Pronunciation Audio Button for Phonetics & Emphatic Stress */}
                {activeWordItem.mode !== 'listen_spell' &&
                  (activeWordItem.spokenSentence || activeWordItem.targetWord) &&
                  (speechSupported ? (
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(
                            activeWordItem.spokenSentence || activeWordItem.targetWord || '',
                            0.92
                          )
                        }
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-[#0B6E4F] dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {isSpeaking ? 'Speaking…' : 'Hear standard pronunciation'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Voice pronunciation is unavailable on this browser — use the phonetic symbols and prompt above.
                    </p>
                  ))}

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
                        <span className="text-xs text-amber-800 dark:text-amber-300">
                          Audio dictation unavailable in this browser — use the sentence clue below.
                        </span>
                      )}
                    </div>

                    {activeWordItem.spokenSentence && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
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
                      className="w-full max-w-md min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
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
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-500';
                      if (wordSubmitted) {
                        if (isCorrectOpt) {
                          stateStyle =
                            'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-semibold';
                        } else if (picked && !isCorrectOpt) {
                          stateStyle = 'border-red-300 dark:border-rose-700 bg-red-50 dark:bg-rose-950/50 text-red-900 dark:text-rose-200';
                        }
                      } else if (picked) {
                        stateStyle =
                          'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-[#0B6E4F] dark:text-emerald-300 font-semibold';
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
                  <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-4">
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-950 dark:text-slate-50">
                        Correct answer:{' '}
                        <span className="text-[#0B6E4F] dark:text-emerald-400">{activeWordItem.correctAnswer}</span>
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{activeWordItem.explanation}</p>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 pt-1">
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
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
                      >
                        {savedCardIds[activeWordItem.id] ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                            Saved to Flashcards
                          </>
                        ) : (
                          <>
                            <Layers className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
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
                          ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/40'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                        {novel.examTag}
                      </p>
                      <p className="mt-1 text-base font-bold text-slate-950 dark:text-slate-50">{novel.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {novel.author} · {novel.genre}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Selected Novel Detail & Audio Player */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 dark:border-slate-800 pb-5">
                  <div>
                    <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                      {activeNovel.examTag} · {activeNovel.genre}
                    </p>
                    <h2 className="mt-1 text-2xl font-extrabold text-slate-950 dark:text-slate-50">
                      {activeNovel.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">by {activeNovel.author}</p>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                        Syllabus verified ({activeNovel.lastVerified}):
                      </span>{' '}
                      {activeNovel.syllabusCycle} · {activeNovel.coverageNote}.
                    </p>
                  </div>

                  {/* Audio Read-Aloud Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {speechSupported ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (isSpeaking) {
                              stopAudio();
                            } else {
                              speakText(activeNovel.audioScript, speechRate);
                            }
                          }}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09593F]"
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

                        <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-1">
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
                                  ? 'bg-white dark:bg-slate-800 text-[#0B6E4F] dark:text-emerald-400 shadow-xs'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {rate}×
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Browser audio unavailable — read the full text summary below.
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{activeNovel.overview}</p>

                {/* Themes & Key Characters */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-4 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Examinable themes
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-800 dark:text-slate-200 list-disc pl-4">
                      {activeNovel.themes.map((theme, idx) => (
                        <li key={idx}>{theme}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-4 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Key characters
                    </h3>
                    <dl className="space-y-2 text-sm">
                      {activeNovel.characters.map((ch) => (
                        <div key={ch.name}>
                          <dt className="font-bold text-slate-900 dark:text-slate-100">{ch.name}</dt>
                          <dd className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{ch.role}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                {/* Chapter Summaries */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-950 dark:text-slate-50">Plot &amp; Section Breakdown</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {activeNovel.chapters.map((ch, idx) => (
                      <div
                        key={ch.title}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-1.5"
                      >
                        <p className="font-mono text-xs font-bold text-[#0B6E4F] dark:text-emerald-400">
                          Part {idx + 1}
                        </p>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{ch.title}</p>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{ch.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Instant Comprehension Self-Check */}
                <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5">
                  <h3 className="text-sm font-bold text-slate-950 dark:text-slate-50">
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
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-4 space-y-3"
                        >
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {qIdx + 1}. {cq.q}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {cq.options.map((opt) => {
                              const picked = chosen === opt;
                              let cls =
                                'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-500';
                              if (chosen) {
                                if (opt === cq.correct) {
                                  cls =
                                    'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-semibold';
                                } else if (picked) {
                                  cls = 'border-red-300 dark:border-rose-700 bg-red-50 dark:bg-rose-950/50 text-red-900 dark:text-rose-200';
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
                                isRight ? 'text-emerald-900 dark:text-emerald-300' : 'text-amber-900 dark:text-amber-300'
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
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-4">
                <h2 className="text-xl font-extrabold text-slate-950 dark:text-slate-50">
                  JAMB Brochure &amp; Subject-Combination Checker
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Cross-check Nigerian university courses against your SmartYou subjects so you
                  never register a wrong UTME combination.
                </p>
              </div>

              {brochureNotice && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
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
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
                  />
                </div>

                <select
                  aria-label="Filter by faculty"
                  value={facultyFilter}
                  onChange={(e) => setFacultyFilter(e.target.value)}
                  className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
                >
                  {FACULTIES.map((fac) => (
                    <option key={fac} value={fac}>
                      {fac}
                    </option>
                  ))}
                </select>
              </div>

              {/* Source Verification & Institutional Caveat Banner */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Checked against <strong className="text-slate-900 dark:text-slate-100">2025/2026 JAMB IBASS Brochure</strong> (compulsory subjects + required elective slots). Requirements and cut-offs vary by institution—always confirm your target school on{' '}
                  <a
                    href="https://ibass.jamb.gov.ng"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#0B6E4F] dark:text-emerald-400 underline underline-offset-2"
                  >
                    ibass.jamb.gov.ng
                  </a>
                  .
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Last verified: 2026-02-20
                </span>
              </div>

              {/* Course Cards */}
              <div className="space-y-3">
                {filteredCourses.map((course) => {
                  const evalResult = evaluateCourseEligibility(course, studentSubjects);
                  const isMatch = evalResult.isEligible;
                  return (
                    <div
                      key={course.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {course.faculty} · Indicative competitive target{' '}
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                              {course.competitiveTarget}+/400
                            </span>{' '}
                            <span className="font-normal text-slate-400">
                              ({course.admissionCycle})
                            </span>
                          </p>
                          <h3 className="text-base font-extrabold text-slate-950 dark:text-slate-50 mt-0.5">
                            {course.course}
                          </h3>
                        </div>

                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${
                            isMatch ? 'text-[#0B6E4F] dark:text-emerald-400' : 'text-amber-800 dark:text-amber-400'
                          }`}
                        >
                          {isMatch ? (
                            <>
                              <CheckCircle2 className="h-4 w-4" />
                              {evalResult.statusLabel}
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="h-4 w-4" />
                              {evalResult.statusLabel}
                            </>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5">
                          <p className="font-bold text-slate-900 dark:text-slate-100">
                            UTME Subjects (Compulsory + Electives)
                          </p>
                          <p className="text-slate-700 dark:text-slate-300">
                            <span className="font-semibold">Compulsory:</span>{' '}
                            {course.requiredUtme.join(' · ')}
                          </p>
                          {course.electiveSlots > 0 && (
                            <p className="text-slate-700 dark:text-slate-300">
                              <span className="font-semibold">
                                Required electives ({evalResult.matchedElectives.length}/{course.electiveSlots} met):
                              </span>{' '}
                              Any {course.electiveSlots} from {course.electivePool.join(', ')}
                            </p>
                          )}
                          <p className="text-slate-500 dark:text-slate-400 pt-0.5">{course.optionalUtmeNote}</p>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5">
                          <p className="font-bold text-slate-900 dark:text-slate-100">
                            O-Level, Schools &amp; Institutional Note
                          </p>
                          <p className="text-slate-700 dark:text-slate-300">{course.olevelRequirements}</p>
                          <p className="text-slate-500 dark:text-slate-400">
                            Sample schools: {course.sampleUniversities}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                            Note: {course.institutionCaveat}{' '}
                            <a
                              href={course.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-[#0B6E4F] dark:text-emerald-400 underline underline-offset-2"
                            >
                              Verify on JAMB IBASS
                            </a>{' '}
                            · Verified {course.lastVerified}
                          </p>
                        </div>
                      </div>

                      {!isMatch && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <p className="text-xs font-medium text-amber-900 dark:text-amber-300">
                            Missing from your SmartYou profile:{' '}
                            <strong>{evalResult.missingSummaryText}</strong>
                          </p>
                          {evalResult.suggestedSubjectsToAdd.length > 0 && (
                            <button
                              type="button"
                              disabled={updatingCourseId === course.id}
                              onClick={() =>
                                handleAddMissingSubjects(
                                  course.id,
                                  evalResult.suggestedSubjectsToAdd
                                )
                              }
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
                            >
                              {updatingCourseId === course.id
                                ? 'Updating plan…'
                                : `Add ${evalResult.suggestedSubjectsToAdd.join(' + ')} to my plan`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {filteredCourses.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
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
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-950 dark:text-slate-50">
                    Instant Verified Question &amp; Syllabus Search
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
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
                    className="w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
                  />
                </div>

                {loadingBank ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Loading verified item bank…</p>
                ) : (
                  <div className="space-y-4">
                    {searchResults.skills.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Matching Syllabus Skills ({searchResults.skills.length})
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {searchResults.skills.map((sk) => (
                            <div
                              key={sk.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-3"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {sk.name}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {sk.subject} · {sk.syllabusRef}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onPracticeSkill(sk.id)}
                                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[#0B6E4F] hover:text-[#0B6E4F] dark:hover:text-emerald-400 shrink-0"
                              >
                                Practise
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Verified Questions ({searchResults.questions.length} shown)
                      </p>
                      {searchResults.questions.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                          No verified bank item matched “{searchQuery}”. Paste it in the Guided
                          Question Solver below!
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                          {searchResults.questions.map((q) => (
                            <div
                              key={q.id}
                              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between p-3.5"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                  {q.subject} · {q.topic} · {q.exam}
                                </p>
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                                  {q.stem}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onPracticeSkill(q.skillId)}
                                className="inline-flex min-h-[38px] items-center gap-1 self-start sm:self-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[#0B6E4F] hover:text-[#0B6E4F] dark:hover:text-emerald-400 shrink-0"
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

              {/* Guided 9-Part Master Prompt Question Tutor */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                      Full 9-Part Tutor Walkthrough
                    </p>
                    <h2 className="mt-0.5 text-xl font-extrabold text-slate-950 dark:text-white">
                      Snap or Paste Any Past-Paper / Homework Question
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      Upload a photo or paste a question along with the option you picked (e.g. “I picked B”). SmartYou reviews your attempt, explains why every option works or fails, gives a Nigerian analogy, memory trick, key takeaway, and an Original Practice follow-up.
                    </p>
                  </div>
                  <Sparkles className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0 mt-1" />
                </div>

                <form onSubmit={handleAskQuestion} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Subject
                      </label>
                      <select
                        value={askSubject}
                        onChange={(e) => setAskSubject(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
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
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Exam</label>
                      <select
                        value={askExam}
                        onChange={(e) => setAskExam(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
                      >
                        <option value="JAMB UTME">JAMB UTME</option>
                        <option value="WASSCE Theory / Objective">WASSCE Theory / Objective</option>
                      </select>
                    </div>
                  </div>

                  {/* Snap-a-Question Photo Upload */}
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-[#F7F8F6] dark:bg-slate-800/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Snap or upload a question photo (optional)
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          JPEG, PNG, or WebP up to 4 MB · works with phone cameras on past-paper booklets
                        </p>
                      </div>
                      <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F]">
                        <Camera className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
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
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5">
                        <img
                          src={askPhotoPreview}
                          alt="Uploaded homework question preview"
                          className="h-16 w-20 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {askPhotoName || 'Question photo ready'}
                          </p>
                          <p className="text-[11px] text-[#0B6E4F] dark:text-emerald-400">
                            Ready — SmartYou will read equations, options &amp; diagrams directly from this photo.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={clearPhoto}
                          aria-label="Remove uploaded question photo"
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-red-50 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {askPhotoPreview ? 'Optional note (e.g. "Explain every option")' : 'Paste your question and options'}
                    </label>
                    <textarea
                      rows={3}
                      value={askText}
                      onChange={(e) => setAskText(e.target.value)}
                      placeholder="Example: A car accelerates uniformly from rest to 20 m/s in 8 seconds. Calculate the distance covered. A. 40 m  B. 80 m  C. 160 m  D. 320 m"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Your answer or working (optional — e.g. “I picked C” or “I used s = v × t”)
                    </label>
                    <input
                      type="text"
                      maxLength={350}
                      value={askStudentAttempt}
                      onChange={(e) => setAskStudentAttempt(e.target.value)}
                      placeholder="Share your pick or rough step so SmartYou can review it first..."
                      className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
                    />
                  </div>

                  {askError && (
                    <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-semibold text-red-800 dark:text-red-200">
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
                        ? 'Reading photo & building 9-part review…'
                        : 'Building 9-part review…'
                      : askPhotoPreview
                        ? 'Review photo (Full 9-Part Guide)'
                        : 'Get full 9-part tutor review'}
                  </button>
                </form>

                {askResult && (
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 space-y-4">
                    {/* 1. Verdict & Direct Answer */}
                    <div className="border-b border-emerald-200/70 dark:border-emerald-800/60 pb-3 space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                        1. Your Attempt &amp; Verdict
                      </p>
                      {askResult.solution.verdictOnStudentAttempt && (
                        <p className="text-sm text-slate-800 dark:text-slate-200">
                          <MathFormulaText text={askResult.solution.verdictOnStudentAttempt} />
                        </p>
                      )}
                      <p className="text-base font-extrabold text-slate-950 dark:text-white">
                        Answer: <MathFormulaText text={askResult.solution.directAnswer} />
                      </p>
                    </div>

                    {/* 2. What the Examiner is Testing */}
                    {askResult.solution.examinerFocus && (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-1 text-sm">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                          2. What the Examiner Is Testing
                        </p>
                        <p className="text-slate-800 dark:text-slate-200">
                          <MathFormulaText text={askResult.solution.examinerFocus} />
                        </p>
                        {askResult.solution.examCue && (
                          <p className="text-xs text-[#0B6E4F] dark:text-emerald-400 font-semibold">
                            Exam cue: {askResult.solution.examCue}
                          </p>
                        )}
                      </div>
                    )}

                    {/* 3. Why the Correct Answer Works */}
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        3. Why the Correct Answer Works (Worked Steps)
                      </p>
                      <p className="text-sm text-slate-800 dark:text-slate-200">
                        <MathFormulaText text={askResult.solution.plainEnglish} />
                      </p>
                      <ol className="space-y-1.5 list-decimal pl-5 text-sm text-slate-800 dark:text-slate-200">
                        {askResult.solution.workedSteps.map((step, i) => (
                          <li key={i}>
                            <MathFormulaText text={step} />
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* 4. Why Every Other Option Fails */}
                    {askResult.solution.optionBreakdown?.length > 0 && (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                          4. Option-by-Option Breakdown
                        </p>
                        <div className="space-y-2">
                          {askResult.solution.optionBreakdown.map((item, idx) => (
                            <div
                              key={`${item.option}-${idx}`}
                              className={`rounded-lg border p-2.5 text-xs ${
                                item.verdict === 'correct'
                                  ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <span className="font-bold">
                                Option {item.option} ({item.verdict === 'correct' ? 'Correct' : 'Incorrect'}):
                              </span>{' '}
                              <MathFormulaText text={item.reason} />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 5 & 6. Watch Out Next Time + Real-Life Nigerian Analogy */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/35 p-3.5 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                          5. What to Watch Out For Next Time
                        </p>
                        <p className="text-amber-950 dark:text-amber-100">
                          <MathFormulaText text={askResult.solution.commonTrap} />
                        </p>
                        {askResult.solution.watchOutAction && (
                          <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 pt-1">
                            Next-time check: {askResult.solution.watchOutAction}
                          </p>
                        )}
                      </div>
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                          6. Real-Life Nigerian Analogy
                        </p>
                        <p className="text-slate-800 dark:text-slate-200">
                          <MathFormulaText text={askResult.solution.nigerianAnalogy} />
                        </p>
                        {askResult.solution.analogyBoundary && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                            Where it stops: {askResult.solution.analogyBoundary}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 7 & 8. Memory Trick & Key Takeaway */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      {askResult.solution.memoryTrick && (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-1">
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                            7. Memory Trick / Mnemonic
                          </p>
                          <p className="text-slate-800 dark:text-slate-200 font-medium">
                            <MathFormulaText text={askResult.solution.memoryTrick} />
                          </p>
                        </div>
                      )}
                      {askResult.solution.keyTakeaway && (
                        <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-slate-900 p-3.5 space-y-1">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                            8. Key Takeaway (1 Sentence)
                          </p>
                          <p className="text-slate-900 dark:text-slate-100 font-semibold">
                            <MathFormulaText text={askResult.solution.keyTakeaway} />
                          </p>
                        </div>
                      )}
                    </div>

                    {/* 9. Check My Understanding (Original practice) */}
                    {askResult.solution.checkUnderstanding?.prompt && (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                            9. Check My Understanding
                          </p>
                          <span className="text-[11px] font-bold uppercase tracking-wide text-sky-800 dark:text-sky-300">
                            {askResult.solution.checkUnderstanding.label || 'Original practice'}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          <MathFormulaText text={askResult.solution.checkUnderstanding.prompt} />
                        </p>
                        <button
                          type="button"
                          onClick={() => setRevealCheckAnswer((v) => !v)}
                          className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
                        >
                          {revealCheckAnswer ? 'Hide check answer' : 'Reveal check answer'}
                        </button>
                        {revealCheckAnswer && (
                          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/35 p-3 text-xs text-emerald-950 dark:text-emerald-100">
                            <MathFormulaText text={askResult.solution.checkUnderstanding.answer} />
                          </div>
                        )}
                      </div>
                    )}

                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {askResult.notice}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <ReferenceDrawer
        open={refDrawerOpen}
        onClose={() => setRefDrawerOpen(false)}
      />
    </div>
  );
};
