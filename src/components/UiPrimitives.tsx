import React from 'react';
import { CheckCircle2, Info, Maximize2, Minimize2, AlertTriangle, X } from 'lucide-react';
import { useUiPreferences, type ReadingScale } from '../lib/uiPreferences';

export const ReadingAndFocusToolbar: React.FC<{
  showFocusToggle?: boolean;
  label?: string;
}> = ({ showFocusToggle = true, label }) => {
  const { readingScale, setReadingScale, focusMode, toggleFocusMode } = useUiPreferences();

  const scales: Array<{ id: ReadingScale; text: string; aria: string }> = [
    { id: 'sm', text: 'A−', aria: 'Compact reading size' },
    { id: 'md', text: 'A', aria: 'Standard reading size' },
    { id: 'lg', text: 'A+', aria: 'Large reading size' },
  ];

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2">
      {label ? (
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-2">
        <div
          role="group"
          aria-label="Question reading size"
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80"
        >
          {scales.map((s) => {
            const active = readingScale === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-label={s.aria}
                aria-pressed={active}
                onClick={() => setReadingScale(s.id)}
                className={`min-h-[32px] min-w-[34px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {s.text}
              </button>
            );
          })}
        </div>

        {showFocusToggle && (
          <button
            type="button"
            onClick={toggleFocusMode}
            aria-pressed={focusMode}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              focusMode
                ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white hover:bg-[#09593F]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600'
            }`}
          >
            {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {focusMode ? 'Exit focus' : 'Focus mode'}
          </button>
        )}
      </div>
    </div>
  );
};

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useUiPreferences();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:items-end"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'error'
            ? 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-700 dark:bg-rose-950/95 dark:text-rose-100'
            : toast.tone === 'warning'
              ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/95 dark:text-amber-100'
              : toast.tone === 'info'
                ? 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                : 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/95 dark:text-emerald-100';

        const Icon =
          toast.tone === 'error' || toast.tone === 'warning'
            ? AlertTriangle
            : toast.tone === 'info'
              ? Info
              : CheckCircle2;

        return (
          <div
            key={toast.id}
            role="status"
            className={`sy-enter pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${toneClasses}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="leading-snug">{toast.message}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const HomeDashboardSkeleton: React.FC = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading your study dashboard">
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
      <div className="mt-3 h-8 w-72 max-w-full rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      <div className="mt-4 space-y-2">
        <div className="h-4 w-full max-w-xl rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse" />
        <div className="h-4 w-4/5 max-w-lg rounded bg-slate-100 dark:bg-slate-800/80 animate-pulse" />
      </div>
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-20 rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50 animate-pulse"
          />
        ))}
      </div>
      <div className="mt-6 flex gap-3">
        <div className="h-12 w-48 rounded-xl bg-emerald-200/70 dark:bg-emerald-900/40 animate-pulse" />
        <div className="h-12 w-36 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    </div>

    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <div className="h-5 w-52 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-5 w-28 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
      </div>
      <div className="mt-4 grid grid-cols-7 gap-2">
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div
            key={i}
            className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
          />
        ))}
      </div>
      <div className="mt-4 h-20 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
    </div>
  </div>
);

export const CardListSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading content">
    <div className="h-10 w-64 max-w-full rounded-xl bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-5 w-3/4 rounded bg-slate-200/90 dark:bg-slate-800 animate-pulse" />
        <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
      </div>
    ))}
  </div>
);
