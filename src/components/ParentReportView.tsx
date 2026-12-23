import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Download,
  Flame,
  Moon,
  Printer,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { resolveApiUrl } from '../lib/api';
import { downloadPrintableSheet } from '../lib/printableExport';
import { useUiPreferences } from '../lib/uiPreferences';

interface ParentReportViewProps {
  token: string;
  onExitToHome: () => void;
}

interface ParentReportData {
  reportLabel: string;
  generatedAt: string;
  expiresAt: string;
  student: {
    firstName: string;
    exams: string[];
    subjects: string[];
    utmeTarget: number;
    dailyMinutesGoal: number;
  };
  summary: {
    firstAttemptAccuracyLabel: string;
    firstAttemptPct: number | null;
    activeDays14d: number;
    questionsLast7d: number;
    recalledLaterCount: number;
    completedMocksCount: number;
  };
  utmeEstimate: {
    label: string;
    hasEnoughEvidence: boolean;
    target: number;
    gapToTarget?: number;
    methodologyNote?: string;
  };
  last14DaysActivity: Array<{
    dateIso: string;
    dayShort: string;
    dateShort: string;
    attempts: number;
    correct: number;
    isToday: boolean;
  }>;
  subjectMasteryBars: Array<{
    subject: string;
    totalSkills: number;
    mastered: number;
    strong: number;
    developing: number;
    priority: number;
    stillToCheck: number;
  }>;
  topFocusAreas: Array<{
    label: string;
    count: number;
    subject: string;
    skillName: string;
  }>;
}

