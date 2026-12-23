import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Headphones,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { MathFormulaText } from './MathFormulaText';
import type { QuestionRecord } from '../engine/types';

export const CommuteAudioDrill: React.FC = () => {
  const [subject, setSubject] = useState<string>('all');
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const supportsSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopSpeech = useCallback(() => {
    if (!supportsSpeech) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    setIsSpeaking(false);
  }, [supportsSpeech]);

  const speakText = useCallback(
    (text: string) => {
      if (!supportsSpeech) return;
      stopSpeech();
      try {
        const clean = text.replace(/[$\\{}^_]/g, ' ').replace(/\s+/g, ' ').trim();
        const utter = new SpeechSynthesisUtterance(clean);
        utter.rate = speechRate;
        utter.lang = 'en-NG';
        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [supportsSpeech, speechRate, stopSpeech]
  );

  const loadDrill = useCallback(async (subj: string) => {
    setLoading(true);
    stopSpeech();
    try {
      const qs = new URLSearchParams({ limit: '10', format: 'utme_objective' });
      if (subj !== 'all') qs.set('subject', subj);
      const res = await apiFetch<{ questions: QuestionRecord[] }>(`/api/questions?${qs.toString()}`);
      const list = (res.questions || []).filter((q) => q.options && Object.keys(q.options).length >= 4);
      setQuestions(list);
      setIdx(0);
      setPicked(null);
      setScore(0);
      setAnsweredCount(0);
    } catch {
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }, [stopSpeech]);

  useEffect(() => {
    loadDrill(subject);
    return () => stopSpeech();
  }, [subject, loadDrill, stopSpeech]);

  const currentQ = questions[idx] || null;

  const readQuestionAloud = useCallback(
    (q: QuestionRecord) => {
      const opts = q.options
        ? Object.entries(q.options)
            .map(([k, v]) => `Option ${k}: ${v}.`)
            .join(' ')
        : '';
      speakText(`Question ${idx + 1}. ${q.subject}. ${q.stem}. ${opts}`);
    },
    [idx, speakText]
  );

  useEffect(() => {
    if (autoSpeak && currentQ && !picked && !loading) {
      readQuestionAloud(currentQ);
    }
  }, [autoSpeak, currentQ, picked, loading, readQuestionAloud]);

  const handleChoose = (letter: string) => {
    if (!currentQ || picked) return;
    setPicked(letter);
    setAnsweredCount((c) => c + 1);
    const isCorrect = letter === currentQ.correctOption;
    if (isCorrect) setScore((s) => s + 1);

    const takeaway = currentQ.plainEnglish || currentQ.workedSolution || currentQ.cue;
    const verdict = isCorrect
      ? `Correct! Option ${currentQ.correctOption} is right. ${takeaway}`
      : `Not quite. The correct answer is Option ${currentQ.correctOption}. ${takeaway}`;
    if (autoSpeak) {
      speakText(verdict);
    }
  };

  const handleNext = () => {
    stopSpeech();
    setPicked(null);
    if (idx < questions.length - 1) {
      setIdx((i) => i + 1);
    } else {
      loadDrill(subject);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              5-Minute Hands-Free Commute Revision · Voice Read-Aloud
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Headphones className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Commute Audio Drill
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Plug in your earphones on the bus or walk home. Questions and options are read aloud automatically, with oversized thumb buttons for quick 1-tap practice.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter audio drill subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold text-slate-900 dark:text-white"
            >
              <option value="all">Mixed Subjects (10 Qs)</option>
              <option value="Use of English">Use of English</option>
              <option value="Biology">Biology</option>
              <option value="Government">Government</option>
              <option value="Economics">Economics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Physics">Physics</option>
              <option value="Mathematics">Mathematics</option>
            </select>

            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
              {[0.85, 1.0, 1.2].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSpeechRate(r)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                    speechRate === r
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {r}×
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {!supportsSpeech && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
          Your current browser does not expose Speech Synthesis audio, so you can still use the oversized quick-tap drill mode below.
        </div>
      )}

      {loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          Loading your 5-minute commute drill...
        </div>
      ) : !currentQ ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">No objective drill questions found for that subject.</p>
          <button
            type="button"
            onClick={() => setSubject('all')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
          >
            Load Mixed Subjects
          </button>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          {/* Status bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              Question {idx + 1} / {questions.length} · Score {score}/{answeredCount}
            </span>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                  className="accent-emerald-600"
                />
                Auto-read
              </label>
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-600 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop Voice
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => readQuestionAloud(currentQ)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Read Aloud
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {currentQ.subject} · {currentQ.topic}
            </p>
            <div className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-relaxed">
              <MathFormulaText text={currentQ.stem} />
            </div>
          </div>

          {/* Oversized Thumb-Friendly Options */}
          {currentQ.options && (
            <div className="grid grid-cols-1 gap-3">
              {Object.entries(currentQ.options).map(([letter, text]) => {
                const isRight = picked !== null && letter === currentQ.correctOption;
                const isWrong = picked === letter && letter !== currentQ.correctOption;
                let cls =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 hover:border-emerald-500';
                if (isRight) {
                  cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                } else if (isWrong) {
                  cls = 'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-950 dark:text-red-100';
                }
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={picked !== null}
                    onClick={() => handleChoose(letter)}
                    className={`w-full min-h-[56px] px-4 py-3.5 rounded-2xl border text-left text-sm sm:text-base flex items-center gap-3.5 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-extrabold text-sm shrink-0">
                      {letter}
                    </span>
                    <span className="leading-snug">
                      <MathFormulaText text={text} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Post-pick Spoken Takeaway & 1-Tap Next */}
          {picked && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-sm">
                {picked === currentQ.correctOption ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {picked === currentQ.correctOption
                      ? `Correct — Option ${currentQ.correctOption}`
                      : `Correct Answer: Option ${currentQ.correctOption}`}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {currentQ.plainEnglish || currentQ.workedSolution}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `The correct answer is Option ${currentQ.correctOption}. ${currentQ.plainEnglish || currentQ.workedSolution}`
                    )
                  }
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Replay Explanation
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {idx < questions.length - 1 ? (
                    <>
                      Next Question
                      <SkipForward className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      Start Fresh 10-Question Drill
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
