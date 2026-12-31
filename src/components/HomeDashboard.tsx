import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Gamepad2,
  Headphones,
  MessageCircle,
  Play,
  Presentation,
  School,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Timer,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { HomeDashboardSkeleton } from './UiPrimitives';
import { ShareScoreCardModal } from './ShareScoreCardModal';
import {
  listOfflineStudyPacksForUser,
  removeOfflineStudyPack,
  saveOfflineStudyPack,
  type OfflineStudyPack,
} from '../engine/offlineQueue';
import {
  PENDING_HERO_ATTEMPT_KEY,
  type SavedHeroAttempt,
} from '../engine/landingQuiz';

interface HomeDashboardProps {
  userId: number;
  userFirstName?: string;
  profile: any;
  onStartPlan: (skillId: string | null) => void;
  onReviewMistakes: () => void;
  onOpenCatalogue: () => void;
  onOpenHubSection?: (
    section:
      | 'papers'
      | 'post_utme'
      | 'essays'
      | 'labs'
      | 'passages'
      | 'weekly'
      | 'audio_drill'
      | 'smartboard'
      | 'formulas'
      | 'arcade'
  ) => void;
  onStartMock: () => void;
  onResumeDiagnostic: () => void;
  onProfileUpdated: (profile: any) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  userId,
  userFirstName,
  profile,
  onStartPlan,
  onReviewMistakes,
  onOpenCatalogue,
  onOpenHubSection,
  onStartMock,
  onResumeDiagnostic,
  onProfileUpdated,
}) => {
  const { pushToast } = useUiPreferences();
  const [briefingData, setBriefingData] = useState<any>(null);
  const [coverage, setCoverage] = useState<any>(null);
  const [timetable, setTimetable] = useState<any>(null);
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);
  const [offlinePacks, setOfflinePacks] = useState<Record<string, OfflineStudyPack>>({});
  const [downloadingSubject, setDownloadingSubject] = useState<string | null>(null);
  const [showWhy, setShowWhy] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);
  const [showClassroomDrawer, setShowClassroomDrawer] = useState(false);
  const [showCoverageDrawer, setShowCoverageDrawer] = useState(false);
  const [showSquadDrawer, setShowSquadDrawer] = useState(false);
  const [showReadinessCard, setShowReadinessCard] = useState(false);
  const [referralData, setReferralData] = useState<{
    referralCode: string;
    invitedCount: number;
    invitedClassmates: Array<{ firstName: string; joinedAt: string }>;
  } | null>(null);
  const [copiedRefLink, setCopiedRefLink] = useState(false);
  const [dailyMinutes, setDailyMinutes] = useState<number>(profile?.dailyMinutes || 20);
  const [savingTime, setSavingTime] = useState(false);
  const [classroomData, setClassroomData] = useState<{ classrooms: any[]; assignments: any[] }>({
    classrooms: [],
    assignments: [],
  });
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joiningClass, setJoiningClass] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editExams, setEditExams] = useState<string[]>(profile?.exams || ['UTME']);
  const [editSubjects, setEditSubjects] = useState<string[]>(
    profile?.subjects || ['Use of English', 'Mathematics', 'Physics', 'Chemistry']
  );
  const [editUtmeTarget, setEditUtmeTarget] = useState<number>(profile?.utmeTarget || 300);
  const [editUtmeDate, setEditUtmeDate] = useState<string>(profile?.examDates?.utme || '');
  const [editWassceDate, setEditWassceDate] = useState<string>(profile?.examDates?.wassce || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resumableSession, setResumableSession] = useState<{
    kind: 'practice' | 'paper';
    title: string;
    detail: string;
    skillId?: string | null;
  } | null>(null);
  const [savedWarmup, setSavedWarmup] = useState<SavedHeroAttempt | null>(() => {
    try {
      const raw = localStorage.getItem(PENDING_HERO_ATTEMPT_KEY);
      return raw ? (JSON.parse(raw) as SavedHeroAttempt) : null;
    } catch {
      return null;
    }
  });

  const openProfileEditor = () => {
    setEditExams(Array.isArray(profile?.exams) && profile.exams.length > 0 ? [...profile.exams] : ['UTME']);
    setEditSubjects(
      Array.isArray(profile?.subjects) && profile.subjects.length > 0
        ? [...profile.subjects]
        : ['Use of English', 'Mathematics', 'Physics', 'Chemistry']
    );
    setEditUtmeTarget(Number(profile?.utmeTarget) || 300);
    setEditUtmeDate(profile?.examDates?.utme || '');
    setEditWassceDate(profile?.examDates?.wassce || '');
    setEditingProfile(true);
  };

  const toggleEditExam = (ex: string) => {
    setEditExams((prev) => {
      const next = prev.includes(ex)
        ? prev.length > 1
          ? prev.filter((item) => item !== ex)
          : prev
        : [...prev, ex];
      if (next.includes('UTME') && !editSubjects.includes('Use of English')) {
        setEditSubjects((subs) => ['Use of English', ...subs]);
      }
      return next;
    });
  };

  const toggleEditSubject = (subj: string) => {
    if (editExams.includes('UTME') && subj === 'Use of English') return;
    setEditSubjects((prev) => {
      if (prev.includes(subj)) {
        if (prev.length <= 1) return prev;
        return prev.filter((s) => s !== subj);
      }
      return [...prev, subj];
    });
  };

  const handleSaveProfileSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const clampedTarget = Math.min(400, Math.max(180, Number(editUtmeTarget) || 300));
      const nextExamDates: Record<string, string> = {};
      if (editUtmeDate.trim()) nextExamDates.utme = editUtmeDate.trim();
      if (editWassceDate.trim()) nextExamDates.wassce = editWassceDate.trim();
      const res = await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          exams: editExams,
          subjects: editSubjects,
          utmeTarget: clampedTarget,
          examDates: nextExamDates,
        }),
      });
      onProfileUpdated(res.profile);
      setEditingProfile(false);
      pushToast('Study targets, exam dates, and subjects saved.', 'success');
      await loadData();
    } catch (err: any) {
      pushToast(err.message || 'Could not save study settings.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const loadOfflinePacks = async () => {
    try {
      const list = await listOfflineStudyPacksForUser(userId);
      const map: Record<string, OfflineStudyPack> = {};
      for (const p of list) {
        map[p.subject] = p;
      }
      setOfflinePacks(map);
    } catch {
      // IndexedDB unavailable
    }
  };

  const handleDownloadPack = async (subject: string) => {
    setDownloadingSubject(subject);
    try {
      const qs = subject === 'All Subjects' ? 'all' : encodeURIComponent(subject);
      const data = await apiFetch(`/api/offline-pack?subject=${qs}`);
      const pack: OfflineStudyPack = {
        packKey: `${userId}:${data.subject}`,
        userId,
        subject: data.subject,
        downloadedAt: data.downloadedAt,
        questionCount: data.questionCount,
        flashcardCount: data.flashcardCount,
        questions: data.questions || [],
        flashcards: data.flashcards || [],
      };
      await saveOfflineStudyPack(pack);
      await loadOfflinePacks();
      pushToast(
        `Saved ${data.subject} offline (${data.questionCount} questions + ${data.flashcardCount} flashcards).`,
        'success'
      );
    } catch (err: any) {
      pushToast(err.message || 'Could not download offline pack.', 'error');
    } finally {
      setDownloadingSubject(null);
    }
  };

  const handleRemovePack = async (subject: string) => {
    await removeOfflineStudyPack(userId, subject);
    await loadOfflinePacks();
    pushToast(`Removed ${subject} offline pack.`, 'info');
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [bRes, cRes, clsRes, ttRes, refRes] = await Promise.all([
        apiFetch('/api/briefing'),
        apiFetch('/api/coverage'),
        apiFetch('/api/classrooms').catch(() => ({ classrooms: [], assignments: [] })),
        apiFetch('/api/timetable').catch(() => null),
        apiFetch('/api/referrals/me').catch(() => null),
      ]);
      setBriefingData(bRes);
      setCoverage(cRes);
      setTimetable(ttRes);
      if (refRes?.referralCode) {
        setReferralData(refRes);
      }
      if (ttRes?.weekPlan?.length > 0) {
        const todayEntry = ttRes.weekPlan.find((d: any) => d.isToday) || ttRes.weekPlan[0];
        setSelectedDayIso((prev) =>
          prev && ttRes.weekPlan.some((d: any) => d.dateIso === prev) ? prev : todayEntry.dateIso
        );
      }
      const nextAssignments = clsRes.assignments || [];
      setClassroomData({
        classrooms: clsRes.classrooms || [],
        assignments: nextAssignments,
      });
      if (nextAssignments.some((a: any) => !a.isComplete)) {
        setShowClassroomDrawer(true);
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load your study briefing.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setJoiningClass(true);
    try {
      const res = await apiFetch('/api/classrooms/join', {
        method: 'POST',
        body: JSON.stringify({ joinCode: joinCodeInput.trim() }),
      });
      setJoinCodeInput('');
      pushToast(`Joined ${res.classroom.name} (${res.classroom.subject}).`, 'success');
      const clsRes = await apiFetch('/api/classrooms');
      setClassroomData({
        classrooms: clsRes.classrooms || [],
        assignments: clsRes.assignments || [],
      });
      setShowClassroomDrawer(true);
    } catch (err: any) {
      pushToast(err.message || 'Could not join classroom.', 'error');
    } finally {
      setJoiningClass(false);
    }
  };

  useEffect(() => {
    setDailyMinutes(profile?.dailyMinutes || 20);
  }, [profile?.dailyMinutes]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const [bRes, cRes, clsRes, ttRes, refRes] = await Promise.all([
          apiFetch('/api/briefing'),
          apiFetch('/api/coverage'),
          apiFetch('/api/classrooms').catch(() => ({ classrooms: [], assignments: [] })),
          apiFetch('/api/timetable').catch(() => null),
          apiFetch('/api/referrals/me').catch(() => null),
        ]);
        if (!active) return;
        setBriefingData(bRes);
        setCoverage(cRes);
        setTimetable(ttRes);
        setReferralData(refRes?.referralCode ? refRes : null);
        if (ttRes?.weekPlan?.length > 0) {
          const todayEntry = ttRes.weekPlan.find((d: any) => d.isToday) || ttRes.weekPlan[0];
          setSelectedDayIso((prev) =>
            prev && ttRes.weekPlan.some((d: any) => d.dateIso === prev) ? prev : todayEntry.dateIso
          );
        } else {
          setSelectedDayIso(null);
        }
        const nextAssignments = clsRes.assignments || [];
        setClassroomData({
          classrooms: clsRes.classrooms || [],
          assignments: nextAssignments,
        });
        setShowClassroomDrawer(nextAssignments.some((a: any) => !a.isComplete));
      } catch (err: any) {
        if (!active) return;
        setError(err?.message || 'Unable to load your study briefing.');
      } finally {
        if (active) setLoading(false);
      }
    };

    const runPacks = async () => {
      try {
        const list = await listOfflineStudyPacksForUser(userId);
        if (!active) return;
        const map: Record<string, OfflineStudyPack> = {};
        for (const p of list) {
          map[p.subject] = p;
        }
        setOfflinePacks(map);
      } catch {
        if (active) setOfflinePacks({});
      }
    };

    run();
    runPacks();
    return () => {
      active = false;
    };
  }, [profile?.dailyMinutes, profile?.diagnosticStatus, userId]);

  useEffect(() => {
    try {
      const practiceRaw = localStorage.getItem(`smartyou_paused_practice_v1_${userId}`);
      if (practiceRaw) {
        const parsed = JSON.parse(practiceRaw);
        if (parsed?.question?.subject) {
          setResumableSession({
            kind: 'practice',
            title: `${parsed.question.subject} · ${parsed.question.topic || 'Guided Practice'}`,
            detail: `${parsed.sessionItems?.length || 0} item(s) completed · pick up right where you paused`,
            skillId: parsed.question.skillId || null,
          });
          return;
        }
      }
      const scopedPaperRaw = localStorage.getItem(`smartyou_paused_paper_v1_${userId}`);
      const legacyPaperRaw = scopedPaperRaw || localStorage.getItem('smartyou_paused_paper_v1');
      if (legacyPaperRaw) {
        const parsed = JSON.parse(legacyPaperRaw);
        const belongsToUser =
          scopedPaperRaw !== null || !parsed?.userId || Number(parsed.userId) === Number(userId);
        if (belongsToUser && parsed?.studyPaper?.questions?.length > 0) {
          setResumableSession({
            kind: 'paper',
            title: `${parsed.studyPaper.subject} · ${parsed.studyPaper.exam} ${parsed.studyPaper.year}`,
            detail: `Question ${(parsed.studyIdx || 0) + 1} of ${parsed.studyPaper.questions.length} saved`,
          });
          return;
        }
      }
      setResumableSession(null);
    } catch {
      setResumableSession(null);
    }
  }, [userId]);

  const handleChangeMinutes = async (mins: number) => {
    setDailyMinutes(mins);
    setSavingTime(true);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ dailyMinutes: mins }),
      });
      onProfileUpdated(res.profile);
      pushToast(`Daily study target updated to ${mins} minutes.`, 'success');
    } catch (err: any) {
      pushToast(err?.message || 'Failed to update daily minutes.', 'error');
    } finally {
      setSavingTime(false);
    }
  };

  if (loading) {
    return <HomeDashboardSkeleton />;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
      >
        <p className="font-semibold">We could not load your study dashboard right now.</p>
        <p className="mt-1 text-xs leading-relaxed opacity-90">{error}</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => loadData()}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#084C37] px-4 text-xs font-semibold text-white hover:bg-[#063A2A]"
          >
            Try loading again
          </button>
          <a
            href="/"
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-red-300 bg-white px-4 text-xs font-semibold text-red-900 hover:bg-red-100/60 dark:border-red-800 dark:bg-transparent dark:text-red-100"
          >
            Back to home
          </a>
        </div>
      </div>
    );
  }

  const briefing = briefingData?.briefing;
  const evidenceAttempts = briefingData?.evidenceAttempts || [];
  const plan = briefing?.recommendedPlan;
  const weekPlan: any[] = timetable?.weekPlan || [];
  const activeDay =
    weekPlan.find((d) => d.dateIso === selectedDayIso) ||
    weekPlan.find((d) => d.isToday) ||
    weekPlan[0] ||
    null;

  const savedPackCount = Object.keys(offlinePacks).length;
  const pendingAssignmentsCount = classroomData.assignments.filter((a: any) => !a.isComplete).length;

  const launchTimetableDay = (day: any) => {
    if (!day) return;
    if (day.focusType === 'priority_skill') {
      onStartPlan(day.actionSkillId || null);
    } else if (day.focusType === 'annual_paper') {
      onOpenCatalogue();
    } else if (day.focusType === 'cbt_mock') {
      onStartMock();
    } else {
      onReviewMistakes();
    }
  };

  const dayActionLabel = (day: any) => {
    if (!day) return 'Start';
    if (day.focusType === 'priority_skill') return 'Start priority drill';
    if (day.focusType === 'annual_paper') return `Open ${day.paperYear} paper`;
    if (day.focusType === 'cbt_mock') return 'Start timed CBT mock';
    return 'Review due cards';
  };

  const handleExportTimetableIcs = () => {
    const days = timetable?.weekPlan || [];
    if (!Array.isArray(days) || days.length === 0) return;
    const escapeIcs = (val: string) =>
      String(val || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SmartYou//WAEC JAMB Study Timetable//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
    ];
    for (const day of days) {
      const ymd = String(day.dateIso || '').replace(/-/g, '');
      if (ymd.length !== 8) continue;
      const mins = Math.max(15, Number(day.minutes) || dailyMinutes || 20);
      const startHour = 18;
      const endTotalMin = startHour * 60 + mins;
      const endH = String(Math.floor(endTotalMin / 60)).padStart(2, '0');
      const endM = String(endTotalMin % 60).padStart(2, '0');
      lines.push(
        'BEGIN:VEVENT',
        `UID:smartyou-${ymd}-${userId}@smartyou.ng`,
        `DTSTART:${ymd}T180000`,
        `DTEND:${ymd}T${endH}${endM}00`,
        `SUMMARY:${escapeIcs(`SmartYou Study: ${day.title || day.focusLabel}`)}`,
        `DESCRIPTION:${escapeIcs(`${day.rationale || 'Daily WAEC & JAMB revision block'} (${mins} mins)`)}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Time for your SmartYou WAEC/JAMB study session',
        'END:VALARM',
        'END:VEVENT'
      );
    }
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smartyou-7day-study-timetable.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast('Downloaded your 7-day study timetable (.ics) — open it to add phone calendar reminders.', 'success');
  };

  const primaryCountdown =
    (timetable?.countdowns || []).find((cd: any) => cd.daysRemaining !== null && cd.daysRemaining >= 0) ||
    (timetable?.countdowns || [])[0] ||
    null;

  const todayDisplay = new Date().toLocaleDateString('en-NG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const readinessHeadline = briefingData?.utmeEstimate?.hasEnoughEvidence
    ? briefingData.utmeEstimate.label
    : `${briefingData?.summary?.masteredOrStrongCount ?? 0} topics strong`;

  const dismissSavedWarmup = () => {
    try {
      localStorage.removeItem(PENDING_HERO_ATTEMPT_KEY);
    } catch {
      // ignore
    }
    setSavedWarmup(null);
  };

  return (
    <div className="space-y-7 sy-enter">
      {/* SAVED LANDING WARM-UP HANDOFF */}
      {savedWarmup && (
        <div
          data-testid="dashboard-saved-warmup"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-300/80 bg-emerald-50/70 px-5 py-4 sm:flex-row sm:items-center dark:border-emerald-700/60 dark:bg-emerald-950/35"
        >
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-[#084C37] uppercase dark:text-emerald-300">
              Saved from your warm-up
            </p>
            <p className="mt-0.5 text-sm font-semibold text-stone-950 dark:text-stone-50">
              {savedWarmup.followUpPick
                ? savedWarmup.followUpCorrect
                  ? 'Physics Motion warm-up carried over (36 m solved cleanly)'
                  : 'Physics Motion warm-up saved — average speed flagged for quick review'
                : 'Physics Motion warm-up carried over into your workspace'}
            </p>
            <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-300">
              {savedWarmup.needsAverageSpeedReview
                ? 'Continue with guided Kinematics practice to lock in average speed from rest.'
                : 'Ready to build on this momentum with more WASSCE & UTME Kinematics questions.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                dismissSavedWarmup();
                onStartPlan('phy_kinematics_distance');
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#084C37] px-4 text-xs font-semibold text-white hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              Practise Physics Motion
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={dismissSavedWarmup}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-white/15 dark:bg-transparent dark:text-stone-200"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 0. 1-TAP RESUME LAST STUDY SESSION BANNER */}
      {resumableSession && (
        <div className="rounded-2xl border border-[#084C37]/20 bg-[#084C37]/[0.05] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 dark:border-emerald-400/20 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#084C37] text-white dark:bg-emerald-600">
              <Play className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
                Continue where you paused
              </p>
              <p className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                {resumableSession.title}
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-300">
                {resumableSession.detail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (resumableSession.kind === 'practice') {
                onStartPlan(resumableSession.skillId || null);
              } else {
                onOpenCatalogue();
              }
            }}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#084C37] hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            Resume session
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 1. EDITORIAL EXECUTIVE MASTHEAD (Directly on warm canvas — zero outer box clutter) */}
      <header className="flex flex-col gap-4 border-b border-stone-200/90 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-white/[0.08]">
        <div className="space-y-1.5">
          <p className="font-display text-sm italic text-[#084C37] dark:text-[#D4AF6A]">
            {todayDisplay} · {profile?.timezone || 'Africa/Lagos'}
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-stone-950 sm:text-[38px] sm:leading-[1.1] dark:text-stone-50">
            {briefing?.greeting || 'Welcome back.'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-300">
            <Clock className="h-4 w-4 text-stone-400 dark:text-stone-500" />
            <label htmlFor="home-daily-mins" className="sr-only">
              Study session duration
            </label>
            <select
              id="home-daily-mins"
              value={dailyMinutes}
              disabled={savingTime}
              onChange={(e) => handleChangeMinutes(Number(e.target.value))}
              className="min-h-[40px] rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 tabular-nums transition-colors hover:border-stone-400 focus:border-[#084C37] focus:outline-none dark:border-white/15 dark:bg-[#11161B] dark:text-stone-100"
            >
              {[15, 20, 30, 45, 60].map((m) => (
                <option key={m} value={m}>
                  {m} min today
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => (editingProfile ? setEditingProfile(false) : openProfileEditor())}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-800 whitespace-nowrap transition-colors hover:border-[#084C37] hover:text-[#084C37] dark:border-white/15 dark:bg-[#11161B] dark:text-stone-100 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
          >
            {editingProfile ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
            )}
            {editingProfile ? 'Close targets' : 'Targets & dates'}
          </button>
        </div>
      </header>

      {/* Inline Target & Subjects Editor (opens seamlessly beneath masthead) */}
      {editingProfile && (
        <form
          onSubmit={handleSaveProfileSettings}
          className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 space-y-4 sy-enter dark:border-white/[0.08] dark:bg-[#11161B]"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
                Target exams
              </span>
              <div className="flex flex-wrap gap-2">
                {(['UTME', 'WASSCE'] as const).map((ex) => {
                  const active = editExams.includes(ex);
                  return (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => toggleEditExam(ex)}
                      className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#084C37] bg-[#084C37]/10 text-[#084C37] dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-stone-200 bg-white text-stone-700 dark:border-white/10 dark:bg-[#0A0D10] dark:text-stone-300'
                      }`}
                    >
                      {ex}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200">
              <span>UTME score target (180–400)</span>
              <input
                type="number"
                min={180}
                max={400}
                value={editUtmeTarget}
                onChange={(e) => setEditUtmeTarget(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-lg border border-stone-300 bg-white px-3 font-mono text-sm text-stone-900 tabular-nums focus:border-[#084C37] focus:outline-none dark:border-white/15 dark:bg-[#0A0D10] dark:text-stone-100"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200">
                <span>UTME date</span>
                <input
                  type="date"
                  value={editUtmeDate}
                  onChange={(e) => setEditUtmeDate(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-stone-300 bg-white px-2 text-xs text-stone-900 focus:border-[#084C37] focus:outline-none dark:border-white/15 dark:bg-[#0A0D10] dark:text-stone-100"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200">
                <span>WASSCE date</span>
                <input
                  type="date"
                  value={editWassceDate}
                  onChange={(e) => setEditWassceDate(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-stone-300 bg-white px-2 text-xs text-stone-900 focus:border-[#084C37] focus:outline-none dark:border-white/15 dark:bg-[#0A0D10] dark:text-stone-100"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2 border-t border-stone-200/80 pt-3 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                Your study subjects ({editSubjects.length} selected)
              </span>
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Curated flashcards sync automatically for every subject you pick.
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                coverage?.coveredSubjects?.map((s: any) => s.subject) || [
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
                ]
              ).map((subj: string) => {
                const active = editSubjects.includes(subj);
                const locked = editExams.includes('UTME') && subj === 'Use of English';
                return (
                  <button
                    key={subj}
                    type="button"
                    disabled={locked}
                    onClick={() => toggleEditSubject(subj)}
                    className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#084C37] bg-[#084C37] text-white dark:border-emerald-500 dark:bg-emerald-600'
                        : 'border-stone-200 bg-[#FAF9F6] text-stone-700 hover:border-stone-300 dark:border-white/10 dark:bg-[#0A0D10] dark:text-stone-300'
                    } ${locked ? 'cursor-default opacity-90' : ''}`}
                  >
                    {subj}
                    {locked ? ' (Required)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="min-h-[40px] rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 dark:border-white/15 dark:bg-[#0A0D10] dark:text-stone-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[40px] rounded-lg bg-[#084C37] px-5 py-2 text-xs font-semibold text-white hover:bg-[#063A2A] disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              {savingProfile ? 'Saving...' : 'Save study settings'}
            </button>
          </div>
        </form>
      )}

      {/* 2. ARCHITECTURAL 4-COLUMN READINESS LEDGER (Single Elevation · Zero Nested Chips) */}
      <section
        aria-label="Exam readiness summary"
        className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white dark:border-white/[0.08] dark:bg-[#11161B]"
      >
        <div className="grid grid-cols-2 divide-x divide-y divide-stone-200/80 lg:grid-cols-4 lg:divide-y-0 dark:divide-white/[0.08]">
          {/* Metric 1: Projected Readiness */}
          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Current readiness
            </p>
            <p className="mt-2 font-display text-2xl font-semibold text-[#084C37] tabular-nums sm:text-[26px] dark:text-emerald-300">
              {readinessHeadline}
            </p>
            <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-stone-400">
              UTME target {profile?.utmeTarget || 300}/400 · {(profile?.exams || ['UTME']).join(' + ')}
            </p>
          </div>

          {/* Metric 2: Exam Countdown */}
          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              {primaryCountdown ? `${primaryCountdown.exam} countdown` : 'Exam schedule'}
            </p>
            <p
              className={`mt-2 font-display text-2xl font-semibold tabular-nums sm:text-[26px] ${
                primaryCountdown?.urgency === 'urgent'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-stone-950 dark:text-stone-50'
              }`}
            >
              {primaryCountdown && primaryCountdown.daysRemaining !== null && primaryCountdown.daysRemaining >= 0
                ? `${primaryCountdown.daysRemaining} days`
                : primaryCountdown?.statusLabel || 'Set dates'}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {(timetable?.countdowns || []).length > 1
                ? (timetable.countdowns as any[])
                    .map((c) =>
                      c.daysRemaining !== null && c.daysRemaining >= 0
                        ? `${c.exam}: ${c.daysRemaining}d`
                        : `${c.exam}: ${c.statusLabel}`
                    )
                    .join(' · ')
                : `${(profile?.subjects || []).length} registered subjects`}
            </p>
          </div>

          {/* Metric 3: Priority Skill (Direct Action) */}
          <button
            type="button"
            onClick={() => onStartPlan(plan?.prioritySkillId || null)}
            className="group p-5 sm:p-6 text-left transition-colors hover:bg-[#FAF9F6] dark:hover:bg-white/[0.03]"
          >
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Next priority topic
            </p>
            <p className="mt-2 truncate font-display text-lg font-semibold text-stone-950 transition-colors group-hover:text-[#084C37] sm:text-xl dark:text-stone-50 dark:group-hover:text-emerald-300">
              {plan?.prioritySkillName || 'Choose a skill'}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {plan?.prioritySubject ? `${plan.prioritySubject} · Tap to drill` : 'High-yield focus'}
            </p>
          </button>

          {/* Metric 4: Recall & Volume */}
          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Spaced recall queue
            </p>
            <p className="mt-2 font-display text-2xl font-semibold text-stone-950 tabular-nums sm:text-[26px] dark:text-stone-50">
              {plan?.dueFlashcardsCount || 0} card{plan?.dueFlashcardsCount === 1 ? '' : 's'} due
            </p>
            <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-stone-400">
              {(briefingData?.summary?.totalAttempts ?? 0).toLocaleString()} verified questions solved
            </p>
          </div>
        </div>
      </section>

      {/* 3. ASYMMETRIC 12-COLUMN EXECUTIVE COMMAND GRID (Today's Study Session + 7-Day Adaptive Timetable) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* LEFT (7 cols): TODAY'S CURATED STUDY SESSION */}
        <section className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-white/[0.08] dark:bg-[#11161B]">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200/80 pb-4 dark:border-white/[0.08]">
              <div>
                <p className="font-display text-xs italic text-[#9E7B2F] dark:text-[#D4AF6A]">
                  Personalised from your saved record
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-stone-950 dark:text-stone-50">
                  Today’s {dailyMinutes}-minute session
                </h2>
              </div>
              <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
                {(profile?.exams || ['UTME']).join(' + ')} · {(profile?.subjects || []).length} subjects
              </span>
            </div>

            {/* Saved-Record Briefing Summary */}
            <div className="mt-5 space-y-2.5 text-sm leading-[1.65] text-stone-600 dark:text-stone-300">
              <p>{briefing?.practisedSummary}</p>
              <p className="font-medium text-stone-900 dark:text-stone-100">
                {briefing?.gotRightSummary}
              </p>
              {briefing?.errorPatternSummary && (
                <p className="rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-3 text-sm font-medium text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
                  {briefing.errorPatternSummary}
                </p>
              )}
            </div>

            {/* Interrupted diagnostic OR Clean 3-Step Hairline Agenda */}
            {briefing?.resumeDiagnostic ? (
              <div className="mt-6 rounded-xl border border-[#084C37]/25 bg-[#084C37]/[0.05] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-400/25 dark:bg-emerald-950/30">
                <div>
                  <h3 className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                    Resume your first check
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-600 tabular-nums dark:text-stone-300">
                    {briefing.diagnosticProgress?.answered} of {briefing.diagnosticProgress?.total}{' '}
                    questions completed. Pick up right where you paused.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onResumeDiagnostic}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#084C37] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <Play className="h-4 w-4" />
                  Resume first check
                </button>
              </div>
            ) : (
              <>
                <div className="mt-6 divide-y divide-stone-200/80 border-y border-stone-200/80 dark:divide-white/[0.07] dark:border-white/[0.07]">
                  <div className="flex items-baseline justify-between gap-4 py-3.5">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-xs font-semibold text-[#9E7B2F] dark:text-[#D4AF6A]">
                        01
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                          {plan?.prioritySkillName || 'Choose a skill from catalogue'}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Priority drill{plan?.prioritySubject ? ` · ${plan.prioritySubject}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[#084C37] whitespace-nowrap shrink-0 dark:text-emerald-300">
                      Focus block
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 py-3.5">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-xs font-semibold text-[#9E7B2F] dark:text-[#D4AF6A]">
                        02
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-950 tabular-nums dark:text-stone-50">
                          {plan?.dueFlashcardsCount || 0} spaced recall card
                          {plan?.dueFlashcardsCount === 1 ? '' : 's'}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Quick active recall before unseen questions
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-stone-500 whitespace-nowrap shrink-0 dark:text-stone-400">
                      Memory lock
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 py-3.5">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-xs font-semibold text-[#9E7B2F] dark:text-[#D4AF6A]">
                        03
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                          {plan?.breadthTopic || 'Cross-subject check'}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {plan?.offerHarderApplication
                            ? 'Stepping up to a harder application'
                            : `Recommended support: ${(plan?.recommendedHelpType || 'worked_steps').replace(/_/g, ' ')}`}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-stone-500 whitespace-nowrap shrink-0 dark:text-stone-400">
                      Syllabus breadth
                    </span>
                  </div>
                </div>

                {/* Primary CTA + Secondary Action */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onStartPlan(plan?.prioritySkillId || null)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#084C37] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Start my {dailyMinutes}-minute plan
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onReviewMistakes}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 whitespace-nowrap transition-colors hover:border-[#084C37] hover:text-[#084C37] dark:border-white/15 dark:bg-[#0A0D10] dark:text-stone-100 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
                  >
                    Review mistakes
                  </button>
                </div>

                {/* Quiet Quick-Launch Text Links */}
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone-200/70 pt-4 text-xs font-medium text-stone-600 dark:border-white/[0.07] dark:text-stone-300">
                  <button
                    type="button"
                    onClick={onOpenCatalogue}
                    className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap hover:text-[#084C37] hover:underline underline-offset-4 dark:hover:text-emerald-300 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                    Exam &amp; Practice Papers
                  </button>

                  <button
                    type="button"
                    onClick={onStartMock}
                    className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap hover:text-[#084C37] hover:underline underline-offset-4 dark:hover:text-emerald-300 cursor-pointer"
                  >
                    <Timer className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                    Timed CBT mock
                  </button>

                  {onOpenHubSection && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenHubSection('smartboard')}
                        className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap hover:text-[#084C37] hover:underline underline-offset-4 dark:hover:text-emerald-300 cursor-pointer"
                      >
                        <Presentation className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                        SmartBoard AI Teacher
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenHubSection('formulas')}
                        className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap hover:text-[#084C37] hover:underline underline-offset-4 dark:hover:text-emerald-300 cursor-pointer"
                      >
                        <Calculator className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                        Formula Vault
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenHubSection('post_utme')}
                        className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap hover:text-[#084C37] hover:underline underline-offset-4 dark:hover:text-emerald-300 cursor-pointer"
                      >
                        <School className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                        Post-UTME &amp; NECO
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenHubSection('arcade')}
                        className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap hover:text-[#084C37] hover:underline underline-offset-4 dark:hover:text-emerald-300 cursor-pointer"
                      >
                        <Gamepad2 className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                        CBT Arcade
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenHubSection('audio_drill')}
                        className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap hover:text-[#084C37] hover:underline underline-offset-4 dark:hover:text-emerald-300 cursor-pointer"
                      >
                        <Headphones className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                        5-min audio drill
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenHubSection('weekly')}
                        className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap hover:text-[#084C37] hover:underline underline-offset-4 dark:hover:text-emerald-300 cursor-pointer"
                      >
                        <Trophy className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                        Weekly mock &amp; cutoff
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Expandable Rationale & Recent Evidence Footer */}
          {!briefing?.resumeDiagnostic && (
            <div className="mt-5 border-t border-stone-200/70 pt-3 dark:border-white/[0.07]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <button
                  type="button"
                  aria-expanded={showWhy}
                  onClick={() => setShowWhy((v) => !v)}
                  className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-300"
                >
                  Why this lesson?
                  {showWhy ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                {evidenceAttempts.length > 0 && (
                  <button
                    type="button"
                    aria-expanded={showEvidence}
                    onClick={() => setShowEvidence((v) => !v)}
                    className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline dark:text-stone-400 dark:hover:text-stone-200"
                  >
                    {showEvidence
                      ? 'Hide recent evidence'
                      : `View ${evidenceAttempts.length} recent attempt${evidenceAttempts.length === 1 ? '' : 's'}`}
                    {showEvidence ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </div>

              {showWhy && (
                <p className="mt-3 rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4 text-sm text-stone-700 leading-relaxed dark:border-white/[0.08] dark:bg-[#0A0D10] dark:text-stone-300">
                  {briefing?.whyThisLesson}
                </p>
              )}

              {showEvidence && evidenceAttempts.length > 0 && (
                <div className="mt-3 divide-y divide-stone-200/80 rounded-xl border border-stone-200/80 bg-[#FAF9F6] px-4 dark:divide-white/[0.07] dark:border-white/[0.08] dark:bg-[#0A0D10]">
                  {evidenceAttempts.map((ev: any) => (
                    <div key={ev.id} className="py-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-stone-500 dark:text-stone-400">
                        <span>
                          Attempt #{ev.id} · {ev.subject} · {ev.topic}
                        </span>
                        <span
                          className={
                            ev.outcome === 'correct'
                              ? 'font-semibold text-[#084C37] dark:text-emerald-300'
                              : 'font-semibold text-rose-700 dark:text-rose-400'
                          }
                        >
                          {ev.outcome === 'correct'
                            ? `Correct (${ev.selectedOption})`
                            : `Picked ${ev.selectedOption} · Correct ${ev.correctOption}`}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-stone-900 dark:text-stone-100">
                        {ev.questionStem}
                      </p>
                      {ev.chosenExplanation && ev.outcome !== 'correct' && (
                        <p className="mt-1 text-stone-600 dark:text-stone-400">
                          {ev.chosenExplanation.represents}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* RIGHT (5 cols): ADAPTIVE 7-DAY STUDY TIMETABLE RAIL */}
        <section className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-7 lg:col-span-5 dark:border-white/[0.08] dark:bg-[#11161B]">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-stone-200/80 pb-4 dark:border-white/[0.08]">
              <div>
                <p className="font-display text-xs italic text-[#9E7B2F] dark:text-[#D4AF6A]">
                  Weekly rhythm
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-stone-950 dark:text-stone-50">
                  7-Day Timetable
                </h2>
                {timetable?.readinessNote && (
                  <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                    {timetable.readinessNote}
                  </p>
                )}
              </div>
              <Calendar className="h-5 w-5 shrink-0 text-[#084C37] dark:text-emerald-400 mt-1" />
            </div>

            {timetable && weekPlan.length > 0 ? (
              <>
                {/* Segmented Mon-Sun Selector Strip */}
                <div
                  role="tablist"
                  aria-label="Weekly timetable days"
                  className="grid grid-cols-7 gap-1 rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-1 dark:border-white/[0.07] dark:bg-[#0A0D10]"
                >
                  {weekPlan.map((day: any) => {
                    const selected = activeDay?.dateIso === day.dateIso;
                    return (
                      <button
                        key={day.dateIso}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setSelectedDayIso(day.dateIso)}
                        className={`flex min-h-[54px] flex-col items-center justify-center rounded-lg px-1 py-1.5 text-center transition-colors ${
                          selected
                            ? 'bg-[#084C37] text-white dark:bg-emerald-600'
                            : day.isToday
                              ? 'bg-emerald-950/[0.06] text-[#084C37] dark:bg-emerald-400/10 dark:text-emerald-300'
                              : 'text-stone-600 hover:bg-white hover:text-stone-950 dark:text-stone-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
                        }`}
                      >
                        <span className="text-[10px] font-semibold">
                          {day.isToday ? 'Now' : day.dayShort}
                        </span>
                        <span
                          className={`mt-0.5 font-mono text-[11px] font-medium tabular-nums ${
                            selected ? 'text-emerald-100' : 'text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {String(day.dateLabel || '').replace(/^[A-Za-z]+\s+/, '')}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Day Editorial Spotlight */}
                {activeDay && (
                  <div key={activeDay.dateIso} className="sy-enter space-y-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-semibold text-[#084C37] dark:text-emerald-300">
                        {activeDay.isToday ? 'Today' : `${activeDay.dayShort}, ${activeDay.dateLabel}`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeDay.focusLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{activeDay.minutes} min</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold leading-snug text-stone-950 dark:text-stone-50">
                      {activeDay.title}
                    </h3>
                    <p className="text-xs leading-[1.65] text-stone-600 dark:text-stone-300">
                      {activeDay.rationale}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Complete your first check or set your exam dates to generate a tailored 7-day study
                timetable.
              </p>
            )}
          </div>

          {/* Right-Rail Bottom Actions */}
          <div className="mt-6 space-y-2.5 border-t border-stone-200/80 pt-5 dark:border-white/[0.08]">
            {activeDay && (
              <button
                type="button"
                onClick={() => launchTimetableDay(activeDay)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#084C37] px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                {dayActionLabel(activeDay)}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleExportTimetableIcs}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-stone-600 transition-colors hover:text-[#084C37] dark:text-stone-300 dark:hover:text-emerald-300 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                Export Calendar (.ics)
              </button>
              {timetable?.countdowns?.some((c: any) => c.urgency === 'unset' || c.urgency === 'passed') && (
                <button
                  type="button"
                  onClick={openProfileEditor}
                  className="text-xs font-semibold text-[#084C37] underline-offset-4 hover:underline dark:text-emerald-300"
                >
                  Set exam dates
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* 4. UNIFIED ARCHITECTURAL UTILITY LEDGER (Classrooms · Offline Zero-Data Packs · Study Squad) */}
      <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white divide-y divide-stone-200/80 dark:border-white/[0.08] dark:bg-[#11161B] dark:divide-white/[0.08]">
        {/* Row 1: School Classroom & Homework Drills */}
        <section>
          <button
            type="button"
            aria-expanded={showClassroomDrawer}
            onClick={() => setShowClassroomDrawer((v) => !v)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4.5 text-left transition-colors hover:bg-[#FAF9F6] sm:px-6 dark:hover:bg-white/[0.025]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <School className="h-5 w-5 text-[#084C37] dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                  School Classroom &amp; Homework Drills
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                  {classroomData.classrooms.length > 0
                    ? `${classroomData.classrooms.length} class linked · ${pendingAssignmentsCount} pending drill${pendingAssignmentsCount === 1 ? '' : 's'}`
                    : 'Join a teacher’s class with a 6-character code (e.g. SS3SCI)'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 dark:text-stone-400 shrink-0">
              {showClassroomDrawer ? 'Hide' : 'Open'}
              {showClassroomDrawer ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {showClassroomDrawer && (
            <div className="border-t border-stone-200/70 bg-[#FAF9F6]/60 px-5 py-5 space-y-4 sm:px-6 dark:border-white/[0.06] dark:bg-[#0A0D10]/50">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {classroomData.classrooms.length > 0
                    ? `Linked to: ${classroomData.classrooms.map((c) => `${c.name} (${c.teacherName})`).join(', ')}`
                    : 'Enter your teacher’s class code to receive assigned syllabus drills.'}
                </p>
                <form onSubmit={handleJoinClass} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="Class code (SS3SCI)"
                    maxLength={10}
                    className="min-h-[40px] w-40 rounded-lg border border-stone-300 bg-white px-3 font-mono text-xs uppercase text-stone-900 focus:border-[#084C37] focus:outline-none dark:border-white/15 dark:bg-[#11161B] dark:text-stone-100"
                  />
                  <button
                    type="submit"
                    disabled={joiningClass || !joinCodeInput.trim()}
                    className="min-h-[40px] rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-stone-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    {joiningClass ? 'Joining...' : 'Join class'}
                  </button>
                </form>
              </div>

              {classroomData.assignments.length > 0 ? (
                <div className="divide-y divide-stone-200/80 dark:divide-white/[0.07]">
                  {classroomData.assignments.map((a: any) => (
                    <div
                      key={a.id}
                      className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {a.classroomName} · {a.subject}
                          {a.dueDate ? ` · Due ${a.dueDate}` : ''}
                        </p>
                        <p className="text-sm font-semibold text-stone-950 dark:text-stone-50">{a.title}</p>
                        <p className="text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                          Progress: <strong>{a.completedQuestions}/{a.targetQuestions}</strong> questions
                          {a.isComplete ? ' · Completed' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartPlan(a.skillId)}
                        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#084C37] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                      >
                        {a.isComplete ? 'Practise again' : 'Start assigned drill'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  No homework drills assigned yet. Join with code{' '}
                  <code className="font-mono font-bold text-stone-700 dark:text-stone-200">SS3SCI</code>{' '}
                  to try Mrs. Adeyemi’s Physics drill.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Row 2: Verified Bank & Offline Study Packs */}
        <section>
          <div className="flex flex-col gap-3 px-5 py-4.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <button
              type="button"
              aria-expanded={showCoverageDrawer}
              onClick={() => setShowCoverageDrawer((v) => !v)}
              className="flex w-full items-start gap-3.5 text-left min-w-0 sm:flex-1 sm:items-center"
            >
              <ShieldCheck className="mt-0.5 h-5 w-5 text-[#084C37] dark:text-emerald-400 shrink-0 sm:mt-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                  Verified Bank &amp; Offline Study Packs
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {coverage?.coveredSubjects?.length || 17} subjects ·{' '}
                  {(coverage?.totalPublished || 0).toLocaleString()} verified items ·{' '}
                  {savedPackCount > 0 ? `${savedPackCount} saved offline` : 'Zero-data download ready'}
                </p>
              </div>
            </button>

            <div className="flex flex-wrap items-center gap-2 pl-8 shrink-0 sm:pl-0">
              <button
                type="button"
                disabled={downloadingSubject !== null}
                onClick={() => handleDownloadPack('All Subjects')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 whitespace-nowrap transition-colors hover:border-[#084C37] disabled:opacity-60 dark:border-white/15 dark:bg-[#0A0D10] dark:text-stone-100"
              >
                <Download className="h-3.5 w-3.5 text-[#084C37] dark:text-emerald-400" />
                {downloadingSubject === 'All Subjects'
                  ? 'Saving...'
                  : offlinePacks['All Subjects']
                    ? 'Refresh offline'
                    : 'Save all offline'}
              </button>
              <button
                type="button"
                aria-expanded={showCoverageDrawer}
                onClick={() => setShowCoverageDrawer((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/[0.06]"
              >
                {showCoverageDrawer ? 'Hide' : 'Subjects'}
                {showCoverageDrawer ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {showCoverageDrawer && (
            <div className="border-t border-stone-200/70 bg-[#FAF9F6]/60 px-5 py-5 grid grid-cols-1 gap-6 sm:px-6 lg:grid-cols-12 dark:border-white/[0.06] dark:bg-[#0A0D10]/50">
              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-xs font-semibold text-[#084C37] dark:text-emerald-300">
                  Usable verified content
                </h3>
                <div className="divide-y divide-stone-200/80 border-y border-stone-200/80 dark:divide-white/[0.07] dark:border-white/[0.07]">
                  {(coverage?.coveredSubjects || []).map((subj: any) => {
                    const saved = offlinePacks[subj.subject] || offlinePacks['All Subjects'];
                    const isThisSaved = Boolean(offlinePacks[subj.subject]);
                    return (
                      <div key={subj.subject} className="py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                            {subj.subject}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs font-semibold text-[#084C37] dark:text-emerald-300 tabular-nums">
                              {subj.publishedCount} verified
                            </span>
                            {saved ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#084C37] dark:text-emerald-400">
                                <Check className="h-3.5 w-3.5" />
                                Saved offline
                                {isThisSaved && (
                                  <button
                                    type="button"
                                    aria-label={`Remove ${subj.subject} offline pack`}
                                    onClick={() => handleRemovePack(subj.subject)}
                                    className="ml-1 text-stone-400 hover:text-rose-600 dark:hover:text-rose-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={downloadingSubject !== null}
                                onClick={() => handleDownloadPack(subj.subject)}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-[#084C37] disabled:opacity-60 dark:border-white/10 dark:bg-[#11161B] dark:text-stone-200"
                              >
                                <Download className="h-3 w-3" />
                                {downloadingSubject === subj.subject ? 'Saving...' : 'Save offline'}
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                          {subj.topics.map((t: any) => `${t.topic} (${t.count})`).join(' · ')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  Not yet covered (0 published items)
                </h3>
                <div className="divide-y divide-stone-200/80 border-y border-stone-200/80 dark:divide-white/[0.07] dark:border-white/[0.07]">
                  {(coverage?.uncoveredSubjects || []).map((u: any) => (
                    <div key={u.subject} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                          {u.subject}
                        </span>
                        <span className="text-xs text-stone-500 dark:text-stone-400">{u.status}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{u.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Row 3: Study Squad & WhatsApp Readiness Card */}
        {referralData && (() => {
          const inviteUrl = `${window.location.origin}/?ref=${encodeURIComponent(referralData.referralCode)}`;
          const waInviteMessage = `Join me on SmartYou for WAEC & JAMB past-paper practice, 9-part examiner feedback, and 1v1 subject duels! Start your free 10-question diagnostic here:\n${inviteUrl}`;
          const copyInviteLink = async () => {
            try {
              await navigator.clipboard.writeText(inviteUrl);
              setCopiedRefLink(true);
              pushToast('Classmate invite link copied — paste it in your class WhatsApp group!', 'success');
              window.setTimeout(() => setCopiedRefLink(false), 2400);
            } catch {
              pushToast('Could not copy invite link.', 'error');
            }
          };
          const openWhatsAppInvite = () => {
            const href = `https://wa.me/?text=${encodeURIComponent(waInviteMessage)}`;
            const a = document.createElement('a');
            a.href = href;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          };
          return (
            <section>
              <div className="flex flex-col gap-3 px-5 py-4.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <button
                  type="button"
                  aria-expanded={showSquadDrawer}
                  onClick={() => setShowSquadDrawer((v) => !v)}
                  className="flex w-full items-start gap-3.5 text-left min-w-0 sm:flex-1 sm:items-center"
                >
                  <Users className="mt-0.5 h-5 w-5 text-[#084C37] dark:text-emerald-400 shrink-0 sm:mt-0" />
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                      Study Squad &amp; WhatsApp Readiness Card
                    </h2>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      Invite code <span className="font-mono font-semibold text-stone-700 dark:text-stone-300">{referralData.referralCode}</span> ·{' '}
                      {referralData.invitedCount === 0
                        ? 'Invite classmates to revise and duel together'
                        : `${referralData.invitedCount} classmate${referralData.invitedCount === 1 ? '' : 's'} joined via your link`}
                    </p>
                  </div>
                </button>

                <div className="flex flex-wrap items-center gap-2 pl-8 shrink-0 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => setShowReadinessCard(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#084C37] px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share Card
                  </button>
                  <button
                    type="button"
                    aria-expanded={showSquadDrawer}
                    onClick={() => setShowSquadDrawer((v) => !v)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/[0.06]"
                  >
                    {showSquadDrawer ? 'Hide' : 'Invite'}
                    {showSquadDrawer ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {showSquadDrawer && (
                <div className="border-t border-stone-200/70 bg-[#FAF9F6]/60 px-5 py-5 space-y-4 sm:px-6 dark:border-white/[0.06] dark:bg-[#0A0D10]/50">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                        Your Personal Classmate Invite Link
                      </p>
                      <p className="font-mono text-xs text-stone-600 dark:text-stone-400 break-all">
                        {inviteUrl}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={copyInviteLink}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 whitespace-nowrap hover:border-[#084C37] dark:border-white/15 dark:bg-[#11161B] dark:text-stone-100"
                      >
                        {copiedRefLink ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            Copied link
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy invite link
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={openWhatsAppInvite}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#084C37] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#063A2A] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Send on WhatsApp
                      </button>
                    </div>
                  </div>

                  {referralData.invitedClassmates.length > 0 && (
                    <div className="border-t border-stone-200/80 pt-3 space-y-1.5 dark:border-white/[0.07]">
                      <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                        Classmates who joined with your link ({referralData.invitedCount})
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-700 dark:text-stone-300">
                        {referralData.invitedClassmates.map((cm, idx) => (
                          <span key={`${cm.firstName}-${idx}`}>
                            <strong className="text-stone-950 dark:text-stone-100">{cm.firstName}</strong>{' '}
                            <span className="text-stone-400">
                              ({new Date(cm.joinedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })})
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })()}
      </div>

      {showReadinessCard && briefingData && (
        <ShareScoreCardModal
          payload={{
            kind: 'milestone',
            studentName: userFirstName || 'SmartYou Candidate',
            kicker: `${(profile?.exams || ['UTME']).join(' & ')} Readiness Milestone`,
            headline: 'Exam Readiness Check-In',
            heroScore:
              briefingData.utmeEstimate?.hasEnoughEvidence
                ? briefingData.utmeEstimate.label
                : `${briefingData.summary?.masteredOrStrongCount ?? 0} Topics Strong`,
            heroSublabel: `Target ${profile?.utmeTarget || 300}/400 · ${(profile?.subjects || []).slice(0, 4).join(', ')}`,
            badgeLine: `${briefingData.summary?.totalAttempts ?? 0} verified questions solved`,
            codeLabel: referralData ? 'Invite Code' : undefined,
            codeValue: referralData ? referralData.referralCode : undefined,
            stats: [
              { label: 'Solved', value: String(briefingData.summary?.totalAttempts ?? 0) },
              {
                label: 'Strong/Mastered',
                value: String(briefingData.summary?.masteredOrStrongCount ?? 0),
              },
              {
                label: 'Study Squad',
                value: String((referralData?.invitedCount ?? 0) + 1),
              },
            ],
            challengePrompt:
              'Revising for WAEC & JAMB together is way faster — join my SmartYou study squad and take your free diagnostic:',
            shareUrl: referralData
              ? `${window.location.origin}/?ref=${encodeURIComponent(referralData.referralCode)}`
              : window.location.origin,
            filenameSlug: `smartyou-readiness-${(userFirstName || 'student').toLowerCase().replace(/[^a-z0-9]/g, '')}`,
          }}
          onClose={() => setShowReadinessCard(false)}
        />
      )}
    </div>
  );
};
