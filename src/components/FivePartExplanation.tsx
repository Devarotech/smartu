import React, { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  BookmarkPlus,
  Brain,
  Check,
  CheckCircle2,
  Compass,
  Flag,
  Lightbulb,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import type { OptionExplanation, QuestionRecord } from '../engine/types';
import {
  buildAnalogyBoundaryNote,
  buildKeyTakeaway,
  buildMemoryTrick,
  buildWatchOutAction,
  extractConditionClues,
  formatCompletenessBadge,
  formatKeyAuthorityLabel,
  getSubjectVerificationNote,
} from '../engine/masterReview';
import { ConceptDiagram } from './ConceptDiagram';
import { MathFormulaText } from './MathFormulaText';

interface FivePartExplanationProps {
  question: QuestionRecord;
  selectedOption: string | null;
  writtenWork?: string | null;
  outcome: 'correct' | 'incorrect' | 'skipped';
  selectedExplanation: OptionExplanation | null;
  theoryReport?: {
    marksEarned: number;
    marksTotal: number;
    criterionBreakdown: Array<{
      code: string;
      description: string;
      marks: number;
      earned: number;
      matched: boolean;
    }>;
    missingSteps: string[];
    methodRecognized: string | null;
    uncertainMarking: boolean;
    feedbackSummary: string;
  } | null;
  preferredStyle?: string;
  prerequisiteSkill?: { id: string; name: string; subject: string } | null;
  onTryFreshQuestion: () => void;
  hasTwin: boolean;
  onJumpPrerequisite?: (skillId: string) => void;
  isRetry?: boolean;
  onRetrySameQuestion?: () => void;
  isSaved?: boolean;
  onToggleSaveQuestion?: () => void;
}

interface FollowUpExchange {
  question: string;
  reply: string;
  usedFallback?: boolean;
  fallbackNotice?: string | null;
}

export const FivePartExplanation: React.FC<FivePartExplanationProps> = ({
  question,
  selectedOption,
  writtenWork = null,
  outcome,
  selectedExplanation,
  theoryReport,
  preferredStyle,
  prerequisiteSkill,
  onTryFreshQuestion,
  hasTwin,
  onJumpPrerequisite,
  isRetry = false,
  onRetrySameQuestion,
  isSaved = false,
  onToggleSaveQuestion,
}) => {
  const { pushToast } = useUiPreferences();
  const isOnline = useOnlineStatus();
  const [savedCardMsg, setSavedCardMsg] = useState<string | null>(null);
  const [savingCard, setSavingCard] = useState(false);
  const [rephrasedText, setRephrasedText] = useState<string | null>(null);
  const [rephraseFallbackNotice, setRephraseFallbackNotice] = useState<string | null>(null);
  const [rephrasing, setRephrasing] = useState(false);
  const [rephraseError, setRephraseError] = useState<string | null>(null);
  const [lastRephraseStyle, setLastRephraseStyle] = useState<
    'simpler_steps' | 'fresh_nigerian_analogy' | 'visual_mental_model'
  >('simpler_steps');

  // Interactive follow-up Q&A grounded strictly in this verified explanation
  const [followUpInput, setFollowUpInput] = useState('');
  const [askingFollowUp, setAskingFollowUp] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);
  const [lastFollowUpQuestion, setLastFollowUpQuestion] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpExchange[]>([]);

  // Inline issue / conflicting-key report form
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportIssueType, setReportIssueType] = useState<
    'conflicting_key' | 'ambiguous_wording' | 'missing_diagram' | 'obsolete_convention' | 'other'
  >('conflicting_key');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  const handleSaveFlashcard = async () => {
    setSavingCard(true);
    setSavedCardMsg(null);
    try {
      const misconceptionId =
        selectedExplanation?.misconceptionId || `${question.skillId}_${question.id}_concept`;
      const front = selectedExplanation?.misconceptionLabel
        ? `How do you avoid this mistake: "${selectedExplanation.misconceptionLabel}"?`
        : `What is the key rule for: ${question.topic} (${question.subject})?`;
      const back = `${buildKeyTakeaway(question)} Memory trick: ${buildMemoryTrick(question)}`;
      const example = `${question.stem} → Correct answer: ${question.correctOption}${
        question.options?.[question.correctOption]
          ? ` (${question.options[question.correctOption]})`
          : ''
      }`;

      const res = await apiFetch('/api/flashcards', {
        method: 'POST',
        body: JSON.stringify({
          misconceptionId,
          subject: question.subject,
          skillId: question.skillId,
          front,
          back,
          example,
          source: 'mistake',
        }),
      });
      const msg = res.duplicatePrevented
        ? 'Already in your flashcard deck (duplicate prevented).'
        : 'Saved 1 flashcard for this concept (due in 1 day).';
      setSavedCardMsg(msg);
      pushToast(msg, 'success');
    } catch (err: any) {
      const msg = err.message || 'Could not save flashcard.';
      setSavedCardMsg(msg);
      pushToast(msg, 'error');
    } finally {
      setSavingCard(false);
    }
  };

  const handleRephrase = async (
    style: 'simpler_steps' | 'fresh_nigerian_analogy' | 'visual_mental_model'
  ) => {
    setLastRephraseStyle(style);
    if (!isOnline) {
      setRephraseError('Live AI rephrasing needs an internet connection. Saved 9-part notes remain available offline.');
      return;
    }
    setRephrasing(true);
    setRephraseError(null);
    setRephraseFallbackNotice(null);
    try {
      const res = await apiFetch<{
        rephrased: string;
        usedFallback?: boolean;
        fallbackNotice?: string;
      }>('/api/ai/rephrase', {
        method: 'POST',
        body: JSON.stringify({ questionId: question.id, style }),
      });
      setRephrasedText(res.rephrased);
      setRephraseFallbackNotice(res.usedFallback ? res.fallbackNotice || 'Showing pre-verified explanation while live AI recovers.' : null);
    } catch (err: any) {
      setRephraseError(err.message || 'Alternative wording is temporarily busy. Please tap Retry.');
    } finally {
      setRephrasing(false);
    }
  };

  const submitFollowUp = async (text: string) => {
    const clean = text.trim();
    if (clean.length < 3 || askingFollowUp) return;
    setLastFollowUpQuestion(clean);
    if (!isOnline) {
      setFollowUpError('You are offline. Saved explanations work offline; reconnect for live AI follow-up.');
      return;
    }
    setAskingFollowUp(true);
    setFollowUpError(null);
    try {
      const res = await apiFetch<{
        reply: string;
        usedFallback?: boolean;
        fallbackNotice?: string;
      }>('/api/ai/followup', {
        method: 'POST',
        body: JSON.stringify({
          questionId: question.id,
          selectedOption,
          studentQuestion: clean,
        }),
      });
      setFollowUps((prev) => [
        ...prev,
        {
          question: clean,
          reply: res.reply,
          usedFallback: Boolean(res.usedFallback),
          fallbackNotice: res.fallbackNotice || null,
        },
      ]);
      if (!res.usedFallback) {
        setFollowUpInput('');
        setLastFollowUpQuestion(null);
      }
    } catch (err: any) {
      setFollowUpError(err.message || 'Tutor follow-up is temporarily busy. Your question is preserved below — tap Retry.');
    } finally {
      setAskingFollowUp(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportDetails.trim().length < 6) return;
    setSubmittingReport(true);
    try {
      await apiFetch(`/api/questions/${encodeURIComponent(question.id)}/report`, {
        method: 'POST',
        body: JSON.stringify({
          issueType: reportIssueType,
          details: reportDetails.trim(),
        }),
      });
      setReportSent(true);
      setShowReportForm(false);
      setReportDetails('');
      pushToast('Report sent to Content Integrity review queue. Thank you!', 'success');
    } catch (err: any) {
      pushToast(err?.message || 'Could not submit issue report.', 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  const correctLabel =
    question.options && question.options[question.correctOption]
      ? `${question.correctOption}. ${question.options[question.correctOption]}`
      : question.correctOption;

  const chosenLabel =
    selectedOption && question.options?.[selectedOption]
      ? `${selectedOption}. ${question.options[selectedOption]}`
      : selectedOption || null;

  const conditionClues = extractConditionClues(question.stem);
  const subjectCheckNote = getSubjectVerificationNote(question.subject, question.format);
  const watchOutAction = buildWatchOutAction(question, selectedExplanation);
  const memoryTrick = buildMemoryTrick(question);
  const keyTakeaway = buildKeyTakeaway(question);
  const analogyBoundary = buildAnalogyBoundaryNote(question.subject);
  const completenessBadge = formatCompletenessBadge(question.completenessStatus);
  const keyAuthorityLabel = formatKeyAuthorityLabel(question.keyAuthority);

  // Build stable-ID-bound per-option explanations for EVERY alternative option (Section 5.4)
  const optionEntries = question.options
    ? Object.entries(question.options).filter(([, val]) => Boolean(val))
    : [];
  const otherOptions = optionEntries.filter(([optId]) => optId !== question.correctOption);

  const quickFollowUpButtons: Array<{
    label: string;
    action: () => void;
  }> = [
    ...(outcome === 'incorrect' && selectedOption
      ? [
          {
            label: `Why was option ${selectedOption} tempting?`,
            action: () =>
              submitFollowUp(
                `Why is option ${selectedOption} so tempting here, and when would that kind of thinking actually be right?`
              ),
          },
        ]
      : [
          {
            label: 'Why are the distractors tempting?',
            action: () =>
              submitFollowUp('Which distractor traps most WAEC/JAMB students on this question and why?'),
          },
        ]),
    {
      label: 'Explain more simply',
      action: () => handleRephrase('simpler_steps'),
    },
    {
      label: 'Show another method',
      action: () =>
        submitFollowUp('Show me an alternative or faster exam-hall method to solve this question.'),
    },
    {
      label: 'Give another analogy',
      action: () => handleRephrase('fresh_nigerian_analogy'),
    },
  ];

  return (
    <section
      aria-label="Complete 9-part answer review"
      className="sy-enter mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5 shadow-xs"
    >
      {/* Conflict / Unresolved Honesty Warning if applicable */}
      {(question.conflictStatus === 'unresolved' || question.conflictStatus === 'disputed') && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 p-3.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
          <div className="space-y-0.5">
            <p className="font-bold">
              {question.conflictStatus === 'unresolved'
                ? 'Unresolved / Conflicting Key — Excluded from your score'
                : 'Disputed Item — Under Content Integrity Review'}
            </p>
            <p className="leading-relaxed">
              {question.conflictNote ||
                'A reviewer or student flagged a potential conflict or missing detail on this item. Its worked derivation is shown transparently below.'}
            </p>
          </div>
        </div>
      )}

      {/* 1. My answer and verdict + Provenance strip */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {outcome === 'correct' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              ) : outcome === 'skipped' && !theoryReport ? (
                <Compass className="h-5 w-5 text-slate-500 dark:text-slate-400" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
              )}
              <span
                className={`text-base font-bold ${
                  outcome === 'correct'
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : outcome === 'skipped' && !theoryReport
                      ? 'text-slate-700 dark:text-slate-300'
                      : 'text-rose-800 dark:text-rose-300'
                }`}
              >
                1. Verdict —{' '}
                {theoryReport
                  ? theoryReport.marksEarned >= theoryReport.marksTotal
                    ? `Full credit (${theoryReport.marksEarned}/${theoryReport.marksTotal} marks)!`
                    : theoryReport.marksEarned > 0
                      ? `Partial credit (${theoryReport.marksEarned}/${theoryReport.marksTotal} marks) — recover the missing steps`
                      : `0/${theoryReport.marksTotal} marks — let’s rebuild the working step by step`
                  : outcome === 'correct'
                    ? 'Correct!'
                    : outcome === 'skipped'
                      ? 'Skipped for guided review'
                      : 'Not quite — let’s fix the exact step'}
              </span>
              {isRetry && (
                <span className="rounded-md bg-sky-100 dark:bg-sky-900/50 px-2 py-0.5 text-[11px] font-bold text-sky-800 dark:text-sky-300">
                  Retry (first-attempt score unchanged)
                </span>
              )}
            </div>

            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {theoryReport ? (
                <>
                  You submitted written WASSCE working and earned{' '}
                  <strong className="font-mono">
                    {theoryReport.marksEarned}/{theoryReport.marksTotal} marks
                  </strong>
                  . {theoryReport.feedbackSummary}{' '}
                </>
              ) : chosenLabel ? (
                <>
                  You chose <strong className="font-mono"><MathFormulaText text={chosenLabel} /></strong>.{' '}
                </>
              ) : writtenWork && writtenWork.trim().length > 0 ? (
                <>You submitted written working for this question. </>
              ) : (
                'You skipped selecting an option to inspect the full lesson. '
              )}
              The verified answer is{' '}
              <strong className="font-mono text-[#0B6E4F] dark:text-emerald-400">
                <MathFormulaText text={correctLabel} />
              </strong>
              .
            </p>

            {theoryReport && writtenWork && writtenWork.trim().length > 0 && (
              <div className="mt-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs">
                <p className="font-semibold text-slate-600 dark:text-slate-400">Your recorded written working:</p>
                <p className="mt-0.5 font-mono text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                  {writtenWork}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {theoryReport && (
              <div className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {theoryReport.marksEarned} / {theoryReport.marksTotal} marks
              </div>
            )}
            {onToggleSaveQuestion && (
              <button
                type="button"
                onClick={onToggleSaveQuestion}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  isSaved
                    ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                }`}
              >
                {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                {isSaved ? 'Saved' : 'Save'}
              </button>
            )}
          </div>
        </div>

        {/* Source & Offline/Live AI transparency strip */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span
            className={`font-semibold ${
              completenessBadge.tone === 'emerald'
                ? 'text-emerald-700 dark:text-emerald-400'
                : completenessBadge.tone === 'amber'
                  ? 'text-amber-700 dark:text-amber-400'
                  : completenessBadge.tone === 'sky'
                    ? 'text-sky-700 dark:text-sky-400'
                    : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {completenessBadge.label}
          </span>
          <span aria-hidden="true">·</span>
          <span>{keyAuthorityLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{question.syllabusRef}</span>
          {question.verifiedBy && (
            <>
              <span aria-hidden="true">·</span>
              <span>Checked by {question.verifiedBy}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 font-medium">
            {isOnline ? (
              <>
                <Wifi className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                Saved offline + Live AI ready
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3 text-amber-600" />
                Offline mode (saved notes active; live AI paused)
              </>
            )}
          </span>
        </div>
      </div>

      {/* WASSCE Theory marking criteria breakdown if applicable */}
      {theoryReport && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              WASSCE Marking Breakdown ({question.keyAuthority === 'official_marking_scheme' ? 'Official Scheme' : 'Estimated Rubric'})
            </h3>
            {theoryReport.methodRecognized && (
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                {theoryReport.methodRecognized}
              </span>
            )}
          </div>
          <ul className="space-y-1.5 text-sm">
            {theoryReport.criterionBreakdown.map((c, idx) => (
              <li key={idx} className="flex items-start justify-between gap-3">
                <span
                  className={
                    c.matched
                      ? 'text-slate-800 dark:text-slate-200'
                      : 'text-rose-800 dark:text-rose-400 font-medium'
                  }
                >
                  <strong className="font-mono">{c.code}</strong>:{' '}
                  <MathFormulaText text={c.description} />
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums shrink-0 text-slate-800 dark:text-slate-200">
                  {c.earned}/{c.marks}
                </span>
              </li>
            ))}
          </ul>
          {theoryReport.uncertainMarking && (
            <p className="flex items-center gap-2 pt-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Flag className="h-3.5 w-3.5 shrink-0" />
              Flagged for teacher review so valid alternative working is never penalised.
            </p>
          )}
        </div>
      )}

      {/* 2. What the examiner is testing */}
      <div className="space-y-1.5">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <Target className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
          2. What the examiner is testing
        </h3>
        <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
          <strong>{question.topic}</strong> ({question.subject}) —{' '}
          <MathFormulaText text={question.cue} />
        </p>
        {conditionClues.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
            <span className="font-semibold text-amber-800 dark:text-amber-300">
              Watch wording clues:
            </span>
            {conditionClues.map((clue) => (
              <span
                key={clue}
                className="rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900 dark:text-amber-200"
              >
                “{clue}”
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 3. Why the correct answer works */}
      <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          3. Why the correct answer works
        </h3>
        <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
          <MathFormulaText text={question.plainEnglish} />
        </p>
        <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3.5 border border-slate-200 dark:border-slate-700">
          <MathFormulaText text={question.workedSolution} />
        </div>
        {question.alternativeMethods && question.alternativeMethods.length > 0 && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            <strong>Accepted alternative methods:</strong>{' '}
            <MathFormulaText text={question.alternativeMethods.join(' · ')} />
          </p>
        )}
        <p className="text-xs text-slate-600 dark:text-slate-400 italic">{subjectCheckNote}</p>
      </div>

      {/* 4. Why EVERY other option fails (bound to stable option IDs!) */}
      {otherOptions.length > 0 && (
        <div className="space-y-2.5 border-t border-slate-100 dark:border-slate-800 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            4. Why every other option fails
          </h3>
          <div className="space-y-2">
            {otherOptions.map(([optId, optText]) => {
              const exp = question.optionExplanations?.[optId];
              const wasStudentChoice = selectedOption === optId;
              return (
                <div
                  key={optId}
                  className={`rounded-xl border p-3.5 text-sm leading-relaxed ${
                    wasStudentChoice
                      ? 'border-rose-300 dark:border-rose-700/80 bg-rose-50/70 dark:bg-rose-950/35'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      <span className="font-mono font-bold mr-1.5">{optId}.</span>
                      <MathFormulaText text={optText} />
                    </p>
                    {wasStudentChoice && (
                      <span className="rounded-md bg-rose-100 dark:bg-rose-900/70 px-2 py-0.5 text-[11px] font-bold text-rose-800 dark:text-rose-200">
                        Your choice
                      </span>
                    )}
                  </div>
                  {exp ? (
                    <div className="mt-1.5 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      <p>
                        <strong className="text-slate-900 dark:text-slate-100">Why it fails:</strong>{' '}
                        <MathFormulaText text={exp.whereBroke || exp.represents} />
                      </p>
                      {wasStudentChoice && exp.whatRight && (
                        <p className="text-emerald-800 dark:text-emerald-300">
                          <strong>What you handled well:</strong>{' '}
                          <MathFormulaText text={exp.whatRight} />
                        </p>
                      )}
                      {exp.misconceptionLabel && (
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Common trap: {exp.misconceptionLabel}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      This distractor does not satisfy all conditions in the verified worked solution above.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. What to watch out for next time */}
      <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/25 p-4 space-y-1">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          5. What to watch out for next time
        </h3>
        <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
          <MathFormulaText text={watchOutAction} />
        </p>
      </div>

      {/* 6. Real-life analogy + Zoomable diagram */}
      <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          6. Real-life Nigerian analogy
        </h3>
        <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
          <MathFormulaText text={question.analogy} />
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{analogyBoundary}</p>
        <ConceptDiagram skillId={question.skillId} diagramNote={question.diagramNote} />
      </div>

      {/* 7. Mnemonic or memory trick & 8. Key takeaway */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-slate-100 dark:border-slate-800 pt-4">
        <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/25 p-4 space-y-1">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0B6E4F] dark:text-emerald-400">
            <Brain className="h-3.5 w-3.5" />
            7. Mnemonic / memory trick
          </h3>
          <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
            <MathFormulaText text={memoryTrick} />
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-1">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
            <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            8. Key takeaway
          </h3>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
            <MathFormulaText text={keyTakeaway} />
          </p>
        </div>
      </div>

      {/* 9. Check my understanding (Original practice) */}
      <div className="rounded-xl border border-[#0B6E4F]/30 dark:border-emerald-700/60 bg-emerald-50/35 dark:bg-emerald-950/20 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#0B6E4F] dark:text-emerald-400">
              9. Check my understanding
            </h3>
            <span className="rounded-md bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300">
              Original practice
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {hasTwin
              ? 'Ready to prove you own this rule? Test yourself on a fresh Original Practice question with changed numbers or context.'
              : 'Move to a fresh syllabus question testing this concept independently without losing your place.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTryFreshQuestion}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#09593F]"
          >
            <RefreshCw className="h-4 w-4" />
            Test me again
          </button>
          {onRetrySameQuestion && outcome !== 'correct' && (
            <button
              type="button"
              onClick={onRetrySameQuestion}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry (keep 1st score)
            </button>
          )}
        </div>
      </div>

      {/* Interactive Grounded Follow-Up Tutor Q&A (Section 8) */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Follow-up tutor help (grounded in verified answer key)
            </h3>
          </div>
          {preferredStyle && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Style focus: {preferredStyle.replace(/_/g, ' ')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {quickFollowUpButtons.map((btn) => (
            <button
              key={btn.label}
              type="button"
              disabled={askingFollowUp || rephrasing}
              onClick={btn.action}
              className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#0B6E4F] hover:text-[#0B6E4F] dark:hover:border-emerald-500 dark:hover:text-emerald-300 transition-colors disabled:opacity-50"
            >
              {btn.label}
            </button>
          ))}
        </div>

        {rephrasedText && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/35 p-4 text-sm text-slate-800 dark:text-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                {rephraseFallbackNotice
                  ? 'Pre-verified explanation (live AI busy — answer key locked)'
                  : 'Alternative explanation (verified answer key unchanged)'}
              </p>
              {rephraseFallbackNotice && (
                <button
                  type="button"
                  disabled={rephrasing || !isOnline}
                  onClick={() => handleRephrase(lastRephraseStyle)}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-[#0B6E4F] dark:text-emerald-300"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry live AI
                </button>
              )}
            </div>
            <p className="whitespace-pre-line leading-relaxed">
              <MathFormulaText text={rephrasedText} />
            </p>
          </div>
        )}
        {rephrasing && (
          <p className="text-xs font-medium text-[#0B6E4F] dark:text-emerald-400">
            Rewriting verified steps in simpler wording…
          </p>
        )}
        {rephraseError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            <span>{rephraseError}</span>
            <button
              type="button"
              disabled={rephrasing || !isOnline}
              onClick={() => handleRephrase(lastRephraseStyle)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {followUps.length > 0 && (
          <div className="space-y-2.5">
            {followUps.map((item, idx) => (
              <div
                key={idx}
                className="sy-enter rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-3.5 space-y-1.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    You asked: “{item.question}”
                  </p>
                  {item.usedFallback && (
                    <button
                      type="button"
                      disabled={askingFollowUp || !isOnline}
                      onClick={() => submitFollowUp(item.question)}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry live AI
                    </button>
                  )}
                </div>
                {item.fallbackNotice && (
                  <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                    {item.fallbackNotice}
                  </p>
                )}
                <p className="text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                  <MathFormulaText text={item.reply} />
                </p>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitFollowUp(followUpInput);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={followUpInput}
            onChange={(e) => setFollowUpInput(e.target.value)}
            maxLength={400}
            placeholder={
              isOnline
                ? 'Ask about any step, e.g. Why did we subtract initial velocity first?'
                : 'Reconnect to ask live follow-up questions...'
            }
            className="min-h-[42px] flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-[#0B6E4F] focus:outline-none"
          />
          <button
            type="submit"
            disabled={askingFollowUp || followUpInput.trim().length < 3 || !isOnline}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {askingFollowUp ? 'Thinking…' : 'Ask'}
          </button>
        </form>

        {followUpError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            <span>{followUpError}</span>
            {lastFollowUpQuestion && (
              <button
                type="button"
                disabled={askingFollowUp || !isOnline}
                onClick={() => submitFollowUp(lastFollowUpQuestion)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            )}
          </div>
        )}
      </div>

      {/* Prerequisite prompt when adaptive engine detects continued difficulty */}
      {prerequisiteSkill && onJumpPrerequisite && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-amber-950 dark:text-amber-200">
            <strong>Prerequisite step recommended:</strong> Let’s shore up{' '}
            <span className="font-semibold">{prerequisiteSkill.name}</span> before returning here.
          </div>
          <button
            type="button"
            onClick={() => onJumpPrerequisite(prerequisiteSkill.id)}
            className="min-h-[40px] rounded-lg bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap"
          >
            Check prerequisite
          </button>
        </div>
      )}

      {/* Footer actions: Flashcard + Report Error / Conflicting Key */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={savingCard}
            onClick={handleSaveFlashcard}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60"
          >
            <BookmarkPlus className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
            {savingCard ? 'Saving...' : 'Save flashcard'}
          </button>

          <button
            type="button"
            disabled={rephrasing || !isOnline}
            onClick={() => handleRephrase('visual_mental_model')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
            {rephrasing ? 'Working...' : 'Mental picture'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowReportForm((v) => !v)}
          className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400"
        >
          <Flag className="h-3.5 w-3.5" />
          {reportSent ? 'Issue reported' : 'Report error / conflicting key'}
        </button>
      </div>

      {showReportForm && (
        <form
          onSubmit={handleSubmitReport}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 space-y-3"
        >
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
            Report an error, missing diagram, or conflicting answer key
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <select
              value={reportIssueType}
              onChange={(e) => setReportIssueType(e.target.value as any)}
              className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
            >
              <option value="conflicting_key">Conflicting answer key</option>
              <option value="missing_diagram">Missing diagram / figure</option>
              <option value="ambiguous_wording">Ambiguous wording</option>
              <option value="obsolete_convention">Obsolete convention / unit</option>
              <option value="other">Other issue</option>
            </select>
            <input
              type="text"
              required
              minLength={6}
              maxLength={400}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Explain what looks wrong or what reference conflicts..."
              className="sm:col-span-2 min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReportForm(false)}
              className="min-h-[34px] rounded-lg px-3 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReport || reportDetails.trim().length < 6}
              className="min-h-[34px] rounded-lg bg-rose-700 px-3.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            >
              {submittingReport ? 'Sending...' : 'Submit report'}
            </button>
          </div>
        </form>
      )}

      {savedCardMsg && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
          <Check className="h-4 w-4" />
          {savedCardMsg}
        </p>
      )}
    </section>
  );
};
