import React, { useState } from 'react';
import { BookmarkPlus, Check, Flag, MessageSquare, RefreshCw, Send, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import type { OptionExplanation, QuestionRecord } from '../engine/types';
import { ConceptDiagram } from './ConceptDiagram';
import { MathFormulaText } from './MathFormulaText';

interface FivePartExplanationProps {
  question: QuestionRecord;
  selectedOption: string | null;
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
}

interface FollowUpExchange {
  question: string;
  reply: string;
}

export const FivePartExplanation: React.FC<FivePartExplanationProps> = ({
  question,
  selectedOption,
  outcome,
  selectedExplanation,
  theoryReport,
  preferredStyle,
  prerequisiteSkill,
  onTryFreshQuestion,
  hasTwin,
  onJumpPrerequisite,
}) => {
  const { pushToast } = useUiPreferences();
  const [savedCardMsg, setSavedCardMsg] = useState<string | null>(null);
  const [savingCard, setSavingCard] = useState(false);
  const [rephrasedText, setRephrasedText] = useState<string | null>(null);
  const [rephrasing, setRephrasing] = useState(false);
  const [rephraseError, setRephraseError] = useState<string | null>(null);

  // Interactive follow-up Q&A grounded strictly in this verified explanation
  const [followUpInput, setFollowUpInput] = useState('');
  const [askingFollowUp, setAskingFollowUp] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpExchange[]>([]);

  const handleSaveFlashcard = async () => {
    setSavingCard(true);
    setSavedCardMsg(null);
    try {
      const misconceptionId =
        selectedExplanation?.misconceptionId ||
        `${question.skillId}_${question.id}_concept`;
      const front = selectedExplanation?.misconceptionLabel
        ? `How do you avoid this mistake: "${selectedExplanation.misconceptionLabel}"?`
        : `What is the key rule for: ${question.topic} (${question.subject})?`;
      const back = `${question.plainEnglish} Cue: ${question.cue}`;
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
        : 'Saved 1 flashcard for this misconception (due in 1 day).';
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

  const handleRephrase = async (style: 'simpler_steps' | 'fresh_nigerian_analogy') => {
    setRephrasing(true);
    setRephraseError(null);
    try {
      const res = await apiFetch('/api/ai/rephrase', {
        method: 'POST',
        body: JSON.stringify({ questionId: question.id, style }),
      });
      setRephrasedText(res.rephrased);
    } catch (err: any) {
      setRephraseError(err.message || 'Alternative wording is currently unavailable.');
    } finally {
      setRephrasing(false);
    }
  };

  const submitFollowUp = async (text: string) => {
    const clean = text.trim();
    if (clean.length < 3 || askingFollowUp) return;
    setAskingFollowUp(true);
    setFollowUpError(null);
    try {
      const res = await apiFetch<{ reply: string }>('/api/ai/followup', {
        method: 'POST',
        body: JSON.stringify({
          questionId: question.id,
          selectedOption,
          studentQuestion: clean,
        }),
      });
      setFollowUps((prev) => [...prev, { question: clean, reply: res.reply }]);
      setFollowUpInput('');
    } catch (err: any) {
      setFollowUpError(err.message || 'Tutor follow-up is temporarily unavailable.');
    } finally {
      setAskingFollowUp(false);
    }
  };

  const correctLabel =
    question.options && question.options[question.correctOption]
      ? `${question.correctOption}. ${question.options[question.correctOption]}`
      : question.correctOption;

  const starterPrompts =
    outcome === 'incorrect' && selectedOption
      ? [
          `Why is option ${selectedOption} wrong here?`,
          'Break down the worked steps more simply',
          'How do I spot this fast in JAMB?',
        ]
      : [
          'Break down the worked steps more simply',
          'What common trap should I watch for?',
          'How do I spot this fast in JAMB?',
        ];

  return (
    <section
      aria-label="Five-part explanation card"
      className="sy-enter mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
    >
      {/* Result header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <span
            className={`text-sm font-bold ${
              outcome === 'correct'
                ? 'text-emerald-800 dark:text-emerald-400'
                : outcome === 'skipped'
                  ? 'text-slate-700 dark:text-slate-300'
                  : 'text-red-800 dark:text-red-400'
            }`}
          >
            {outcome === 'correct'
              ? 'Correct answer'
              : outcome === 'skipped'
                ? 'Marked “not sure yet”'
                : 'Not quite — let’s fix the exact step'}
          </span>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Verified by {question.verifiedBy} · {question.syllabusRef}
            {preferredStyle ? ` · Style focus: ${preferredStyle.replace(/_/g, ' ')}` : ''}
          </p>
        </div>
        {theoryReport && (
          <div className="text-right font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {theoryReport.marksEarned} / {theoryReport.marksTotal} marks
          </div>
        )}
      </div>

      {/* WASSCE Theory marking criteria breakdown if applicable */}
      {theoryReport && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              WASSCE Marking Breakdown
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
                <span className={c.matched ? 'text-slate-800 dark:text-slate-200' : 'text-red-800 dark:text-red-400 font-medium'}>
                  <strong className="font-mono">{c.code}</strong>: <MathFormulaText text={c.description} />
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

      {/* 1. Your answer */}
      <div className="space-y-1">
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">1. Your answer</h3>
        <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
          {selectedOption && selectedExplanation ? (
            <>
              <strong className="font-mono">
                Option {selectedOption} ({selectedExplanation.label}):
              </strong>{' '}
              <MathFormulaText text={selectedExplanation.represents} />
            </>
          ) : selectedExplanation ? (
            <MathFormulaText text={selectedExplanation.represents} />
          ) : (
            'You skipped this item to inspect the worked method first.'
          )}
        </p>
      </div>

      {/* 2. What you got right and where it broke */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 dark:border-slate-800 pt-4">
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-emerald-800 dark:text-emerald-400">2a. What you got right</h3>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            <MathFormulaText text={selectedExplanation?.whatRight || 'You paused instead of blindly guessing.'} />
          </p>
        </div>
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-red-800 dark:text-red-400">2b. Where it broke</h3>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            <MathFormulaText
              text={
                selectedExplanation?.whereBroke ||
                'Follow the step-by-step worked route below to lock in the method.'
              }
            />
          </p>
        </div>
      </div>

      {/* 3. The correct answer with worked route */}
      <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">3. The correct answer &amp; worked route</h3>
        <p className="text-sm font-bold text-[#0B6E4F] dark:text-emerald-400">
          Correct answer: <MathFormulaText text={correctLabel} />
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
      </div>

      {/* 4. Idea in plain English + Cue */}
      <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">4. The idea in plain English &amp; exam cue</h3>
        <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
          <MathFormulaText text={question.plainEnglish} />
        </p>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          <strong className="text-slate-900 dark:text-slate-100">Spotting cue:</strong>{' '}
          <MathFormulaText text={question.cue} />
        </p>
      </div>

      {/* 5. Nigerian everyday analogy (+ inline SVG diagram / visual cue) */}
      <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">5. Everyday Nigerian analogy</h3>
        <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
          <MathFormulaText text={question.analogy} />
        </p>
        <ConceptDiagram skillId={question.skillId} diagramNote={question.diagramNote} />
      </div>

      {/* Interactive Grounded Follow-Up Tutor Q&A */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Still unsure about a step? Ask a quick follow-up
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {starterPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={askingFollowUp}
              onClick={() => submitFollowUp(prompt)}
              className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#0B6E4F] hover:text-[#0B6E4F] dark:hover:border-emerald-500 dark:hover:text-emerald-300 transition-colors disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {followUps.length > 0 && (
          <div className="space-y-2.5">
            {followUps.map((item, idx) => (
              <div
                key={idx}
                className="sy-enter rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-3.5 space-y-1.5 text-sm"
              >
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  You asked: “{item.question}”
                </p>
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
            placeholder="e.g. Why did we divide by 2 here instead of multiplying?"
            className="min-h-[42px] flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-[#0B6E4F] focus:outline-none"
          />
          <button
            type="submit"
            disabled={askingFollowUp || followUpInput.trim().length < 3}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {askingFollowUp ? 'Thinking…' : 'Ask'}
          </button>
        </form>

        {followUpError && (
          <p className="text-xs text-amber-800 dark:text-amber-300">{followUpError}</p>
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

      {/* Optional AI rephraser output */}
      {rephrasedText && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/35 p-4 text-sm text-slate-800 dark:text-slate-200">
          <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
            Alternative wording (verified answer key unchanged)
          </p>
          <p className="mt-1 whitespace-pre-line leading-relaxed">
            <MathFormulaText text={rephrasedText} />
          </p>
        </div>
      )}
      {rephraseError && (
        <p className="text-xs text-amber-800 dark:text-amber-300">{rephraseError}</p>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
        <button
          type="button"
          onClick={onTryFreshQuestion}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F]"
        >
          <RefreshCw className="h-4 w-4" />
          {hasTwin ? 'Try a fresh question' : 'Next question'}
        </button>

        <button
          type="button"
          disabled={savingCard}
          onClick={handleSaveFlashcard}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60"
        >
          <BookmarkPlus className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
          {savingCard ? 'Saving...' : 'Save a flashcard'}
        </button>

        <button
          type="button"
          disabled={rephrasing}
          onClick={() => handleRephrase('fresh_nigerian_analogy')}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
          {rephrasing ? 'Rephrasing...' : 'Explain another way'}
        </button>
      </div>

      {savedCardMsg && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
          <Check className="h-4 w-4" />
          {savedCardMsg}
        </p>
      )}
    </section>
  );
};
