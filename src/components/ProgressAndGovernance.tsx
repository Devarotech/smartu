import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  CloudDownload,
  Copy,
  ExternalLink,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  Flame,
  Grid3X3,
  Link2,
  Lock,
  Plus,
  Printer,
  RotateCcw,
  School,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { CardListSkeleton } from './UiPrimitives';
import { PAST_PAPER_CSV_TEMPLATE, parsePastPaperCsv } from '../engine/csvPastPapers';
import { REFERENCE_STUDY_SITES, formatCompletenessBadge } from '../engine/masterReview';
import { SchoolPinSlipStudio } from './SchoolPinSlipStudio';

const ALL_17_SUBJECTS = [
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

interface ProgressViewProps {
  userFirstName?: string;
  profile?: any;
  onPracticeSkill?: (skillId: string) => void;
  onStartMock?: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  userFirstName,
  profile,
  onPracticeSkill,
  onStartMock,
}) => {
  const { pushToast } = useUiPreferences();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copiedParentMsg, setCopiedParentMsg] = useState(false);

  // Shareable Parent Report Links state
  const [shareLinks, setShareLinks] = useState<any[]>([]);
  const [shareLabel, setShareLabel] = useState('Weekly Parent Report');
  const [shareDays, setShareDays] = useState<7 | 30 | 90>(30);
  const [creatingShare, setCreatingShare] = useState(false);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<number | null>(null);
  const [removingSavedId, setRemovingSavedId] = useState<string | null>(null);

  const handleRemoveSavedQuestion = async (questionId: string) => {
    setRemovingSavedId(questionId);
    try {
      await apiFetch(`/api/saved-questions/${encodeURIComponent(questionId)}`, { method: 'DELETE' });
      setData((prev: any) =>
        prev
          ? {
              ...prev,
              savedQuestions: (prev.savedQuestions || []).filter(
                (item: any) => item.questionId !== questionId
              ),
            }
          : prev
      );
      pushToast('Removed from Saved Questions.', 'info');
    } catch {
      pushToast('Could not remove saved question right now.', 'error');
    } finally {
      setRemovingSavedId(null);
    }
  };

  const loadShareLinks = async () => {
    try {
      const res = await apiFetch<{ links: any[] }>('/api/progress/share-links');
      setShareLinks(res.links || []);
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    Promise.all([
      apiFetch('/api/progress').then(setData),
      loadShareLinks(),
    ]).finally(() => setLoading(false));
  }, []);

  const handleCreateShareLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingShare(true);
    setShareError(null);
    try {
      const res = await apiFetch<{ link: any }>('/api/progress/share-links', {
        method: 'POST',
        body: JSON.stringify({
          label: shareLabel.trim() || 'Weekly Parent Report',
          expiresInDays: shareDays,
        }),
      });
      setShareLinks((prev) => [res.link, ...prev]);
      const fullUrl = `${window.location.origin}/report/${encodeURIComponent(res.link.token)}`;
      try {
        await navigator.clipboard.writeText(fullUrl);
        setCopiedLinkId(res.link.id);
        pushToast('Parent report link created and copied — ready to share!', 'success');
        setTimeout(() => setCopiedLinkId(null), 2500);
      } catch {
        pushToast('Parent report link created!', 'success');
      }
    } catch (err: any) {
      setShareError(err?.message || 'Could not create parent report link.');
    } finally {
      setCreatingShare(false);
    }
  };

  const handleRevokeShareLink = async (id: number) => {
    setRevokingId(id);
    setShareError(null);
    try {
      await apiFetch(`/api/progress/share-links/${id}`, { method: 'DELETE' });
      setShareLinks((prev) => prev.filter((l) => l.id !== id));
      pushToast('Parent report link revoked.', 'info');
    } catch (err: any) {
      setShareError(err?.message || 'Could not revoke link.');
    } finally {
      setRevokingId(null);
    }
  };

  const handleCopyShareUrl = async (link: any) => {
    const fullUrl = `${window.location.origin}/report/${encodeURIComponent(link.token)}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLinkId(link.id);
      pushToast('Parent report link copied to clipboard!', 'success');
      setTimeout(() => setCopiedLinkId(null), 2500);
    } catch {
      // ignore
    }
  };

  const handlePreviewShareLink = (token: string) => {
    const targetPath = `/report/${encodeURIComponent(token)}`;
    window.history.pushState({}, '', targetPath);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  if (loading) {
    return <CardListSkeleton rows={3} />;
  }

  const utme = data?.utmeEstimate;
  const last14Days: any[] = data?.last14DaysActivity || [];
  const masteryBars: any[] = data?.subjectMasteryBars || [];
  const mockTrend: Array<{
    id: number;
    exam: string;
    dateShort: string;
    correct: number;
    total: number;
    accuracyPct: number;
    estimatedUtme: number;
  }> = data?.mockTrend || [];
  const subjectPacing: Array<{
    subject: string;
    attemptsCount: number;
    avgSeconds: number;
    paceStatus: 'fast' | 'on_pace' | 'slow';
    recommendedSkillId: string | null;
  }> = data?.subjectPacing || [];
  const activeDaysCount = last14Days.filter((d) => d.attempts > 0).length;
  const utmeTarget = Number(profile?.utmeTarget || 300);

  const generatedDate = new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'long',
    timeZone: profile?.timezone || 'Africa/Lagos',
  }).format(new Date());

  const topFocus = data?.recurringMistakes?.[0]
    ? `${data.recurringMistakes[0].subject}: ${data.recurringMistakes[0].label}`
    : 'No recurring mistakes — keep building breadth';
  const parentWeeklyText = [
    `SmartYou Weekly Readiness Report — ${userFirstName || 'Student'} (${generatedDate})`,
    `Exams: ${(profile?.exams || ['UTME']).join(' & ')} | Target: ${profile?.utmeTarget || 300}/400`,
    `Subjects: ${(profile?.subjects || []).join(', ')}`,
    `First-Attempt Accuracy: ${data?.firstAttemptAccuracy?.label || 'Starting out'}`,
    `UTME Score Range: ${utme?.label || 'Complete a 4-subject mock to unlock'}`,
    `Skills Recalled Across Days: ${data?.recalledLater?.length || 0}`,
    `Top Focus Area This Week: ${topFocus}`,
  ].join('\n');

  const handleCopyParentSummary = async () => {
    try {
      await navigator.clipboard.writeText(parentWeeklyText);
      setCopiedParentMsg(true);
      pushToast('Weekly readiness summary copied — ready to paste in WhatsApp!', 'success');
      setTimeout(() => setCopiedParentMsg(false), 3000);
    } catch {
      setCopiedParentMsg(false);
    }
  };

  return (
    <div className="space-y-6 sy-enter">
      {/* Print-only formal Weekly Readiness Report Header */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-4">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F]">
              SmartYou · WAEC &amp; JAMB Adaptive Tutor
            </p>
            <h1 className="text-2xl font-bold text-slate-950">Weekly Exam Readiness Report</h1>
          </div>
          <div className="text-right text-xs text-slate-700">
            <div className="font-bold">{userFirstName || 'Student'}</div>
            <div>Generated {generatedDate}</div>
          </div>
        </div>
        {profile && (
          <p className="mt-2 text-xs text-slate-700">
            Exams: {(profile.exams || []).join(' & ')} · Subjects:{' '}
            {(profile.subjects || []).join(', ')} · UTME Target: {profile.utmeTarget || 300}/400
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Progress You Can Trust</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every number below comes strictly from your independent attempts and completed mocks — no
            inflated scores from immediate retries.
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyParentSummary}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09593F]"
          >
            {copiedParentMsg ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Copied for WhatsApp!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Parent WhatsApp Summary
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F]"
          >
            <Printer className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            First-attempt accuracy (Practice)
          </span>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {data?.firstAttemptAccuracy?.label}
          </p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums">
            <span>Skipped: {data?.firstAttemptAccuracy?.skippedCount ?? 0}</span>
            <span>·</span>
            <span>Retries (separate): {data?.firstAttemptAccuracy?.retriesTrackedSeparately ?? 0}</span>
            <span>·</span>
            <span>Unresolved excluded: {data?.firstAttemptAccuracy?.unresolvedExcluded ?? 0}</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {data?.practiceEstimateVsOfficial?.practiceNote ||
              'Retries and unresolved conflicting keys are strictly excluded from your first-attempt denominator.'}
          </p>
        </div>

        <div className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Official Timed Mock Score Range
          </span>
          <p className="font-mono text-lg font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {utme?.label || 'Not enough evidence yet'}
          </p>
          {utme?.hasEnoughEvidence ? (
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
              Target {utme.target}/400 · Gap: {utme.gapToTarget} marks
            </p>
          ) : null}
          <p className="text-xs text-slate-600 dark:text-slate-400">{utme?.methodologyNote}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Kept strictly separate from untimed practice estimates
            {data?.practiceEstimateVsOfficial?.practiceAccuracyPercent !== null &&
            data?.practiceEstimateVsOfficial?.practiceAccuracyPercent !== undefined
              ? ` (Practice: ${data.practiceEstimateVsOfficial.practiceAccuracyPercent}%).`
              : '.'}
          </p>
        </div>

        <div className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Skills recalled days later
          </span>
          <p className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {data?.recalledLater?.length || 0}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Mastery requires 3 unaided distinct questions across at least 2 days.
          </p>
        </div>
      </div>

      {/* Visual 14-Day Study Consistency Strip & Subject Mastery Heat-Bars */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {last14Days.length > 0 && (
          <section className="lg:col-span-5 print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  14-Day Study Consistency
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                {activeDaysCount}/14 active days
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2" aria-label="Last 14 days study activity">
              {last14Days.map((day: any) => {
                const count = day.attempts || 0;
                const tileTone =
                  count >= 10
                    ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                    : count >= 4
                      ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-200 dark:bg-emerald-800/80 text-emerald-950 dark:text-emerald-50'
                      : count >= 1
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400';

                return (
                  <div
                    key={day.dateIso}
                    title={`${day.dateShort}: ${count} question${count === 1 ? '' : 's'} practised`}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 px-1 text-center ${tileTone} ${
                      day.isToday ? 'ring-2 ring-slate-900/20 dark:ring-emerald-400/50' : ''
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase">{day.dayShort.slice(0, 2)}</span>
                    <span className="mt-0.5 font-mono text-xs font-bold tabular-nums">{count}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Numbers show saved questions per day</span>
              <span>0 · 1–3 · 4–9 · 10+</span>
            </div>
          </section>
        )}

        {masteryBars.length > 0 && (
          <section className="lg:col-span-7 print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Subject Mastery Breakdown
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#0B6E4F]" /> Mastered/Strong
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" /> Developing
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Priority
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-slate-200 dark:bg-slate-700" /> Unchecked
                </span>
              </div>
            </div>

            <div className="space-y-3.5">
              {masteryBars.map((row: any) => {
                const total = Math.max(1, row.totalSkills || 1);
                const strongCount = (row.mastered || 0) + (row.strong || 0);
                const strongPct = Math.round((strongCount / total) * 100);
                const devPct = Math.round(((row.developing || 0) / total) * 100);
                const prioPct = Math.round(((row.priority || 0) / total) * 100);
                const objCov = (data?.syllabusObjectiveCoverage?.bySubject || []).find(
                  (c: any) => c.subject === row.subject
                );

                return (
                  <div key={row.subject} className="space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {row.subject}
                        {objCov ? (
                          <span className="ml-2 font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            ({objCov.practisedObjectives}/{objCov.totalObjectives} syllabus objectives checked · {objCov.practisedPct}%)
                          </span>
                        ) : null}
                      </span>
                      <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                        {strongCount} strong · {row.developing} developing · {row.priority} priority ·{' '}
                        {row.stillToCheck} unchecked
                      </span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      {strongPct > 0 && (
                        <div className="h-full bg-[#0B6E4F] dark:bg-emerald-500" style={{ width: `${strongPct}%` }} />
                      )}
                      {devPct > 0 && (
                        <div className="h-full bg-sky-500" style={{ width: `${devPct}%` }} />
                      )}
                      {prioPct > 0 && (
                        <div className="h-full bg-amber-500" style={{ width: `${prioPct}%` }} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {data?.syllabusObjectiveCoverage && (
              <p className="border-t border-slate-100 dark:border-slate-800 pt-2.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                Overall syllabus objective coverage across your subjects:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {data.syllabusObjectiveCoverage.practisedObjectives} of{' '}
                  {data.syllabusObjectiveCoverage.totalObjectives} official objectives checked (
                  {data.syllabusObjectiveCoverage.practisedPct}%)
                </strong>{' '}
                · {data.syllabusObjectiveCoverage.masteredOrStrongObjectives} mastered/strong (
                {data.syllabusObjectiveCoverage.masteryPct}%).
              </p>
            )}
          </section>
        )}
      </div>

      {/* Timed Mock Trajectory Chart + Exam-Hall Pacing Audit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Timed Mock Score Trajectory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chronological projection across completed timed mocks vs your {utmeTarget}/400 UTME goal
              </p>
            </div>
            {mockTrend.length > 0 && (
              <span className="font-mono text-xs font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                Latest: {mockTrend[mockTrend.length - 1].estimatedUtme}/400
              </span>
            )}
          </div>

          {mockTrend.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Complete your first timed CBT mock to unlock your mock score trajectory graph and track improvement towards {utmeTarget}/400.
              </p>
              {onStartMock && (
                <button
                  type="button"
                  onClick={onStartMock}
                  className="no-print shrink-0 min-h-[38px] rounded-xl bg-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] cursor-pointer whitespace-nowrap"
                >
                  Start CBT Mock
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <svg
                viewBox="0 0 460 175"
                className="w-full h-auto"
                role="img"
                aria-label="Timed mock score trajectory chart"
              >
                {/* Horizontal gridlines: 100, 200, 300, 400 */}
                {[100, 200, 300, 400].map((val) => {
                  const y = 148 - (val / 400) * 124;
                  return (
                    <g key={val}>
                      <line x1="42" y1={y} x2="444" y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
                      <text x="36" y={y + 3} textAnchor="end" fontSize="9" className="fill-slate-400 font-mono">
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* UTME Target dashed reference line */}
                {(() => {
                  const ty = 148 - (Math.min(400, Math.max(100, utmeTarget)) / 400) * 124;
                  return (
                    <g>
                      <line x1="42" y1={ty} x2="444" y2={ty} stroke="#0B6E4F" strokeDasharray="4 4" strokeWidth="1.25" opacity="0.7" />
                      <text x="442" y={ty - 4} textAnchor="end" fontSize="9" fontWeight="700" fill="#0B6E4F">
                        Goal {utmeTarget}
                      </text>
                    </g>
                  );
                })()}

                {/* Polyline connecting mock scores */}
                {mockTrend.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#0B6E4F"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={mockTrend
                      .map((m, idx) => {
                        const x = 64 + (idx / (mockTrend.length - 1)) * 362;
                        const y = 148 - (m.estimatedUtme / 400) * 124;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                )}

                {/* Data points & date labels */}
                {mockTrend.map((m, idx) => {
                  const x =
                    mockTrend.length === 1
                      ? 245
                      : 64 + (idx / (mockTrend.length - 1)) * 362;
                  const y = 148 - (m.estimatedUtme / 400) * 124;
                  return (
                    <g key={m.id}>
                      <circle cx={x} cy={y} r="4.5" fill="#0B6E4F" stroke="#FFFFFF" strokeWidth="1.5" />
                      <text x={x} y={Math.max(16, y - 9)} textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-slate-800 dark:fill-slate-100 font-mono">
                        {m.estimatedUtme}
                      </text>
                      <text x={x} y="165" textAnchor="middle" fontSize="9" className="fill-slate-500 dark:fill-slate-400">
                        {m.dateShort}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Showing last {mockTrend.length} submitted mock{mockTrend.length === 1 ? '' : 's'} (scaled to 400 for trend comparison).
              </p>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Exam-Hall Pacing Audit
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Average time per question vs JAMB’s 40s target (180 questions in 120 mins)
              </p>
            </div>
          </div>

          {subjectPacing.length === 0 ? (
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Practise a few questions in Guided Practice or CBT Mocks to measure your per-subject speed against JAMB’s 40-second benchmark.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {subjectPacing.slice(0, 6).map((row) => {
                const statusText =
                  row.paceStatus === 'fast'
                    ? 'Fast'
                    : row.paceStatus === 'on_pace'
                      ? 'On Pace'
                      : 'Too Slow';
                const statusColor =
                  row.paceStatus === 'fast'
                    ? 'text-[#0B6E4F] dark:text-emerald-400'
                    : row.paceStatus === 'on_pace'
                      ? 'text-sky-700 dark:text-sky-400'
                      : 'text-amber-800 dark:text-amber-400';
                const barWidth = Math.min(100, Math.round((row.avgSeconds / 80) * 100));
                return (
                  <div key={row.subject} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {row.subject}
                      </span>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {row.avgSeconds}s/q
                        </span>
                        <span className={`font-semibold ${statusColor}`}>{statusText}</span>
                        {row.paceStatus === 'slow' && row.recommendedSkillId && onPracticeSkill && (
                          <button
                            type="button"
                            onClick={() => onPracticeSkill(row.recommendedSkillId!)}
                            className="no-print text-[11px] font-bold text-[#0B6E4F] dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Drill
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="relative h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          row.paceStatus === 'slow'
                            ? 'bg-amber-500'
                            : row.paceStatus === 'on_pace'
                              ? 'bg-sky-500'
                              : 'bg-[#0B6E4F] dark:bg-emerald-500'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                      {/* 40s JAMB benchmark tick at 50% */}
                      <span
                        title="JAMB 40s/question pace benchmark"
                        className="absolute top-[-2px] left-1/2 h-2.5 w-0.5 bg-slate-900/50 dark:bg-white/60"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 1-Tap Parent Weekly Readiness Summary Preview */}
      <section className="no-print rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/25 p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
            Parent / Guardian Weekly Readiness Summary (WhatsApp-Ready)
          </h2>
          <span className="text-[11px] text-slate-600 dark:text-slate-400">
            Tap “Copy Parent WhatsApp Summary” above to share
          </span>
        </div>
        <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 font-sans text-xs leading-relaxed text-slate-800 dark:text-slate-200">
          {parentWeeklyText}
        </pre>
      </section>

      {/* Shareable Read-Only Parent Weekly Report Link */}
      <section className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Link2 className="mt-0.5 h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Shareable Parent / Guardian Report Link
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Generate a private, read-only web link your parent or guardian can open on WhatsApp
                without creating an account. Shows your study consistency, subject mastery, and focus
                areas — never your email or password. You can revoke it any time.
              </p>
            </div>
          </div>
        </div>

        {shareError && (
          <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-semibold text-red-900 dark:text-red-200">
            {shareError}
          </div>
        )}

        <form onSubmit={handleCreateShareLink} className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            maxLength={60}
            value={shareLabel}
            onChange={(e) => setShareLabel(e.target.value)}
            placeholder="Label (e.g. Mum's Weekly Update)"
            aria-label="Parent report link label"
            className="min-h-[42px] flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
          />
          <select
            value={shareDays}
            onChange={(e) => setShareDays(Number(e.target.value) as 7 | 30 | 90)}
            aria-label="Link validity duration"
            className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            <option value={7}>Valid 7 days</option>
            <option value={30}>Valid 30 days</option>
            <option value={90}>Valid 90 days</option>
          </select>
          <button
            type="submit"
            disabled={creatingShare}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60 whitespace-nowrap"
          >
            <Link2 className="h-3.5 w-3.5" />
            {creatingShare ? 'Creating link…' : 'Create parent report link'}
          </button>
        </form>

        {shareLinks.length > 0 && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
            {shareLinks.map((link) => (
              <div
                key={link.id}
                className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {link.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Expires {new Date(link.expiresAt).toLocaleDateString('en-NG')} ·{' '}
                    {link.viewCount} view{link.viewCount === 1 ? '' : 's'}
                    {link.lastViewedAt
                      ? ` · Last opened ${new Date(link.lastViewedAt).toLocaleDateString('en-NG')}`
                      : ' · Not opened yet'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyShareUrl(link)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/45 px-3 py-1.5 text-xs font-semibold text-[#0B6E4F] dark:text-emerald-300"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedLinkId === link.id ? 'Copied!' : 'Copy link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreviewShareLink(link.token)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={revokingId === link.id}
                    onClick={() => handleRevokeShareLink(link.id)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-2.5 py-1.5 text-xs font-semibold text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {revokingId === link.id ? 'Revoking…' : 'Revoke'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recurring Mistakes + WASSCE Subject Marks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Recurring error patterns</h2>
          {(data?.recurringMistakes || []).length === 0 ? (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">No recurring error patterns recorded yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {data.recurringMistakes.map((m: any) => (
                <div key={m.misconceptionId} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{m.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {m.subject} · {m.skillName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-400 tabular-nums">
                      {m.count}×
                    </span>
                    {m.skillId && onPracticeSkill && (
                      <button
                        type="button"
                        onClick={() => onPracticeSkill(m.skillId)}
                        className="no-print min-h-[32px] rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-semibold text-[#0B6E4F] dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                      >
                        Fix now
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            WASSCE progress by subject &amp; theory marks
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.wassceBySubject || []).map((row: any) => (
              <div key={row.subject} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{row.subject}</span>
                  <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">Target {row.targetGrade}</span>
                </div>
                <div className="text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                  <div>
                    {row.attemptsCount > 0
                      ? `${row.correctCount} of ${row.attemptsCount} correct`
                      : 'Still to check'}
                  </div>
                  {row.theoryMarksTotal > 0 && (
                    <div className="text-[#0B6E4F] dark:text-emerald-400">
                      Theory: {row.theoryMarksEarned}/{row.theoryMarksTotal} marks
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Saved Questions (Revision Queue) & Separate Retry History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <Bookmark className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
              Saved Questions ({(data?.savedQuestions || []).length})
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Your personal revision queue</span>
          </div>
          {(data?.savedQuestions || []).length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No saved questions yet. Tap <strong>Save</strong> during Guided Practice or Paper Library to pin tricky questions here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.savedQuestions.map((sq: any) => {
                const badge = formatCompletenessBadge(sq.completenessStatus);
                return (
                  <div key={sq.questionId} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{sq.subject}</span>
                        <span>·</span>
                        <span>{sq.topic}</span>
                        <span>·</span>
                        <span className={`font-semibold ${badge.tone}`}>{badge.label}</span>
                      </div>
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                        {sq.stem}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={removingSavedId === sq.questionId}
                      onClick={() => handleRemoveSavedQuestion(sq.questionId)}
                      className="no-print shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-red-300 hover:text-red-700 disabled:opacity-50"
                    >
                      {removingSavedId === sq.questionId ? 'Removing…' : 'Remove'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <RotateCcw className="h-4 w-4 text-sky-700 dark:text-sky-400" />
              Retry History ({(data?.retryHistory || []).length})
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Tracked separately</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Retrying a question you missed helps lock in the method without changing your original first-attempt accuracy.
          </p>
          {(data?.retryHistory || []).length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">No separate retry attempts recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.retryHistory.slice(0, 8).map((r: any) => (
                <div key={r.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {r.subject} · {r.topic}
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 line-clamp-1">{r.stemPreview}</p>
                  </div>
                  <div className="shrink-0 text-right font-mono text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">1st: {r.originalOutcome}</span>
                    <span className="mx-1 text-slate-400">→</span>
                    <span
                      className={
                        r.retryOutcome === 'correct'
                          ? 'font-bold text-[#0B6E4F] dark:text-emerald-400'
                          : 'font-semibold text-amber-800 dark:text-amber-300'
                      }
                    >
                      Retry: {r.retryOutcome}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Disputed & Unresolved Items (Excluded from Score) */}
      {(data?.disputedAndUnresolved || []).length > 0 && (
        <section className="print-card rounded-2xl border border-amber-300 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/25 p-6 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-800 dark:text-amber-400 shrink-0" />
            <h2 className="text-base font-bold text-amber-950 dark:text-amber-100">
              Disputed &amp; Unresolved Questions ({data.disputedAndUnresolved.length})
            </h2>
          </div>
          <p className="text-xs text-amber-900 dark:text-amber-200">
            Questions marked <strong>unresolved</strong> (conflicting answer keys or missing diagram data) are automatically excluded from your first-attempt accuracy score until reviewed.
          </p>
          <div className="divide-y divide-amber-200/70 dark:divide-amber-800/50">
            {data.disputedAndUnresolved.map((item: any) => (
              <div key={item.questionId} className="py-2.5 text-xs space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {item.subject} · {item.topic}
                  </span>
                  <span className="font-mono text-[11px] font-bold uppercase text-amber-900 dark:text-amber-300">
                    {item.conflictStatus}
                    {item.reportStatus ? ` · report ${item.reportStatus}` : ''}
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-300">{item.stemPreview}</p>
                <p className="text-amber-900 dark:text-amber-300">Note: {item.conflictNote}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Syllabus Areas Not Yet Covered */}
      <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Syllabus skills you have not tested yet ({data?.uncoveredByStudent?.length || 0})
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(data?.uncoveredByStudent || []).map((s: any) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">{s.name}</div>
                <div className="text-slate-500 dark:text-slate-400 truncate">
                  {s.subject} · {s.topic} · {s.syllabusRef}
                </div>
              </div>
              {onPracticeSkill && (
                <button
                  type="button"
                  onClick={() => onPracticeSkill(s.id)}
                  className="no-print shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:border-[#0B6E4F] cursor-pointer whitespace-nowrap"
                >
                  Practise
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Curated Official & Reference Study Sites (Master Prompt Section 9) */}
      <section className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Reference Study Sites &amp; Official Examiner Resources
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            External reference directories and WAEC Chief Examiner portals for extra reading. Note: public access on an external website does not grant republication rights; SmartYou never scrapes or redistributes third-party papers without licence.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {REFERENCE_STUDY_SITES.map((site) => (
            <a
              key={site.name}
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 hover:border-[#0B6E4F] transition-colors space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0B6E4F] dark:group-hover:text-emerald-400">
                <span>{site.name}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                {site.focus}
              </p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};

interface AdminContentStudioProps {
  userRole: string;
  onSwitchAccount: (email: string) => void;
}

type GeneratorKind = 'logarithm' | 'quadratic' | 'kinematics' | 'ohms_law' | 'mole';

export const AdminContentStudio: React.FC<AdminContentStudioProps> = ({
  userRole,
  onSwitchAccount,
}) => {
  const isAuthorizedRole = userRole === 'teacher' || userRole === 'admin';
  const [items, setItems] = useState<any[]>([]);
  const [flaggedScripts, setFlaggedScripts] = useState<any[]>([]);
  const [classMisconceptions, setClassMisconceptions] = useState<any[]>([]);
  const [ledgerFilter, setLedgerFilter] = useState<string>('all');
  const [flaggedCount, setFlaggedCount] = useState(0);
  const [loading, setLoading] = useState(isAuthorizedRole);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(!isAuthorizedRole);

  // Teacher marking draft state keyed by attemptId
  const [markDrafts, setMarkDrafts] = useState<Record<number, { marksEarned: number; teacherFeedback: string }>>({});
  const [savingReviewId, setSavingReviewId] = useState<number | null>(null);

  // Student-reported errors & conflicting keys queue
  const [reportedIssues, setReportedIssues] = useState<any[]>([]);
  const [reportResolutionNotes, setReportResolutionNotes] = useState<Record<number, string>>({});
  const [resolvingReportId, setResolvingReportId] = useState<number | null>(null);

  // Import Past Question state
  const [pqSkillId, setPqSkillId] = useState('phy_kinematics_distance');
  const [pqExam, setPqExam] = useState('UTME');
  const [pqYear, setPqYear] = useState(2023);
  const [pqQuestionNo, setPqQuestionNo] = useState(19);
  const [pqPaper, setPqPaper] = useState('UTME Physics Paper I');
  const [pqRights, setPqRights] = useState('');
  const [pqStem, setPqStem] = useState('');
  const [pqOptA, setPqOptA] = useState('');
  const [pqOptB, setPqOptB] = useState('');
  const [pqOptC, setPqOptC] = useState('');
  const [pqOptD, setPqOptD] = useState('');
  const [pqCorrect, setPqCorrect] = useState<'A' | 'B' | 'C' | 'D'>('B');

  // Bulk Licensed Past-Paper JSON & CSV Importer (2000–2026) state
  const [bulkFormat, setBulkFormat] = useState<'csv' | 'json'>('csv');
  const [bulkJsonText, setBulkJsonText] = useState('');
  const [bulkRightsStatus, setBulkRightsStatus] = useState('');
  const [bulkSecondReviewer, setBulkSecondReviewer] = useState('');
  const [bulkPublishIfCleared, setBulkPublishIfCleared] = useState(false);
  const [importingBulk, setImportingBulk] = useState(false);

  // Server-side Licensed Past-Question API Connector (ALOC / SdashAPI) state
  const [apiStatus, setApiStatus] = useState<{ alocConfigured: boolean; sdashConfigured: boolean }>({
    alocConfigured: false,
    sdashConfigured: false,
  });
  const [syncProvider, setSyncProvider] = useState<'aloc' | 'sdash'>('aloc');
  const [syncExam, setSyncExam] = useState<'UTME' | 'WASSCE'>('UTME');
  const [syncSubject, setSyncSubject] = useState('Physics');
  const [syncYear, setSyncYear] = useState(2024);
  const [syncRights, setSyncRights] = useState('');
  const [syncReviewer, setSyncReviewer] = useState('');
  const [syncPublish, setSyncPublish] = useState(false);
  const [syncingApi, setSyncingApi] = useState(false);

  // Expanded Deterministic Code-Computed Variant Generator state
  const [genKind, setGenKind] = useState<GeneratorKind>('logarithm');
  const [basePrime, setBasePrime] = useState<2 | 3 | 5 | 7>(5);
  const [exponent, setExponent] = useState<2 | 3>(3);
  const [powerOfTen, setPowerOfTen] = useState<2 | 3 | 4>(2);
  const [quadA, setQuadA] = useState(2);
  const [quadR1, setQuadR1] = useState(4);
  const [quadR2Num, setQuadR2Num] = useState(-3);
  const [kinAccel, setKinAccel] = useState(4);
  const [kinTime, setKinTime] = useState(6);
  const [ohmV, setOhmV] = useState(12);
  const [ohmR1, setOhmR1] = useState(6);
  const [ohmR2, setOhmR2] = useState(3);
  const [ohmMode, setOhmMode] = useState<'parallel' | 'series'>('parallel');
  const [moleCompound, setMoleCompound] = useState<'Na2CO3' | 'CaCO3' | 'NaOH' | 'H2SO4'>('Na2CO3');
  const [moleAmount, setMoleAmount] = useState(0.25);

  // School Classrooms & Homework Drills state
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [allSkills, setAllSkills] = useState<any[]>([]);
  const [newClassName, setNewClassName] = useState('');
  const [newClassSubject, setNewClassSubject] = useState('Physics');
  const [creatingClass, setCreatingClass] = useState(false);
  const [assignClassId, setAssignClassId] = useState<number | null>(null);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignSkillId, setAssignSkillId] = useState('phy_kinematics_distance');
  const [assignTarget, setAssignTarget] = useState(5);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Interactive Classroom Student x Skill Mastery Heatmap state
  const [heatmapClassId, setHeatmapClassId] = useState<number | null>(null);
  const [heatmapData, setHeatmapData] = useState<any | null>(null);
  const [loadingHeatmap, setLoadingHeatmap] = useState(false);
  const [expandedAssignmentId, setExpandedAssignmentId] = useState<number | null>(null);
  const [deletingAssignmentId, setDeletingAssignmentId] = useState<number | null>(null);

  const [aiGovernance, setAiGovernance] = useState<{
    release?: { version: string; channel: string; buildDate: string };
    aiTutor?: {
      totalRequests: number;
      liveSuccessCount: number;
      failoverSuccessCount: number;
      preVerifiedFallbackCount: number;
      failureCount: number;
      avgLatencyMs: number;
      lastSuccessAt: string | null;
      lastErrorAt: string | null;
      lastErrorSummary: string | null;
    };
  } | null>(null);

  const loadAdmin = async () => {
    if (!isAuthorizedRole) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setForbidden(false);
    try {
      const [res, clsRes, apiStat, reportsRes, aiHealthRes] = await Promise.all([
        apiFetch('/api/admin/content'),
        apiFetch('/api/classrooms'),
        apiFetch('/api/admin/licensed-api-status').catch(() => ({
          alocConfigured: false,
          sdashConfigured: false,
        })),
        apiFetch('/api/governance/reports').catch(() => ({ reports: [] })),
        apiFetch('/api/governance/ai-health').catch(() => null),
      ]);
      setApiStatus(apiStat);
      setReportedIssues(reportsRes.reports || []);
      setAiGovernance(aiHealthRes);
      setItems(res.questions || []);
      setFlaggedCount(res.flaggedTheoryCount || 0);
      const scripts = res.flaggedTheoryScripts || [];
      setFlaggedScripts(scripts);
      setClassMisconceptions(res.classMisconceptions || []);
      const fetchedClasses = clsRes.classrooms || [];
      setClassrooms(fetchedClasses);
      setAllSkills(clsRes.skills || []);
      if (fetchedClasses.length > 0 && !assignClassId) {
        setAssignClassId(fetchedClasses[0].id);
      }
      if (fetchedClasses.length > 0 && !heatmapClassId) {
        setHeatmapClassId(fetchedClasses[0].id);
      }
      setMarkDrafts((prev) => {
        const next = { ...prev };
        for (const s of scripts) {
          if (!next[s.attemptId]) {
            next[s.attemptId] = {
              marksEarned: s.marksEarned ?? 0,
              teacherFeedback: s.teacherFeedback || '',
            };
          }
        }
        return next;
      });
    } catch (err: any) {
      if (String(err.message || '').toLowerCase().includes('teacher') || String(err.message || '').includes('403')) {
        setForbidden(true);
      } else {
        setError(err.message || 'Could not load governance studio.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, [userRole]);

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setCreatingClass(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiFetch('/api/classrooms', {
        method: 'POST',
        body: JSON.stringify({ name: newClassName.trim(), subject: newClassSubject }),
      });
      setNewClassName('');
      setFeedback(`Classroom "${res.classroom.name}" created with Join Code ${res.classroom.joinCode}.`);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message || 'Could not create classroom.');
    } finally {
      setCreatingClass(false);
    }
  };

  const loadHeatmap = async (classId: number) => {
    setLoadingHeatmap(true);
    try {
      const res = await apiFetch(`/api/classrooms/${classId}/heatmap`);
      setHeatmapData(res);
    } catch {
      setHeatmapData(null);
    } finally {
      setLoadingHeatmap(false);
    }
  };

  useEffect(() => {
    if (isAuthorizedRole && heatmapClassId) {
      loadHeatmap(heatmapClassId);
    } else {
      setHeatmapData(null);
    }
  }, [isAuthorizedRole, heatmapClassId]);

  const handleDeleteAssignment = async (classroomId: number, assignmentId: number) => {
    setDeletingAssignmentId(assignmentId);
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/classrooms/${classroomId}/assignments/${assignmentId}`, {
        method: 'DELETE',
      });
      setFeedback('Removed assignment from classroom.');
      await Promise.all([loadAdmin(), loadHeatmap(classroomId)]);
    } catch (err: any) {
      setError(err.message || 'Could not remove assignment.');
    } finally {
      setDeletingAssignmentId(null);
    }
  };

  const handleQuickAssignFromHeatmap = (skill: { skillId: string; topic: string; name: string }) => {
    if (heatmapClassId) setAssignClassId(heatmapClassId);
    setAssignSkillId(skill.skillId);
    setAssignTitle(`Targeted Review: ${skill.topic}`);
    setAssignTarget(5);
    setFeedback(`Pre-filled homework drill for "${skill.name}" above — click Assign drill to publish.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignClassId || !assignTitle.trim()) return;
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/classrooms/${assignClassId}/assignments`, {
        method: 'POST',
        body: JSON.stringify({
          title: assignTitle.trim(),
          skillId: assignSkillId,
          targetQuestions: assignTarget,
          dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
        }),
      });
      setAssignTitle('');
      setFeedback('Assigned targeted homework drill to your classroom.');
      await loadAdmin();
      if (heatmapClassId === assignClassId) {
        await loadHeatmap(assignClassId);
      }
    } catch (err: any) {
      setError(err.message || 'Could not assign homework drill.');
    }
  };

  const handleSaveTheoryReview = async (attemptId: number) => {
    const draft = markDrafts[attemptId];
    if (!draft) return;
    setSavingReviewId(attemptId);
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/theory-reviews/${attemptId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          marksEarned: draft.marksEarned,
          teacherFeedback: draft.teacherFeedback,
          resolveFlag: true,
        }),
      });
      setFeedback(`Saved teacher grade for Attempt #${attemptId} and updated student mastery.`);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message || 'Failed to save teacher mark.');
    } finally {
      setSavingReviewId(null);
    }
  };

  const handleImportPast = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const matchedSkill = allSkills.find((sk: any) => sk.id === pqSkillId);
    const subjectVal = matchedSkill?.subject || 'Physics';
    const topicVal = matchedSkill?.topic || 'Kinematics';
    const syllabusRefVal = matchedSkill?.syllabusRef || 'JAMB-PHY-MECH-03';
    try {
      const res = await apiFetch('/api/admin/import-past-question', {
        method: 'POST',
        body: JSON.stringify({
          subject: subjectVal,
          topic: topicVal,
          skillId: pqSkillId,
          exam: pqExam,
          year: pqYear,
          paper: pqPaper,
          questionNo: pqQuestionNo,
          rightsStatus: pqRights,
          stem: pqStem,
          options: {
            A: pqOptA.trim(),
            B: pqOptB.trim(),
            C: pqOptC.trim(),
            D: pqOptD.trim(),
          },
          correctOption: pqCorrect,
          syllabusRef: syllabusRefVal,
        }),
      });
      setFeedback(res.rightsGateMessage);
      setPqStem('');
      setPqRights('');
      setPqOptA('');
      setPqOptB('');
      setPqOptC('');
      setPqOptD('');
      await loadAdmin();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleBulkFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isJson = file.name.toLowerCase().endsWith('.json');
    setBulkFormat(isJson ? 'json' : 'csv');
    const reader = new FileReader();
    reader.onload = () => {
      setBulkJsonText(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const bulkPreviewCount = (() => {
    const trimmed = bulkJsonText.trim();
    if (!trimmed) return 0;
    if (bulkFormat === 'json' || trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
        return arr.length;
      } catch {
        return 0;
      }
    }
    return parsePastPaperCsv(trimmed).items.length;
  })();

  const handleImportBulkPastPapers = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const trimmed = bulkJsonText.trim();
    if (!trimmed) {
      setError('Paste CSV rows or a JSON array of licensed past questions first.');
      return;
    }

    const treatAsJson = bulkFormat === 'json' || trimmed.startsWith('[') || trimmed.startsWith('{');
    let bodyPayload: Record<string, any> = {
      rightsStatus: bulkRightsStatus,
      secondReviewer: bulkSecondReviewer,
      publishIfCleared: bulkPublishIfCleared,
    };

    if (treatAsJson) {
      let parsed: any;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        setError('Invalid JSON format. Provide a JSON array or switch format to CSV.');
        return;
      }
      const itemsArray = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : null;
      if (!itemsArray || itemsArray.length === 0) {
        setError('JSON must be a non-empty array of past question objects.');
        return;
      }
      bodyPayload.items = itemsArray;
    } else {
      const parsedCsv = parsePastPaperCsv(trimmed);
      if (parsedCsv.error || parsedCsv.items.length === 0) {
        setError(parsedCsv.error || 'CSV has no parseable question rows.');
        return;
      }
      bodyPayload.csvText = trimmed;
    }

    setImportingBulk(true);
    try {
      const res = await apiFetch('/api/admin/import-past-papers-bulk', {
        method: 'POST',
        body: JSON.stringify(bodyPayload),
      });
      setFeedback(
        `${res.message}${res.skippedCount > 0 ? ` (${res.skippedCount} skipped due to missing fields.)` : ''}`
      );
      setBulkJsonText('');
      await loadAdmin();
    } catch (err: any) {
      setError(err.message || 'Bulk import failed.');
    } finally {
      setImportingBulk(false);
    }
  };

  const handleSyncLicensedApi = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSyncingApi(true);
    try {
      const res = await apiFetch('/api/admin/sync-licensed-api', {
        method: 'POST',
        body: JSON.stringify({
          provider: syncProvider,
          exam: syncExam,
          subject: syncSubject,
          year: syncYear,
          rightsStatus: syncRights,
          secondReviewer: syncReviewer,
          publishIfCleared: syncPublish,
        }),
      });
      setFeedback(`${res.message} (Fetched ${res.fetchedCount} items from ${syncProvider.toUpperCase()}.)`);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message || 'Could not sync from licensed provider.');
    } finally {
      setSyncingApi(false);
    }
  };

  const handleGenerateVariant = async () => {
    setError(null);
    setFeedback(null);
    try {
      const payload =
        genKind === 'logarithm'
          ? { kind: 'logarithm', basePrime, exponent, powerOfTen }
          : genKind === 'quadratic'
            ? { kind: 'quadratic', a: quadA, root1: quadR1, root2Numerator: quadR2Num }
            : genKind === 'kinematics'
              ? { kind: 'kinematics', accel: kinAccel, timeSec: kinTime }
              : genKind === 'ohms_law'
                ? { kind: 'ohms_law', voltage: ohmV, r1: ohmR1, r2: ohmR2, mode: ohmMode }
                : { kind: 'mole', compound: moleCompound, moles: moleAmount };

      const res = await apiFetch('/api/admin/generate-math-variant', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const ansText = res.variant.options
        ? `Answer ${res.variant.correctOption}: ${res.variant.options[res.variant.correctOption]}`
        : `Theory key: ${res.variant.correctOption}`;
      setFeedback(`Generated code-verified draft: "${res.variant.stem}" (${ansText}). ${res.note}`);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handlePublishReview = async (id: string, rightsStatus: string, secondReviewer: string) => {
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/admin/questions/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'publish', rightsStatus, secondReviewer }),
      });
      setFeedback(`Question ${id} verified and published.`);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleResolveReport = async (
    reportId: number,
    status: 'open' | 'resolved' | 'dismissed',
    conflictStatus?: 'verified' | 'disputed' | 'unresolved'
  ) => {
    setResolvingReportId(reportId);
    setError(null);
    setFeedback(null);
    try {
      const note = reportResolutionNotes[reportId] || '';
      await apiFetch(`/api/governance/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, conflictStatus, resolutionNote: note }),
      });
      setFeedback(
        conflictStatus === 'unresolved'
          ? `Report #${reportId} updated — question marked UNRESOLVED and excluded from student scoring denominators.`
          : conflictStatus === 'verified'
            ? `Report #${reportId} resolved and question key verified.`
            : `Report #${reportId} marked ${status}.`
      );
      await loadAdmin();
    } catch (err: any) {
      setError(err.message || 'Could not update reported issue.');
    } finally {
      setResolvingReportId(null);
    }
  };

  if (forbidden || !isAuthorizedRole) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-5">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-6 w-6 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Teacher &amp; Admin Role Required
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              The WASSCE Theory Marking Queue, Class Misconception Heatmap, and Content Governance
              tools are server-protected so student accounts cannot modify verified answer keys or
              publish unverified items.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs text-slate-700 dark:text-slate-300 space-y-2">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            Want to inspect the Teacher Marking Queue &amp; Content Studio right now?
          </p>
          <p>
            Switch to the seeded school teacher account (<strong className="text-slate-900 dark:text-slate-100">Mrs. Adeyemi</strong>,{' '}
            <code className="font-mono text-slate-900 dark:text-emerald-300">teacher@smartyou.ng</code>) to review Amina&apos;s flagged
            WASSCE completing-the-square script and generate code-verified STEM variants.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSwitchAccount('teacher@smartyou.ng')}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F]"
        >
          <ClipboardCheck className="h-4 w-4" />
          Sign in as Teacher (Mrs. Adeyemi)
        </button>
      </div>
    );
  }

  const maxMisconceptionCount = Math.max(
    1,
    ...classMisconceptions.map((m) => Number(m.occurrences) || 0)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Teacher Marking Queue &amp; Content Integrity Studio
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Review flagged WASSCE Theory scripts, spot class-wide misconceptions, generate
          code-verified STEM variants, and enforce two-person publishing governance.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-sm font-medium text-emerald-950 dark:text-emerald-200">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 dark:border-rose-900/60 bg-red-50 dark:bg-rose-950/30 p-4 text-sm font-medium text-red-900 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Teacher/Admin AI Tutor Reliability & Release Verification */}
      {aiGovernance?.aiTutor && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                AI Tutor Reliability &amp; Release Monitor (Staff Only)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tracks live model availability, automatic failovers, pre-verified study fallbacks, and average response time.
              </p>
            </div>
            {aiGovernance.release && (
              <span className="font-mono text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                Release v{aiGovernance.release.version} ({aiGovernance.release.channel})
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-3">
              <p className="text-slate-500 dark:text-slate-400">Live Requests</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                {aiGovernance.aiTutor.totalRequests}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-3">
              <p className="text-slate-500 dark:text-slate-400">Live Success</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-[#0B6E4F] dark:text-emerald-400">
                {aiGovernance.aiTutor.liveSuccessCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-3">
              <p className="text-slate-500 dark:text-slate-400">Model Failovers</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-sky-700 dark:text-sky-400">
                {aiGovernance.aiTutor.failoverSuccessCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-3">
              <p className="text-slate-500 dark:text-slate-400">Verified Fallbacks</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-amber-700 dark:text-amber-400">
                {aiGovernance.aiTutor.preVerifiedFallbackCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 p-3">
              <p className="text-slate-500 dark:text-slate-400">Avg Latency</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                {aiGovernance.aiTutor.avgLatencyMs > 0 ? `${aiGovernance.aiTutor.avgLatencyMs} ms` : '—'}
              </p>
            </div>
          </div>
          {aiGovernance.aiTutor.lastErrorSummary && (
            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              Last recorded upstream notice: {aiGovernance.aiTutor.lastErrorSummary}
            </p>
          )}
        </section>
      )}

      {/* Reported Errors & Conflicting Keys Queue (Master Prompt Section 3 & 8) */}
      <section className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-700 dark:text-amber-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Reported Issues &amp; Conflicting Answer Keys Queue (
              {reportedIssues.filter((r) => r.status === 'open').length} open / {reportedIssues.length} total)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Mark conflicting or missing-diagram items as Unresolved to exclude them from student scores.
          </span>
        </div>

        {reportedIssues.length === 0 ? (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            No student error reports yet. When a student flags a conflicting key or missing diagram, it appears here for verification.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
            {reportedIssues.slice(0, 15).map((rep) => (
              <div key={rep.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">#{rep.id}</span>
                    <span className="font-semibold text-amber-900 dark:text-amber-300 uppercase">
                      {String(rep.issueType || '').replace(/_/g, ' ')}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">·</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {rep.questionSummary
                        ? `${rep.questionSummary.subject} · ${rep.questionSummary.topic}`
                        : rep.questionId}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span
                      className={
                        rep.status === 'open'
                          ? 'font-bold text-amber-800 dark:text-amber-400'
                          : 'font-semibold text-emerald-800 dark:text-emerald-400'
                      }
                    >
                      report: {rep.status}
                    </span>
                    {rep.questionSummary && (
                      <span className="text-slate-600 dark:text-slate-400">
                        · key: <strong className="text-slate-900 dark:text-slate-200">{rep.questionSummary.conflictStatus}</strong>
                      </span>
                    )}
                  </div>
                </div>

                {rep.questionSummary && (
                  <p className="text-slate-700 dark:text-slate-300 line-clamp-2">
                    <strong className="text-slate-900 dark:text-slate-100">Question:</strong> {rep.questionSummary.stem} (Key: {rep.questionSummary.correctOption})
                  </p>
                )}
                <p className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5 text-slate-800 dark:text-slate-200">
                  <strong className="text-slate-900 dark:text-slate-100">Student report:</strong> {rep.details}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={reportResolutionNotes[rep.id] ?? rep.resolutionNote ?? ''}
                    onChange={(e) =>
                      setReportResolutionNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                    }
                    placeholder="Resolution / conflict note shown to students..."
                    className="min-h-[36px] flex-1 min-w-[200px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    disabled={resolvingReportId === rep.id}
                    onClick={() => handleResolveReport(rep.id, 'resolved', 'unresolved')}
                    className="min-h-[36px] rounded-lg border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 font-semibold text-amber-950 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70 disabled:opacity-50"
                  >
                    Mark Unresolved (Exclude from score)
                  </button>
                  <button
                    type="button"
                    disabled={resolvingReportId === rep.id}
                    onClick={() => handleResolveReport(rep.id, 'resolved', 'verified')}
                    className="min-h-[36px] rounded-lg bg-[#0B6E4F] px-3 py-1.5 font-semibold text-white hover:bg-[#09593F] disabled:opacity-50"
                  >
                    Verify &amp; Resolve
                  </button>
                  <button
                    type="button"
                    disabled={resolvingReportId === rep.id}
                    onClick={() => handleResolveReport(rep.id, 'dismissed')}
                    className="min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* School Classrooms & Targeted Homework Drills */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <School className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              My School Classrooms &amp; Assigned Homework Drills ({classrooms.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Share the 6-letter join code so students link straight to your class drills.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Create Classroom Form */}
          <form onSubmit={handleCreateClassroom} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">Create New Classroom</h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="e.g. SS3 Commercial B"
                className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              <select
                value={newClassSubject}
                onChange={(e) => setNewClassSubject(e.target.value)}
                className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
              >
                {ALL_17_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={creatingClass}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {creatingClass ? 'Creating...' : 'Create classroom & join code'}
            </button>
          </form>

          {/* Assign Homework Drill Form */}
          <form onSubmit={handleCreateAssignment} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Assign 15-Minute Skill Drill
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <select
                value={assignClassId ?? ''}
                onChange={(e) => setAssignClassId(Number(e.target.value))}
                className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.joinCode})
                  </option>
                ))}
              </select>
              <select
                value={assignSkillId}
                onChange={(e) => setAssignSkillId(e.target.value)}
                className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
              >
                {allSkills.map((sk: any) => (
                  <option key={sk.id} value={sk.id}>
                    {sk.subject}: {sk.topic}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <input
                type="text"
                required
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                placeholder="Homework title (e.g. Weekend Mole Concept Drill)"
                className="min-h-[42px] flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              <input
                type="number"
                min={2}
                max={20}
                value={assignTarget}
                onChange={(e) => setAssignTarget(Number(e.target.value))}
                aria-label="Target questions"
                className="min-h-[42px] w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={classrooms.length === 0}
                className="min-h-[42px] rounded-lg bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50"
              >
                Assign drill
              </button>
            </div>
          </form>
        </div>

        {/* Active Classrooms List */}
        {classrooms.length > 0 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {classrooms.map((cls: any) => (
              <div key={cls.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{cls.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cls.subject} · {cls.students?.length || 0} student
                      {(cls.students?.length || 0) === 1 ? '' : 's'} enrolled
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(cls.joinCode);
                        setCopiedCode(cls.joinCode);
                        setTimeout(() => setCopiedCode(null), 2000);
                      } catch {
                        // ignore clipboard error
                      }
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1 font-mono text-xs font-bold text-[#0B6E4F] dark:text-emerald-300"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedCode === cls.joinCode ? 'Copied!' : `Code: ${cls.joinCode}`}
                  </button>
                </div>

                {cls.students?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Enrolled Students
                    </p>
                    {cls.students.map((st: any) => (
                      <div key={st.id} className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {st.firstName} <span className="text-slate-400 dark:text-slate-500">({st.email})</span>
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                          {st.attemptsCount} attempts · {st.prioritySkills} priority
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {cls.assignments?.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Assigned Drills
                    </p>
                    {cls.assignments.map((a: any) => (
                      <div key={a.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">{a.title}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[11px] text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                            {a.completedStudents}/{a.totalStudents} done ({a.targetQuestions} Q)
                          </span>
                          <button
                            type="button"
                            disabled={deletingAssignmentId === a.id}
                            onClick={() => handleDeleteAssignment(cls.id, a.id)}
                            aria-label={`Remove assignment ${a.title}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 dark:hover:bg-rose-950/50 hover:text-red-700 dark:hover:text-rose-400 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Classroom Student x Skill Mastery Heatmap & Assignment Tracker */}
      {classrooms.length > 0 && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Grid3X3 className="mt-0.5 h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Classroom Mastery Heatmap (Student × Syllabus Skill)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  Spot exactly which students need intervention on each syllabus topic. Click{' '}
                  <strong>Assign</strong> on any weak skill column to pre-fill a targeted drill.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {classrooms.map((cls: any) => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setHeatmapClassId(cls.id)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    heatmapClassId === cls.id
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {cls.name} ({cls.subject})
                </button>
              ))}
            </div>
          </div>

          {/* Dual-coded Legend (Color + Text Code) */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#0B6E4F] font-mono text-[10px] font-bold text-white">M</span>
              Mastered / Strong
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-sky-100 dark:bg-sky-900/70 font-mono text-[10px] font-bold text-sky-900 dark:text-sky-200">D</span>
              Developing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-amber-100 dark:bg-amber-900/70 font-mono text-[10px] font-bold text-amber-900 dark:text-amber-200">P</span>
              Priority intervention
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold text-slate-500">—</span>
              Unchecked
            </span>
          </div>

          {loadingHeatmap ? (
            <div className="h-36 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          ) : !heatmapData || (heatmapData.students || []).length === 0 ? (
            <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 text-xs text-slate-600 dark:text-slate-400">
              No students enrolled in this classroom yet. Share join code{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {heatmapData?.classroom?.joinCode}
              </strong>{' '}
              so student mastery cells populate live here.
            </p>
          ) : (
            <div className="space-y-5">
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                    <tr>
                      <th className="p-3 font-bold text-slate-700 dark:text-slate-200 sticky left-0 bg-slate-50 dark:bg-slate-800/90 min-w-[160px]">
                        Student
                      </th>
                      <th className="p-3 font-bold text-slate-700 dark:text-slate-200 text-center whitespace-nowrap">
                        Accuracy
                      </th>
                      {(heatmapData.skills || []).map((col: any) => (
                        <th key={col.skillId} className="p-3 align-top min-w-[120px]">
                          <div className="space-y-1">
                            <p className="font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                              {col.topic}
                            </p>
                            <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {col.readinessPct}% ready · {col.priority} priority
                            </p>
                            <button
                              type="button"
                              onClick={() => handleQuickAssignFromHeatmap(col)}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-[#0B6E4F] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                            >
                              + Assign
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(heatmapData.students || []).map((st: any) => (
                      <tr key={st.studentId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="p-3 font-semibold text-slate-900 dark:text-slate-100 sticky left-0 bg-white dark:bg-slate-900">
                          <div>{st.firstName}</div>
                          <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                            {st.totalAttempts} attempts · {st.priorityCount} priority
                          </div>
                        </td>
                        <td className="p-3 text-center font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
                          {st.overallAccuracyPct !== null ? `${st.overallAccuracyPct}%` : '—'}
                        </td>
                        {st.cells.map((cell: any) => {
                          const style =
                            cell.status === 'mastered' || cell.status === 'strong'
                              ? {
                                  code: cell.status === 'mastered' ? 'M' : 'S',
                                  cls: 'bg-[#0B6E4F] text-white',
                                  label: cell.status === 'mastered' ? 'Mastered' : 'Strong',
                                }
                              : cell.status === 'developing'
                                ? {
                                    code: 'D',
                                    cls: 'bg-sky-100 dark:bg-sky-900/70 text-sky-900 dark:text-sky-200',
                                    label: 'Developing',
                                  }
                                : cell.status === 'priority'
                                  ? {
                                      code: 'P',
                                      cls: 'bg-amber-100 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200',
                                      label: 'Priority',
                                    }
                                  : {
                                      code: '—',
                                      cls: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
                                      label: 'Unchecked',
                                    };

                          return (
                            <td key={cell.skillId} className="p-2.5 text-center">
                              <div
                                title={`${st.firstName} · ${style.label} (${cell.correct}/${cell.attempts} correct)`}
                                className={`mx-auto inline-flex min-w-[60px] flex-col items-center justify-center rounded-lg px-2 py-1.5 font-mono text-[11px] font-bold tabular-nums ${style.cls}`}
                              >
                                <span>{style.code}</span>
                                <span className="text-[10px] font-medium opacity-90">
                                  {cell.accuracyPct !== null ? `${cell.accuracyPct}%` : '0 Q'}
                                </span>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Per-Assignment Student Completion Breakdown */}
              {(heatmapData.assignments || []).length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Assignment Completion Breakdown ({heatmapData.assignments.length})
                  </h3>
                  <div className="space-y-2">
                    {heatmapData.assignments.map((a: any) => {
                      const pct =
                        a.totalStudents > 0
                          ? Math.round((a.completedCount / a.totalStudents) * 100)
                          : 0;
                      const isExpanded = expandedAssignmentId === a.id;
                      return (
                        <div
                          key={a.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3.5 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 dark:text-slate-100">
                                {a.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {a.subject} · {a.skillName} · Target {a.targetQuestions} Q
                                {a.dueDate ? ` · Due ${a.dueDate}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                                {a.completedCount}/{a.totalStudents} done ({pct}%)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedAssignmentId(isExpanded ? null : a.id)
                                }
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                              >
                                {isExpanded ? 'Hide students' : 'View students'}
                              </button>
                            </div>
                          </div>

                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                            <div
                              className="h-full rounded-full bg-[#0B6E4F] dark:bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          {isExpanded && (
                            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2 md:grid-cols-3">
                              {(a.perStudent || []).map((ps: any) => (
                                <div
                                  key={ps.studentId}
                                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                                >
                                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                    {ps.firstName}
                                  </span>
                                  <span
                                    className={`font-mono text-[11px] font-bold tabular-nums ${
                                      ps.isComplete
                                        ? 'text-[#0B6E4F] dark:text-emerald-400'
                                        : 'text-amber-700 dark:text-amber-400'
                                    }`}
                                  >
                                    {ps.completedQuestions}/{ps.targetQuestions} Q{' '}
                                    {ps.isComplete ? 'Done' : 'Open'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Teacher WASSCE Theory Marking Queue */}
      {/* School Bulk Roster Import & Email-less Student PIN Slips */}
      <SchoolPinSlipStudio defaultJoinCode={classrooms[0]?.joinCode || 'SY-2027'} />

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              WASSCE Theory Marking Queue ({flaggedCount} awaiting teacher review)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Valid alternative methods are flagged so students are never unfairly penalised.
          </span>
        </div>

        {loading ? (
          <div className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        ) : flaggedScripts.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No flagged WASSCE Theory scripts right now. When a student writes an alternative method,
            it appears here for your M1/A1 mark confirmation.
          </p>
        ) : (
          <div className="space-y-4">
            {flaggedScripts.map((script: any) => {
              const draft = markDrafts[script.attemptId] || {
                marksEarned: script.marksEarned ?? 0,
                teacherFeedback: script.teacherFeedback || '',
              };
              const isResolved = !script.teacherReviewFlag && Boolean(script.teacherReviewedAt);

              return (
                <article
                  key={script.attemptId}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-700 dark:text-slate-300">
                      <strong className="text-slate-950 dark:text-slate-100">{script.studentName}</strong> ({script.studentEmail}) ·{' '}
                      <strong className="text-slate-900 dark:text-slate-100">{script.subject}</strong> · {script.topic} · Attempt #{script.attemptId}
                    </span>
                    {isResolved ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                        Reviewed by {script.teacherReviewedBy} ({script.marksEarned}/{script.marksTotal})
                      </span>
                    ) : (
                      <span className="font-semibold text-amber-800 dark:text-amber-400">
                        Flagged for teacher check ({script.marksEarned}/{script.marksTotal} auto)
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{script.stem}</p>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Student&apos;s Written Working
                      </span>
                      <p className="mt-1 whitespace-pre-line font-mono text-xs text-slate-900 dark:text-slate-100">
                        {script.writtenWork || '(No written steps submitted)'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        WASSCE Marking Criteria
                      </span>
                      <ul className="mt-1 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                        {(script.markingScheme || []).map((c: any, idx: number) => (
                          <li key={idx}>
                            <strong className="font-mono text-slate-900 dark:text-slate-100">{c.code}</strong> ({c.marks}m):{' '}
                            {c.description}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end pt-1">
                    <label className="sm:col-span-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Confirmed Marks (0–{script.marksTotal})
                      <input
                        type="number"
                        min={0}
                        max={script.marksTotal}
                        value={draft.marksEarned}
                        onChange={(e) =>
                          setMarkDrafts((prev) => ({
                            ...prev,
                            [script.attemptId]: {
                              ...draft,
                              marksEarned: Number(e.target.value),
                            },
                          }))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-sm text-slate-900 dark:text-slate-100"
                      />
                    </label>
                    <label className="sm:col-span-6 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Teacher feedback note to student
                      <input
                        type="text"
                        value={draft.teacherFeedback}
                        onChange={(e) =>
                          setMarkDrafts((prev) => ({
                            ...prev,
                            [script.attemptId]: {
                              ...draft,
                              teacherFeedback: e.target.value,
                            },
                          }))
                        }
                        placeholder="e.g. Valid completing-the-square method — full M1 + A1 awarded."
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                      />
                    </label>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        disabled={savingReviewId === script.attemptId}
                        onClick={() => handleSaveTheoryReview(script.attemptId)}
                        className="min-h-[40px] w-full rounded-lg bg-[#0B6E4F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
                      >
                        {savingReviewId === script.attemptId
                          ? 'Saving...'
                          : isResolved
                            ? 'Update mark'
                            : 'Save mark & resolve'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Class-Wide Misconception Heatmap */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-amber-700 dark:text-amber-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Class-Wide Misconception Heatmap</h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Ranked recurring error patterns aggregated across student attempts so teachers know which
          specific step to re-teach in class tomorrow.
        </p>
        {classMisconceptions.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">No class misconceptions recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {classMisconceptions.map((m: any) => {
              const widthPct = Math.max(12, Math.round((m.occurrences / maxMisconceptionCount) * 100));
              return (
                <div key={m.misconceptionId} className="space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">{m.label}</strong>
                      <span className="ml-2 text-slate-500 dark:text-slate-400">
                        {m.subject} · {m.skillName}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      {m.occurrences} misses · {m.affectedStudents}{' '}
                      {m.affectedStudents === 1 ? 'student' : 'students'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-600 dark:bg-amber-500"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bulk Licensed Past-Paper Spreadsheet (CSV) & JSON Importer + API Sync */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleImportBulkPastPapers}
          className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Bulk Upload Past Papers (CSV Spreadsheet or JSON · 2000–2026)
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Upload an Excel-exported <code className="text-slate-800 dark:text-slate-200">.csv</code> spreadsheet or <code className="text-slate-800 dark:text-slate-200">.json</code> file
                (up to 500 items per batch). Every imported year with rights clearance and a second
                reviewer upgrades automatically in the Student 2000–2026 Papers Archive.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setBulkFormat('csv');
                  setBulkJsonText(PAST_PAPER_CSV_TEMPLATE);
                }}
                className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Load CSV template
              </button>
              <button
                type="button"
                onClick={() => {
                  setBulkFormat('json');
                  setBulkJsonText(
                    JSON.stringify(
                      [
                        {
                          exam: 'UTME',
                          subject: 'Physics',
                          year: 2024,
                          paper: 'UTME Physics 2024 Paper I',
                          questionNo: 1,
                          topic: 'Kinematics',
                          stem: 'Paste licensed official question stem here...',
                          options: { A: '10 m', B: '20 m', C: '40 m', D: '80 m' },
                          correctOption: 'B',
                          workedSolution: 'Step-by-step worked solution...',
                        },
                      ],
                      null,
                      2
                    )
                  );
                }}
                className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Load JSON template
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={bulkRightsStatus}
              onChange={(e) => setBulkRightsStatus(e.target.value)}
              placeholder="Rights clearance (e.g. School WAEC License #...)"
              className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <input
              type="text"
              value={bulkSecondReviewer}
              onChange={(e) => setBulkSecondReviewer(e.target.value)}
              placeholder="Second reviewer name (required to publish)"
              className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <label className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
              <Upload className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
              <span>Upload .csv or .json</span>
              <input
                type="file"
                accept=".csv,text/csv,.json,application/json"
                onChange={handleBulkFile}
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <div className="inline-flex items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Input format:</span>
              <button
                type="button"
                onClick={() => setBulkFormat('csv')}
                className={`rounded-md px-2.5 py-1 font-semibold ${
                  bulkFormat === 'csv'
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                CSV Spreadsheet
              </button>
              <button
                type="button"
                onClick={() => setBulkFormat('json')}
                className={`rounded-md px-2.5 py-1 font-semibold ${
                  bulkFormat === 'json'
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                JSON Array
              </button>
            </div>
            <span className="font-mono tabular-nums text-[#0B6E4F] dark:text-emerald-400 font-semibold">
              {bulkPreviewCount} question{bulkPreviewCount === 1 ? '' : 's'} detected
            </span>
          </div>

          <textarea
            rows={5}
            required
            value={bulkJsonText}
            onChange={(e) => setBulkJsonText(e.target.value)}
            placeholder={
              bulkFormat === 'csv'
                ? 'exam,subject,year,paper,questionNo,topic,stem,optionA,optionB,optionC,optionD,correctOption,workedSolution'
                : '[{"exam":"UTME","subject":"Physics","year":2024,"stem":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"correctOption":"B"}]'
            }
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={bulkPublishIfCleared}
                onChange={(e) => setBulkPublishIfCleared(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-[#0B6E4F]"
              />
              <span>Publish immediately if Rights Clearance &amp; Second Reviewer are filled</span>
            </label>
            <button
              type="submit"
              disabled={importingBulk}
              className="min-h-[44px] rounded-xl bg-[#0B6E4F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
            >
              {importingBulk
                ? 'Importing batch...'
                : `Import ${bulkFormat.toUpperCase()} batch (${bulkPreviewCount})`}
            </button>
          </div>
        </form>

        {/* Server-Side Licensed Past-Question API Connector (ALOC / SdashAPI) */}
        <form
          onSubmit={handleSyncLicensedApi}
          className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <CloudDownload className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Licensed API Sync (ALOC / SdashAPI)
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Pull licensed WAEC/JAMB papers directly through the server proxy using server
                environment credentials (<code className="text-slate-800 dark:text-slate-200">ALOC_ACCESS_TOKEN</code> or{' '}
                <code className="text-slate-800 dark:text-slate-200">SDASH_API_KEY</code>). Credentials stay strictly server-side.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">ALOC Station</div>
              <div
                className={`mt-0.5 font-mono text-[11px] ${
                  apiStatus.alocConfigured ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {apiStatus.alocConfigured ? 'Server env ready' : 'Set ALOC_ACCESS_TOKEN'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">SdashAPI</div>
              <div
                className={`mt-0.5 font-mono text-[11px] ${
                  apiStatus.sdashConfigured ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {apiStatus.sdashConfigured ? 'Server env ready' : 'Set SDASH_API_KEY'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Provider
              <select
                value={syncProvider}
                onChange={(e) => setSyncProvider(e.target.value as 'aloc' | 'sdash')}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="aloc">ALOC Station API</option>
                <option value="sdash">SdashAPI</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Exam &amp; Year
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                <select
                  value={syncExam}
                  onChange={(e) => setSyncExam(e.target.value as 'UTME' | 'WASSCE')}
                  className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="UTME">UTME</option>
                  <option value="WASSCE">WASSCE</option>
                </select>
                <input
                  type="number"
                  min={2000}
                  max={2026}
                  value={syncYear}
                  onChange={(e) => setSyncYear(Number(e.target.value))}
                  className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </label>
          </div>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Subject
            <select
              value={syncSubject}
              onChange={(e) => setSyncSubject(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
            >
              {ALL_17_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={syncRights}
              onChange={(e) => setSyncRights(e.target.value)}
              placeholder="Rights reference (optional)"
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <input
              type="text"
              value={syncReviewer}
              onChange={(e) => setSyncReviewer(e.target.value)}
              placeholder="Second reviewer (for publish)"
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={syncPublish}
              onChange={(e) => setSyncPublish(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-[#0B6E4F]"
            />
            <span>Publish synced items if second reviewer is supplied</span>
          </label>

          <button
            type="submit"
            disabled={syncingApi}
            className="min-h-[44px] w-full rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-60"
          >
            {syncingApi
              ? 'Syncing from server proxy...'
              : `Sync ${syncExam} ${syncSubject} ${syncYear} via ${syncProvider === 'aloc' ? 'ALOC' : 'SdashAPI'}`}
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Past Question Rights-Gated Importer */}
        <form onSubmit={handleImportPast} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3.5">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Import Licensed Past Question</h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Leave <code className="text-slate-800 dark:text-slate-200">rights_status</code> blank to verify that SmartYou strictly keeps the item
            unpublished until rights clearance is entered.
          </p>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Syllabus Skill &amp; Subject
            <select
              value={pqSkillId}
              onChange={(e) => {
                const nextId = e.target.value;
                setPqSkillId(nextId);
                const sk = allSkills.find((s: any) => s.id === nextId);
                if (sk) {
                  setPqPaper(`${pqExam} ${sk.subject} Paper I`);
                }
              }}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-medium text-slate-900 dark:text-slate-100"
            >
              {allSkills.length > 0 ? (
                allSkills.map((sk: any) => (
                  <option key={sk.id} value={sk.id}>
                    {sk.subject} · {sk.topic} ({sk.syllabusRef})
                  </option>
                ))
              ) : (
                <option value="phy_kinematics_distance">Physics · Kinematics (JAMB-PHY-MECH-03)</option>
              )}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            <select
              value={pqExam}
              onChange={(e) => setPqExam(e.target.value)}
              aria-label="Exam body"
              className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="UTME">UTME</option>
              <option value="WASSCE">WASSCE</option>
            </select>
            <input
              type="number"
              value={pqYear}
              onChange={(e) => setPqYear(Number(e.target.value))}
              placeholder="Exam year"
              aria-label="Exam year"
              className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min={1}
              max={200}
              value={pqQuestionNo}
              onChange={(e) => setPqQuestionNo(Number(e.target.value))}
              placeholder="Q#"
              aria-label="Question number"
              className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <input
            type="text"
            value={pqPaper}
            onChange={(e) => setPqPaper(e.target.value)}
            placeholder="Paper (e.g. UTME Financial Accounting Paper I)"
            className="min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
          <input
            type="text"
            value={pqRights}
            onChange={(e) => setPqRights(e.target.value)}
            placeholder="Rights clearance status (leave blank to keep unpublished)"
            className="min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
          <textarea
            rows={2}
            required
            value={pqStem}
            onChange={(e) => setPqStem(e.target.value)}
            placeholder="Paste licensed past question stem..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              value={pqOptA}
              onChange={(e) => setPqOptA(e.target.value)}
              placeholder="Option A"
              className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <input
              type="text"
              required
              value={pqOptB}
              onChange={(e) => setPqOptB(e.target.value)}
              placeholder="Option B"
              className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <input
              type="text"
              required
              value={pqOptC}
              onChange={(e) => setPqOptC(e.target.value)}
              placeholder="Option C"
              className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <input
              type="text"
              required
              value={pqOptD}
              onChange={(e) => setPqOptD(e.target.value)}
              placeholder="Option D"
              className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Correct option:</span>
              <select
                value={pqCorrect}
                onChange={(e) => setPqCorrect(e.target.value as 'A' | 'B' | 'C' | 'D')}
                className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono text-xs font-bold text-slate-900 dark:text-slate-100"
              >
                {(['A', 'B', 'C', 'D'] as const).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500"
            >
              Import as draft
            </button>
          </div>
        </form>

        {/* Expanded Deterministic Code-Computed STEM Variant Generator */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Deterministic STEM Variant Generator
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Computes answer keys, distractors, and worked steps strictly in TypeScript code (never
            LLM arithmetic). Saved as <code className="text-slate-800 dark:text-slate-200">draft</code> pending second-person review.
          </p>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Topic family
            <select
              value={genKind}
              onChange={(e) => setGenKind(e.target.value as GeneratorKind)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
            >
              <option value="logarithm">Mathematics — Logarithms (Base 10)</option>
              <option value="quadratic">Mathematics — WASSCE Theory Quadratic</option>
              <option value="kinematics">Physics — Kinematics (Uniform Acceleration)</option>
              <option value="ohms_law">Physics — Ohm&apos;s Law (Series / Parallel)</option>
              <option value="mole">Chemistry — Mole Concept &amp; Molar Mass</option>
            </select>
          </label>

          {genKind === 'logarithm' && (
            <div className="grid grid-cols-3 gap-3">
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Base prime
                <select
                  value={basePrime}
                  onChange={(e) => setBasePrime(Number(e.target.value) as 2 | 3 | 5 | 7)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                >
                  {[2, 3, 5, 7].map((p) => (
                    <option key={p} value={p}>
                      log₁₀{p}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Exponent
                <select
                  value={exponent}
                  onChange={(e) => setExponent(Number(e.target.value) as 2 | 3)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value={2}>Squared (^2)</option>
                  <option value={3}>Cubed (^3)</option>
                </select>
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Power of 10
                <select
                  value={powerOfTen}
                  onChange={(e) => setPowerOfTen(Number(e.target.value) as 2 | 3 | 4)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value={2}>10² (100)</option>
                  <option value={3}>10³ (1,000)</option>
                  <option value={4}>10⁴ (10,000)</option>
                </select>
              </label>
            </div>
          )}

          {genKind === 'quadratic' && (
            <div className="grid grid-cols-3 gap-3">
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Coeff a
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={quadA}
                  onChange={(e) => setQuadA(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Root 1
                <input
                  type="number"
                  value={quadR1}
                  onChange={(e) => setQuadR1(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Root 2 num
                <input
                  type="number"
                  value={quadR2Num}
                  onChange={(e) => setQuadR2Num(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
          )}

          {genKind === 'kinematics' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Acceleration a (m/s²)
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={kinAccel}
                  onChange={(e) => setKinAccel(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Time t (s)
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={kinTime}
                  onChange={(e) => setKinTime(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
          )}

          {genKind === 'ohms_law' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Voltage (V)
                <input
                  type="number"
                  min={3}
                  max={48}
                  value={ohmV}
                  onChange={(e) => setOhmV(Number(e.target.value))}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                R₁ (Ω)
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={ohmR1}
                  onChange={(e) => setOhmR1(Number(e.target.value))}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                R₂ (Ω)
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={ohmR2}
                  onChange={(e) => setOhmR2(Number(e.target.value))}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Circuit
                <select
                  value={ohmMode}
                  onChange={(e) => setOhmMode(e.target.value as 'parallel' | 'series')}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="parallel">Parallel</option>
                  <option value="series">Series</option>
                </select>
              </label>
            </div>
          )}

          {genKind === 'mole' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Compound
                <select
                  value={moleCompound}
                  onChange={(e) =>
                    setMoleCompound(e.target.value as 'Na2CO3' | 'CaCO3' | 'NaOH' | 'H2SO4')
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value="Na2CO3">Na₂CO₃ (106 g/mol)</option>
                  <option value="CaCO3">CaCO₃ (100 g/mol)</option>
                  <option value="NaOH">NaOH (40 g/mol)</option>
                  <option value="H2SO4">H₂SO₄ (98 g/mol)</option>
                </select>
              </label>
              <label className="text-xs text-slate-700 dark:text-slate-300">
                Moles (mol)
                <select
                  value={moleAmount}
                  onChange={(e) => setMoleAmount(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value={0.2}>0.20 mol</option>
                  <option value={0.25}>0.25 mol</option>
                  <option value={0.5}>0.50 mol</option>
                  <option value={1.5}>1.50 mol</option>
                  <option value={2}>2.00 mol</option>
                </select>
              </label>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerateVariant}
            className="min-h-[44px] rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#09593F]"
          >
            Generate code-verified variant (draft)
          </button>
        </div>
      </div>

      {/* Provenance & Calibration Ledger */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Item Provenance &amp; Calibration Ledger ({items.length} items)
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {['all', 'draft', ...ALL_17_SUBJECTS].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setLedgerFilter(f)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  ledgerFilter === f
                    ? 'bg-[#0B6E4F] text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {f === 'all' ? 'All' : f === 'draft' ? 'Drafts' : f}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="h-32 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" />
        ) : (
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="pb-2.5 pr-4 font-semibold">Item &amp; Source</th>
                <th className="pb-2.5 pr-4 font-semibold">Status &amp; Rights</th>
                <th className="pb-2.5 pr-4 font-semibold">Calibration</th>
                <th className="pb-2.5 pr-4 font-semibold">Option Picks</th>
                <th className="pb-2.5 font-semibold">Governance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items
                .filter((q) => {
                  if (ledgerFilter === 'all') return true;
                  if (ledgerFilter === 'draft') return q.status !== 'published';
                  return q.subject === ledgerFilter;
                })
                .slice(0, 15)
                .map((q) => (
                  <tr key={q.id} className="align-top">
                    <td className="py-3 pr-4 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">{q.stem}</div>
                      <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                        {q.subject} · {q.sourceType.replace(/_/g, ' ')}
                        {q.year ? ` · ${q.exam} ${q.year} (${q.paper})` : ' · Original (no past year)'}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <div
                        className={
                          q.status === 'published'
                            ? 'font-semibold text-emerald-800 dark:text-emerald-400'
                            : 'font-semibold text-amber-800 dark:text-amber-400'
                        }
                      >
                        {q.status}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Rights: {q.rightsStatus || 'MISSING (blocked)'}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        2nd check: {q.secondReviewer || 'Pending'}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums">
                      <div
                        className={
                          q.calibration.isCalibrated ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : 'text-slate-600 dark:text-slate-300'
                        }
                      >
                        {q.calibration.calibrationLabel}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {q.calibration.attemptsCount} attempts
                        {q.calibration.percentCorrect !== null ? ` · ${q.calibration.percentCorrect}%` : ''}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {Object.entries(q.calibration.optionDistribution || {}).length > 0
                        ? Object.entries(q.calibration.optionDistribution)
                            .map(([k, v]) => `${k}:${v}`)
                            .join(' ')
                        : '—'}
                      {q.calibration.weakDistractors?.length > 0 && (
                        <div className="text-amber-800 dark:text-amber-400">
                          Weak: {q.calibration.weakDistractors.join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3">
                      {q.status !== 'published' ? (
                        <button
                          type="button"
                          onClick={() =>
                            handlePublishReview(
                              q.id,
                              q.rightsStatus || '',
                              'Dr. M. Adebayo (Second Reviewer)'
                            )
                          }
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          Try publish
                        </button>
                      ) : (
                        <span className="text-emerald-800 dark:text-emerald-400 font-semibold">Live</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};

export const ProofAndPilotView: React.FC<{
  onSwitchAccount: (email: string) => void;
}> = ({ onSwitchAccount }) => {
  const [proof, setProof] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/proof/amina-vs-chidi')
      .then(setProof)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />;
  }

  const pilot = proof?.pilotStudy;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
          Personalisation Proof &amp; School Pilot Summary
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Live database proof that two students with the exact same score receive distinct
          explanations, flashcards, and next lessons, alongside the SS3 pilot retention benchmark.
        </p>
      </div>

      {/* Amina vs Chidi Side-by-Side from Real PostgreSQL Rows */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[proof?.amina, proof?.chidi].filter(Boolean).map((student: any) => (
          <article key={student.email} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{student.firstName}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Physics kinematics score: <strong className="font-mono text-slate-800 dark:text-slate-200">{student.physicsScore}</strong>{' '}
                  (same score, different error)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSwitchAccount(student.email)}
                className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F] dark:hover:text-emerald-400 whitespace-nowrap"
              >
                Sign in as {student.firstName}
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-bold text-slate-700 dark:text-slate-300">Saved student attempts behind this difference:</div>
              <ul className="space-y-1 font-mono text-slate-600 dark:text-slate-400">
                {student.savedAttempts.map((a: any) => (
                  <li key={a.id}>
                    Attempt #{a.id} · {a.questionId} · Picked <strong className="text-slate-900 dark:text-slate-100">{a.selectedOption}</strong> (
                    {a.misconceptionId})
                  </li>
                ))}
              </ul>
            </div>

            {student.optionExplanationShown && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 text-xs space-y-1">
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  Option-specific explanation shown (Option {student.optionExplanationShown.option}):
                </div>
                <p className="text-slate-700 dark:text-slate-300">{student.optionExplanationShown.represents}</p>
                <p className="text-red-800 dark:text-rose-400">{student.optionExplanationShown.whereBroke}</p>
              </div>
            )}

            {student.flashcard && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/35 p-3.5 text-xs space-y-1">
                <div className="font-bold text-emerald-900 dark:text-emerald-300">Personalised flashcard generated:</div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">{student.flashcard.front}</p>
                <p className="text-slate-700 dark:text-slate-300">{student.flashcard.back}</p>
              </div>
            )}

            <div className="text-xs text-slate-700 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
              <strong className="text-slate-900 dark:text-slate-100">Next lesson rationale:</strong> {student.briefing?.whyThisLesson}
            </div>
          </article>
        ))}
      </section>

      {/* SS3 School Pilot Benchmark Summary */}
      {pilot && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{pilot.studyTitle}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{pilot.cohortDescription}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{pilot.disclaimer}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">Day 1 first-attempt</span>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {pilot.metrics.firstAttemptAccuracyPct}%
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 p-4">
              <span className="text-xs text-emerald-800 dark:text-emerald-300">Day 5+ unseen same-skill</span>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-950 dark:text-emerald-100 tabular-nums">
                {pilot.metrics.delayedUnseenAccuracyPct}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">Median retention gain</span>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                +{pilot.metrics.medianGainPctPoints} pp
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">Repeat-error reduction</span>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                −{pilot.metrics.repeatErrorDropPct}%
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="pb-2.5 pr-4 font-semibold">Skill</th>
                  <th className="pb-2.5 pr-4 font-semibold">Day 1 First Attempt</th>
                  <th className="pb-2.5 pr-4 font-semibold">Day 5+ Unseen Twin</th>
                  <th className="pb-2.5 pr-4 font-semibold">Top Initial Error</th>
                  <th className="pb-2.5 font-semibold">Most Effective Help</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pilot.skillBreakdown.map((row: any) => (
                  <tr key={row.skill}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">{row.skill}</td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.day1FirstAttemptPct}%
                    </td>
                    <td className="py-3 pr-4 font-mono font-bold tabular-nums text-[#0B6E4F] dark:text-emerald-400">
                      {row.day5UnseenPct}%
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-400">{row.topInitialError}</td>
                    <td className="py-3 text-slate-700 dark:text-slate-300">{row.mostEffectiveHelp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
