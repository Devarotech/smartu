import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Play,
  School,
  ShieldCheck,
  SlidersHorizontal,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { HomeDashboardSkeleton } from './UiPrimitives';
import {
  listOfflineStudyPacksForUser,
  removeOfflineStudyPack,
  saveOfflineStudyPack,
  type OfflineStudyPack,
} from '../engine/offlineQueue';

interface HomeDashboardProps {
  userId: number;
  profile: any;
  onStartPlan: (skillId: string | null) => void;
  onReviewMistakes: () => void;
  onOpenCatalogue: () => void;
  onStartMock: () => void;
  onResumeDiagnostic: () => void;
  onProfileUpdated: (profile: any) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  userId,
  profile,
  onStartPlan,
  onReviewMistakes,
  onOpenCatalogue,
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
      const [bRes, cRes, clsRes, ttRes] = await Promise.all([
        apiFetch('/api/briefing'),
        apiFetch('/api/coverage'),
        apiFetch('/api/classrooms').catch(() => ({ classrooms: [], assignments: [] })),
        apiFetch('/api/timetable').catch(() => null),
      ]);
      setBriefingData(bRes);
      setCoverage(cRes);
      setTimetable(ttRes);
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
    loadData();
    loadOfflinePacks();
  }, [profile?.dailyMinutes, profile?.diagnosticStatus, userId]);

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
        className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-6 text-sm text-red-900 dark:text-red-200"
      >
        {error}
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

  return (
    <div className="space-y-6 sy-enter">
      {/* 1. FOCAL ANCHOR HERO: Greeting + Exam Countdown + Today's Study Plan */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              Today’s Study Plan · {profile?.timezone || 'Africa/Lagos'}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
              {briefing?.greeting || 'Welcome back.'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              <label htmlFor="home-daily-mins" className="sr-only">
                Study session duration
              </label>
              <select
                id="home-daily-mins"
                value={dailyMinutes}
                disabled={savingTime}
                onChange={(e) => handleChangeMinutes(Number(e.target.value))}
                className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums"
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
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] dark:hover:border-emerald-500"
            >
              {editingProfile ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
              )}
              {editingProfile ? 'Close targets' : 'Targets & dates'}
            </button>
          </div>
        </div>

        {/* Inline Exam Countdown & Target Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-y border-slate-100 dark:border-slate-800 py-3 text-xs">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-1.5">
            <span className="text-slate-500 dark:text-slate-400">UTME target</span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {profile?.utmeTarget || 300}/400
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-1.5">
            <span className="text-slate-500 dark:text-slate-400">Focus</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {(profile?.exams || ['UTME']).join(' + ')} · {(profile?.subjects || []).length} subjects
            </span>
          </div>
          {(timetable?.countdowns || []).map((cd: any) => (
            <div
              key={cd.exam}
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 ${
                cd.urgency === 'urgent'
                  ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200'
                  : cd.urgency === 'unset'
                    ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300'
                    : 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200'
              }`}
            >
              <span className="font-semibold">{cd.exam}</span>
              <span className="font-mono font-bold tabular-nums">
                {cd.daysRemaining !== null && cd.daysRemaining >= 0
                  ? `${cd.daysRemaining}d left`
                  : cd.statusLabel}
              </span>
            </div>
          ))}
        </div>

        {/* Inline Target & Subjects Editor */}
        {editingProfile && (
          <form
            onSubmit={handleSaveProfileSettings}
            className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-4 sm:p-5 space-y-4 sy-enter"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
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
                        className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${
                          active
                            ? 'border-[#0B6E4F] bg-emerald-50 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {ex}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>UTME score target (180–400)</span>
                <input
                  type="number"
                  min={180}
                  max={400}
                  value={editUtmeTarget}
                  onChange={(e) => setEditUtmeTarget(Number(e.target.value))}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span>UTME date</span>
                  <input
                    type="date"
                    value={editUtmeDate}
                    onChange={(e) => setEditUtmeDate(e.target.value)}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span>WASSCE date</span>
                  <input
                    type="date"
                    value={editWassceDate}
                    onChange={(e) => setEditWassceDate(e.target.value)}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200/80 dark:border-slate-700 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Your study subjects ({editSubjects.length} selected)
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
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
                      className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#0B6E4F] bg-emerald-50 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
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
                className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[40px] rounded-lg bg-[#0B6E4F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save study settings'}
              </button>
            </div>
          </form>
        )}

        {/* Saved-Record Briefing Summary */}
        <div className="mt-5 space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <p>{briefing?.practisedSummary}</p>
          <p className="font-medium text-slate-900 dark:text-slate-100">{briefing?.gotRightSummary}</p>
          {briefing?.errorPatternSummary && (
            <p className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/35 px-4 py-3 text-sm font-medium text-amber-950 dark:text-amber-200">
              {briefing.errorPatternSummary}
            </p>
          )}
        </div>

        {/* Interrupted diagnostic OR Today's 3-Part Plan */}
        {briefing?.resumeDiagnostic ? (
          <div className="mt-6 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Resume your first check
              </h2>
              <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                {briefing.diagnosticProgress?.answered} of {briefing.diagnosticProgress?.total}{' '}
                questions completed. Pick up right where you paused.
              </p>
            </div>
            <button
              type="button"
              onClick={onResumeDiagnostic}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-6 py-3 text-sm font-semibold text-white hover:bg-[#09593F]"
            >
              <Play className="h-4 w-4" />
              Resume first check
            </button>
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/60 p-4 sm:grid-cols-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  1. Priority skill
                </span>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {plan?.prioritySkillName || 'Choose a skill from catalogue'}
                </p>
                {plan?.prioritySubject && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">{plan.prioritySubject}</p>
                )}
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  2. Due flashcards
                </span>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {plan?.dueFlashcardsCount || 0} card
                  {plan?.dueFlashcardsCount === 1 ? '' : 's'} ready
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Spaced recall before new drills
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  3. Syllabus breadth
                </span>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {plan?.breadthTopic || 'Cross-subject check'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {plan?.offerHarderApplication
                    ? 'Stepping up to a harder application'
                    : `Recommended help: ${(plan?.recommendedHelpType || 'worked_steps').replace(/_/g, ' ')}`}
                </p>
              </div>
            </div>

            {/* Primary & Secondary Action Bar */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStartPlan(plan?.prioritySkillId || null)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-6 py-3 text-sm font-semibold text-white hover:bg-[#09593F] shadow-xs transition-colors"
              >
                Start my {dailyMinutes}-minute plan
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onReviewMistakes}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors"
              >
                Review mistakes
              </button>

              <button
                type="button"
                onClick={onOpenCatalogue}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-[#0B6E4F] dark:hover:text-emerald-400 hover:underline"
              >
                <BookOpen className="h-4 w-4" />
                2000–2026 Papers
              </button>

              <button
                type="button"
                onClick={onStartMock}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-[#0B6E4F] dark:hover:text-emerald-400 hover:underline"
              >
                <Timer className="h-4 w-4" />
                Timed CBT mock
              </button>
            </div>

            {/* Expandable Rationale + Evidence Row */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-slate-100 dark:border-slate-800 pt-3">
              <button
                type="button"
                aria-expanded={showWhy}
                onClick={() => setShowWhy((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:underline"
              >
                Why this lesson?
                {showWhy ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
              {evidenceAttempts.length > 0 && (
                <button
                  type="button"
                  aria-expanded={showEvidence}
                  onClick={() => setShowEvidence((v) => !v)}
                  className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:underline"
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
              <p className="mt-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {briefing?.whyThisLesson}
              </p>
            )}

            {showEvidence && evidenceAttempts.length > 0 && (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-4">
                {evidenceAttempts.map((ev: any) => (
                  <div key={ev.id} className="py-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                      <span>
                        Attempt #{ev.id} · {ev.subject} · {ev.topic}
                      </span>
                      <span
                        className={
                          ev.outcome === 'correct'
                            ? 'font-semibold text-emerald-800 dark:text-emerald-400'
                            : 'font-semibold text-red-700 dark:text-red-400'
                        }
                      >
                        {ev.outcome === 'correct'
                          ? `Correct (${ev.selectedOption})`
                          : `Picked ${ev.selectedOption} · Correct ${ev.correctOption}`}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                      {ev.questionStem}
                    </p>
                    {ev.chosenExplanation && ev.outcome !== 'correct' && (
                      <p className="mt-1 text-slate-600 dark:text-slate-400">
                        {ev.chosenExplanation.represents}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* 2. INTERACTIVE 7-DAY TIMETABLE STRIP (Compact Selector + Rich Active Day Card) */}
      {timetable && weekPlan.length > 0 && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Adaptive 7-Day Study Timetable
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">{timetable.readinessNote}</p>
              </div>
            </div>
            {timetable.countdowns?.some((c: any) => c.urgency === 'unset' || c.urgency === 'passed') && (
              <button
                type="button"
                onClick={openProfileEditor}
                className="self-start sm:self-auto min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F]"
              >
                Set exam dates
              </button>
            )}
          </div>

          {/* Segmented Mon-Sun Day Strip */}
          <div
            role="tablist"
            aria-label="Weekly timetable days"
            className="grid grid-cols-7 gap-1.5 sm:gap-2"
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
                  className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition-colors ${
                    selected
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : day.isToday
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 text-[#0B6E4F] dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-[11px] font-bold uppercase tracking-wide">
                    {day.isToday ? 'Today' : day.dayShort}
                  </span>
                  <span
                    className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                      selected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.dateLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Spacious Selected-Day Action Card */}
          {activeDay && (
            <div
              key={activeDay.dateIso}
              className="sy-enter flex flex-col gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-[#0B6E4F] dark:text-emerald-400">
                    {activeDay.isToday ? 'Today' : `${activeDay.dayShort}, ${activeDay.dateLabel}`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {activeDay.focusLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeDay.minutes} min</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {activeDay.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {activeDay.rationale}
                </p>
              </div>
              <button
                type="button"
                onClick={() => launchTimetableDay(activeDay)}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#09593F] transition-colors"
              >
                {dayActionLabel(activeDay)}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* 3. COLLAPSIBLE SECONDARY DRAWERS (Classrooms + Offline Study Packs) */}
      <div className="grid grid-cols-1 gap-4">
        {/* School Classroom & Assigned Drills Drawer */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <button
            type="button"
            aria-expanded={showClassroomDrawer}
            onClick={() => setShowClassroomDrawer((v) => !v)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <School className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  School Classroom &amp; Homework Drills
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {classroomData.classrooms.length > 0
                    ? `${classroomData.classrooms.length} class linked · ${pendingAssignmentsCount} pending drill${pendingAssignmentsCount === 1 ? '' : 's'}`
                    : 'Join a teacher’s class with a 6-character code (e.g. SS3SCI)'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400 shrink-0">
              {showClassroomDrawer ? 'Hide' : 'Open'}
              {showClassroomDrawer ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {showClassroomDrawer && (
            <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-4 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-600 dark:text-slate-400">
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
                    className="min-h-[40px] w-40 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 font-mono text-xs uppercase text-slate-900 dark:text-slate-100 focus:border-[#0B6E4F] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={joiningClass || !joinCodeInput.trim()}
                    className="min-h-[40px] rounded-lg bg-slate-900 dark:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {joiningClass ? 'Joining...' : 'Join class'}
                  </button>
                </form>
              </div>

              {classroomData.assignments.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {classroomData.assignments.map((a: any) => (
                    <div
                      key={a.id}
                      className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {a.classroomName} · {a.subject}
                          {a.dueDate ? ` · Due ${a.dueDate}` : ''}
                        </p>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{a.title}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                          Progress: <strong>{a.completedQuestions}/{a.targetQuestions}</strong> questions
                          {a.isComplete ? ' · Completed' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartPlan(a.skillId)}
                        className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09593F]"
                      >
                        {a.isComplete ? 'Practise again' : 'Start assigned drill'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No homework drills assigned yet. Join with code{' '}
                  <code className="font-mono font-bold text-slate-700 dark:text-slate-200">SS3SCI</code>{' '}
                  to try Mrs. Adeyemi’s Physics drill.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Content Coverage & Offline Study Packs Drawer */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <button
              type="button"
              aria-expanded={showCoverageDrawer}
              onClick={() => setShowCoverageDrawer((v) => !v)}
              className="flex flex-1 items-center gap-3 text-left min-w-0"
            >
              <ShieldCheck className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Verified Bank &amp; Offline Study Packs
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {coverage?.coveredSubjects?.length || 17} subjects ·{' '}
                  {(coverage?.totalPublished || 0).toLocaleString()} verified items ·{' '}
                  {savedPackCount > 0 ? `${savedPackCount} saved offline` : 'Zero-data download ready'}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={downloadingSubject !== null}
                onClick={() => handleDownloadPack('All Subjects')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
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
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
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
            <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-400">
                  Usable verified content
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800">
                  {(coverage?.coveredSubjects || []).map((subj: any) => {
                    const saved = offlinePacks[subj.subject] || offlinePacks['All Subjects'];
                    const isThisSaved = Boolean(offlinePacks[subj.subject]);
                    return (
                      <div key={subj.subject} className="py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {subj.subject}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs font-semibold text-emerald-800 dark:text-emerald-400 tabular-nums">
                              {subj.publishedCount} verified
                            </span>
                            {saved ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                                <Check className="h-3.5 w-3.5" />
                                Saved offline
                                {isThisSaved && (
                                  <button
                                    type="button"
                                    aria-label={`Remove ${subj.subject} offline pack`}
                                    onClick={() => handleRemovePack(subj.subject)}
                                    className="ml-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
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
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0B6E4F] disabled:opacity-60"
                              >
                                <Download className="h-3 w-3" />
                                {downloadingSubject === subj.subject ? 'Saving...' : 'Save offline'}
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {subj.topics.map((t: any) => `${t.topic} (${t.count})`).join(' · ')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Not yet covered (0 published items)
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-4">
                  {(coverage?.uncoveredSubjects || []).map((u: any) => (
                    <div key={u.subject} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {u.subject}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{u.status}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{u.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
