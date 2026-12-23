import React, { useState } from 'react';
import { Check, ClipboardCopy, AlertTriangle, CheckCircle2, Sparkles, X } from 'lucide-react';
import type { StudySessionSummary } from '../engine/masterReview';

interface SessionSummaryModalProps {
  title: string;
  summary: StudySessionSummary;
  onClose: () => void;
  onContinueStudying?: () => void;
}

export const SessionSummaryModal: React.FC<SessionSummaryModalProps> = ({
  title,
  summary,
  onClose,
  onContinueStudying,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary.copyableProgressSummary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Study session summary"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
              End-of-Session Summary
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-950 dark:text-white">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session summary"
            className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 core counts + accuracy */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
              Correct
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-950 dark:text-emerald-200 tabular-nums">
              {summary.correct}
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-rose-800 dark:text-rose-300">
              Incorrect
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-rose-950 dark:text-rose-200 tabular-nums">
              {summary.incorrect}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Skipped
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {summary.skipped}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
              Unresolved
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-950 dark:text-amber-200 tabular-nums">
              {summary.unresolved}
            </p>
          </div>
        </div>

        {/* Scoring denominator explanation */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Scoring Denominator &amp; First-Attempt Integrity
            </span>
            <span className="font-mono text-sm font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
              {summary.correct} / {summary.scoredDenominator} ({summary.accuracyPercent}%)
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {summary.denominatorExplanation}
          </p>
        </div>

        {/* Recurring errors */}
        {summary.recurringErrors.length > 0 && (
          <div className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-800 dark:text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Recurring Error Patterns Detected
            </h3>
            <ul className="space-y-1.5">
              {summary.recurringErrors.map((err, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-rose-200/70 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
                >
                  <span>{err.label}</span>
                  <span className="font-mono font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                    {err.count}×
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Next 3 Revision Actions */}
        <div className="space-y-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0B6E4F] dark:text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            Your Next 3 Revision Actions
          </h3>
          <ol className="space-y-2">
            {summary.nextThreeActions.map((act, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 p-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-100 dark:bg-emerald-900/60 font-mono text-xs font-bold text-[#0B6E4F] dark:text-emerald-300">
                  {idx + 1}
                </span>
                <span>{act}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Copyable progress summary */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Saveable Progress Summary (paste into a future study chat or notes)
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied!
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  Copy summary
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
            {summary.copyableProgressSummary}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          {onContinueStudying && (
            <button
              type="button"
              onClick={onContinueStudying}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Keep studying
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-5 text-xs sm:text-sm font-semibold text-white hover:bg-[#09593F]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