export const ParentReportView: React.FC<ParentReportViewProps> = ({ token, onExitToHome }) => {
  const { theme, toggleTheme } = useUiPreferences();
  const [data, setData] = useState<ParentReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(resolveApiUrl(`/api/public/parent-report/${encodeURIComponent(token)}`), {
      headers: { Accept: 'application/json' },
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body.error || 'Could not open this progress report link.');
        }
        if (active) setData(body);
      })
      .catch((err: any) => {
        if (active) setError(err?.message || 'This parent report link is invalid or expired.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-NG', { dateStyle: 'long' }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Clean 3-Zone Top Bar */}
      <header className="no-print border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onExitToHome}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B6E4F] text-sm font-bold text-white">
              S
            </span>
            <span className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
              SmartYou
            </span>
          </button>

          <span className="hidden sm:inline text-xs font-medium text-slate-500 dark:text-slate-400">
            Parent / Guardian Weekly Readiness Report
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {data && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    downloadPrintableSheet({
                      filename: `smartyou-parent-report-${data.student.firstName}`,
                      title: `${data.student.firstName}'s Weekly Readiness Report`,
                      subtitle: `${data.reportLabel} · Exams: ${data.student.exams.join(' & ')} · Target UTME: ${data.student.utmeTarget}/400`,
                      sections: [
                        {
                          heading: 'Weekly Study Summary',
                          body: `First-attempt accuracy: ${data.summary.firstAttemptAccuracyLabel}\nActive study days (14d): ${data.summary.activeDays14d}/14\nDaily goal: ${data.student.dailyMinutesGoal} mins/day`,
                        },
                        {
                          heading: 'Subjects Enrolled',
                          body: data.student.subjects.join(', '),
                        },
                        {
                          heading: 'Subject Mastery Breakdown',
                          body: data.subjectMasteryBars
                            .map((b) => {
                              const pct = b.totalSkills > 0 ? Math.round(((b.mastered + b.strong) / b.totalSkills) * 100) : 0;
                              return `${b.subject}: ${b.mastered} mastered, ${b.strong} strong, ${b.developing} developing (${pct}% ready of ${b.totalSkills} skills)`;
                            })
                            .join('\n'),
                          mono: true,
                        },
                        {
                          heading: 'Top Priority Focus Areas',
                          body:
                            data.topFocusAreas.length > 0
                              ? data.topFocusAreas
                                  .map((f) => `${f.subject} — ${f.skillName}: ${f.label} (${f.count}x)`)
                                  .join('\n')
                              : 'On track across all checked topics.',
                        },
                      ],
                    })
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-slate-300 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] whitespace-nowrap"
                >
                  <Printer className="h-4 w-4" />
                  Print / Save PDF
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
        {loading ? (
          <div className="space-y-4">
            <div className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
              ))}
            </div>
          </div>
        ) : error || !data ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
            <AlertTriangle className="mx-auto h-10 w-10 text-amber-600 dark:text-amber-400" />
            <h1 className="text-xl font-bold text-slate-950 dark:text-slate-50">
              Report Link Unavailable
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {error || 'This parent progress report link has expired or been revoked.'}
            </p>
            <button
              type="button"
              onClick={onExitToHome}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F]"
            >
              <ArrowLeft className="h-4 w-4" />
              Go to SmartYou
            </button>
          </div>
        ) : (
          <>
            {/* Report Header Card */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                    {data.reportLabel} · Updated {formatDate(data.generatedAt)}
                  </p>
                  <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                    {data.student.firstName}&apos;s Exam Readiness Summary
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    Preparing for <strong>{data.student.exams.join(' & ')}</strong> · UTME Target:{' '}
                    <strong className="font-mono tabular-nums">{data.student.utmeTarget}/400</strong> ·
                    Daily Goal: <strong className="font-mono tabular-nums">{data.student.dailyMinutesGoal} mins</strong>
                  </p>
                </div>
                <div className="text-left sm:text-right text-xs text-slate-500 dark:text-slate-400 space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-semibold text-[#0B6E4F] dark:text-emerald-400">
                    <ShieldCheck className="h-4 w-4" />
                    Read-only verified snapshot
                  </div>
                  <div>Valid until {formatDate(data.expiresAt)}</div>
                </div>
              </div>
              <p className="border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
                Registered subjects: {data.student.subjects.join(' · ')}
              </p>
            </section>

            {/* 4 Honest KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <span className="text-xs text-slate-500 dark:text-slate-400">First-attempt accuracy</span>
                <p className="mt-1.5 text-base font-bold text-slate-950 dark:text-white tabular-nums">
                  {data.summary.firstAttemptAccuracyLabel}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Excludes immediate retries after viewing solutions.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Study consistency (14 days)</span>
                <p className="mt-1.5 font-mono text-2xl font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                  {data.summary.activeDays14d}/14 days
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {data.summary.questionsLast7d} questions completed in the last 7 days.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <span className="text-xs text-slate-500 dark:text-slate-400">UTME readiness range</span>
                <p className="mt-1.5 font-mono text-lg font-bold text-slate-950 dark:text-white tabular-nums">
                  {data.utmeEstimate?.label || 'Awaiting 4-subject mock'}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {data.summary.completedMocksCount} full mock
                  {data.summary.completedMocksCount === 1 ? '' : 's'} submitted.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Skills retained across days</span>
                <p className="mt-1.5 font-mono text-2xl font-bold text-slate-950 dark:text-white tabular-nums">
                  {data.summary.recalledLaterCount}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Solved independently on separate days without hints.
                </p>
              </div>
            </div>

            {/* 14-Day Calendar + Subject Mastery Breakdown */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      14-Day Study Activity
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    Questions / day
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {data.last14DaysActivity.map((day) => {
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
                        title={`${day.dateShort}: ${count} question${count === 1 ? '' : 's'}`}
                        className={`flex flex-col items-center justify-center rounded-xl border py-2 px-1 text-center ${tileTone} ${
                          day.isToday ? 'ring-2 ring-slate-900/20 dark:ring-emerald-400/50' : ''
                        }`}
                      >
                        <span className="text-[10px] font-semibold uppercase">
                          {day.dayShort.slice(0, 2)}
                        </span>
                        <span className="mt-0.5 font-mono text-xs font-bold tabular-nums">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Subject Mastery Breakdown
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#0B6E4F]" /> Strong
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" /> Developing
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Needs focus
                    </span>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {data.subjectMasteryBars.map((row) => {
                    const total = Math.max(1, row.totalSkills || 1);
                    const strongCount = (row.mastered || 0) + (row.strong || 0);
                    const strongPct = Math.round((strongCount / total) * 100);
                    const devPct = Math.round(((row.developing || 0) / total) * 100);
                    const prioPct = Math.round(((row.priority || 0) / total) * 100);

                    return (
                      <div key={row.subject} className="space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {row.subject}
                          </span>
                          <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                            {strongCount} strong · {row.developing} developing · {row.priority} focus
                          </span>
                        </div>
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          {strongPct > 0 && (
                            <div
                              className="h-full bg-[#0B6E4F] dark:bg-emerald-500"
                              style={{ width: `${strongPct}%` }}
                            />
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
              </section>
            </div>

            {/* Focus Areas & How Parents Can Help */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Top Focus Areas &amp; How You Can Encourage {data.student.firstName} This Week
              </h2>

              {data.topFocusAreas.length === 0 ? (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/30 p-4 text-sm text-slate-700 dark:text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
                  <p>
                    No recurring error traps right now. Encouraging a steady{' '}
                    <strong>{data.student.dailyMinutesGoal}-minute</strong> daily practice session and
                    one timed CBT mock this weekend will keep momentum high.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Specific topics SmartYou is helping {data.student.firstName} strengthen:
                    </p>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 px-4">
                      {data.topFocusAreas.map((item, idx) => (
                        <div key={idx} className="flex items-start justify-between gap-3 py-3 text-xs">
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {item.label}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">
                              {item.subject} · {item.skillName}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                            {item.count}×
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      Practical ways to support at home
                    </p>
                    <ul className="list-disc pl-4 space-y-1.5">
                      <li>
                        Celebrate consistency first —{' '}
                        <strong>{data.summary.activeDays14d} active study days</strong> in the last two
                        weeks builds exam stamina far more reliably than last-minute cramming.
                      </li>
                      <li>
                        Ask {data.student.firstName} to explain one worked example from{' '}
                        <strong>{data.topFocusAreas[0].subject}</strong> in plain words after dinner.
                      </li>
                      <li>
                        Protect one quiet 30-minute block this weekend for a timed CBT mock exam.
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};
