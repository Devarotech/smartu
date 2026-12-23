import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  History,
  PenTool,
  RotateCcw,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';

interface CoemaReport {
  contentScore: number;
  organisationScore: number;
  expressionScore: number;
  mechanicalScore: number;
  totalScore: number;
  gradeBand: string;
  examinerSummary: string;
  rubricNotes: {
    content: string;
    organisation: string;
    expression: string;
    mechanicalAccuracy: string;
  };
  strengths: string[];
  mechanicalFixes: Array<{ original: string; correction: string; rule: string }>;
  modelOpening: string;
  nextRewriteAction: string;
}

interface SavedEssay {
  id: number;
  promptId: string;
  essayType: string;
  title: string;
  content: string;
  wordCount: number;
  contentScore: number;
  organisationScore: number;
  expressionScore: number;
  mechanicalScore: number;
  totalScore: number;
  feedbackJson: CoemaReport;
  createdAt: string;
}

interface WaecPrompt {
  id: string;
  essayType: string;
  title: string;
  targetWords: number;
  instruction: string;
  checklist: string[];
  starterHint: string;
}

const WAEC_PROMPTS: WaecPrompt[] = [
  {
    id: 'waec-formal-lab',
    essayType: 'Formal Letter',
    title: 'Letter to the State Commissioner for Education on Science Laboratories',
    targetWords: 450,
    instruction:
      'As the Senior Prefect of your school, write a letter to your State Commissioner for Education highlighting three urgent challenges facing your school’s science laboratories and suggesting practical ways the Ministry can resolve them before the next WASSCE.',
    checklist: [
      'Writer’s full address & date (top right)',
      'Recipient’s official title & address (left)',
      'Formal salutation (Dear Sir, / Dear Madam,)',
      'Clear heading in capitals or underlined',
      'No slang or contractions; end with "Yours faithfully," + signature + full name',
    ],
    starterHint:
      'Government Secondary School,\nP.M.B. 1042,\nIkeja, Lagos State.\n12th March, 2026.\n\nThe Honourable Commissioner,\nMinistry of Education,\nAlausa, Ikeja, Lagos State.\n\nDear Sir,\n\nURGENT NEED TO REHABILITATE OUR SCHOOL SCIENCE LABORATORIES',
  },
  {
    id: 'waec-informal-cousin',
    essayType: 'Informal Letter',
    title: 'Letter to Your Cousin Abroad on Your WASSCE Preparation',
    targetWords: 450,
    instruction:
      'Write a letter to your cousin who recently relocated abroad, telling him or her about three major changes in your school this session and explaining how you are preparing to achieve distinctions in the upcoming WASSCE.',
    checklist: [
      'Writer’s address & date only (no recipient address)',
      'Warm personal salutation (Dear Chinedu,)',
      'Friendly, natural tone with vivid personal anecdotes',
      'At least 3 well-developed body paragraphs',
      'Informal subscription (Yours sincerely, + first name only)',
    ],
    starterHint:
      '18 Adeola Odeku Street,\nVictoria Island,\nLagos.\n12th March, 2026.\n\nDear Tunde,\n\nI hope this letter finds you settling warmly into your new neighbourhood...',
  },
  {
    id: 'waec-arg-ai-schools',
    essayType: 'Argumentative Essay',
    title: 'Should Digital Study Tools Be Permitted in Nigerian Secondary Schools?',
    targetWords: 450,
    instruction:
      'You are the chief speaker in an inter-school debate on the motion: "Digital study tools do more good than harm to Nigerian secondary school students." Write your contribution for or against the motion.',
    checklist: [
      'Vocatives first (Mr. Chairman, Panel of Judges, Accurate Time-keeper, Co-debaters, Ladies and Gentlemen)',
      'Declare your clear stand (supporting or opposing) in paragraph 1',
      'Rebut at least one opposing argument fairly',
      'Give 3 concrete Nigerian school examples',
      'Strong concluding appeal reiterating your stand',
    ],
    starterHint:
      'Mr. Chairman, Panel of Judges, Accurate Time-keeper, Co-debaters, Ladies and Gentlemen. I stand before you this morning to strongly support the motion that...',
  },
  {
    id: 'waec-speech-integrity',
    essayType: 'Speech Writing',
    title: 'Speech on Why Examination Malpractice Destroys Student Futures',
    targetWords: 450,
    instruction:
      'As the President of the Literary and Debating Society, write a speech to be delivered at the morning assembly of your school on the topic: "Why Honest Preparation Beats Shortcuts in External Examinations."',
    checklist: [
      'Title stating speaker, occasion, audience, and date',
      'Direct opening greetings to Principal, teachers, and fellow students',
      'Spoken, persuasive rhythm (rhetorical questions & direct address)',
      'Practical study habits students can adopt immediately',
      'Warm closing appreciation ("Thank you for listening.")',
    ],
    starterHint:
      'A SPEECH DELIVERED BY THE PRESIDENT OF THE LITERARY AND DEBATING SOCIETY AT THE MORNING ASSEMBLY ON MONDAY, 16TH MARCH, 2026\n\nThe Principal, Vice Principals, our respected teachers, and fellow students...',
  },
  {
    id: 'waec-article-skills',
    essayType: 'Expository Article',
    title: 'Article for a National Newspaper on Youth Vocational & Digital Skills',
    targetWords: 450,
    instruction:
      'Write an article suitable for publication in a national newspaper discussing why Nigerian secondary school graduates should combine academic certificates with practical vocational or digital skills.',
    checklist: [
      'Crisp newspaper headline',
      'Objective, analytical tone suitable for general readers',
      '3 clearly paragraphed reasons with Nigerian real-world examples',
      'Actionable conclusion for schools, parents, and students',
      'By-line at the end (Full Name, Town/State)',
    ],
    starterHint:
      'BEYOND CERTIFICATES: EQUIPPING NIGERIAN YOUTHS WITH PRACTICAL SKILLS FOR THE MODERN ECONOMY\n\nEvery year, hundreds of thousands of ambitious Nigerian youths leave secondary school...',
  },
  {
    id: 'waec-summary-practice',
    essayType: 'Summary Writing',
    title: 'WASSCE Section C: Concise Sentence Summary Drill',
    targetWords: 120,
    instruction:
      'Read this short scenario and write 4 separate, concise sentences stating: (a) two reasons urban traffic worsens in major Nigerian cities, and (b) two practical measures commuters and states can adopt. Use your own words—avoid mindless lifting.\n\nPassage: Across rapidly expanding Nigerian commercial hubs, daily commutes have stretched from forty minutes to over two hours. Rapid population growth has outpaced road maintenance, leaving potholes that choke multi-lane highways into single bottlenecks. At the same time, commercial buses frequently stop in the middle of busy junctions to pick up passengers instead of using designated lay-bys. Urban planners recommend investing in dedicated bus rapid transit corridors alongside strict enforcement of lane discipline, while employers can ease peak-hour congestion by staggering resumption times for non-essential office staff.',
    checklist: [
      'Write complete sentences (no phrases or bullet fragments)',
      'Include a clear preamble if grouping answers',
      'Do NOT lift long chunks verbatim from the passage',
      'Keep each point crisp, direct, and free of extra examples',
    ],
    starterHint:
      '(a) Two reasons urban traffic worsens are:\n(i) ...\n(ii) ...\n\n(b) Two practical measures to reduce congestion are:\n(i) ...\n(ii) ...',
  },
];

export const WaecEssayStudio: React.FC = () => {
  const [selectedPromptId, setSelectedPromptId] = useState<string>(WAEC_PROMPTS[0].id);
  const [essayText, setEssayText] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<CoemaReport | null>(null);
  const [history, setHistory] = useState<SavedEssay[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  // Optional 50-minute WAEC Paper 2 Essay timer
  const [timerActive, setTimerActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(50 * 60);

  const activePrompt = useMemo(
    () => WAEC_PROMPTS.find((p) => p.id === selectedPromptId) || WAEC_PROMPTS[0],
    [selectedPromptId]
  );

  const wordCount = useMemo(() => {
    const trimmed = essayText.trim();
    return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  }, [essayText]);

  const paragraphCount = useMemo(() => {
    return essayText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean).length;
  }, [essayText]);

  useEffect(() => {
    let active = true;
    apiFetch<{ submissions: SavedEssay[] }>('/api/essays')
      .then((res) => {
        if (active) setHistory(res.submissions || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!timerActive) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSelectPrompt = (promptId: string) => {
    setSelectedPromptId(promptId);
    setReport(null);
    setError(null);
  };

  const handleSubmitEssay = async () => {
    if (essayText.trim().length < 40) {
      setError('Write at least a short opening paragraph (40+ characters) before submitting for COEMA marking.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ submission: SavedEssay; report: CoemaReport }>('/api/essays/grade', {
        method: 'POST',
        body: JSON.stringify({
          promptId: activePrompt.id,
          essayType: activePrompt.essayType,
          promptTitle: activePrompt.title,
          promptInstruction: activePrompt.instruction,
          essayText,
        }),
      });
      setReport(res.report);
      setTimerActive(false);
      if (res.submission) {
        setHistory((prev) => [res.submission, ...prev.filter((h) => h.id !== res.submission.id)]);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not grade your essay right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const wordProgressPct = Math.min(100, Math.round((wordCount / activePrompt.targetWords) * 100));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              WASSCE English Language Paper 2 · Official 50-Mark COEMA Rubric
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              WAEC Essay & Letter Marking Studio
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Practise real WAEC composition formats and receive an authentic examiner breakdown across
              <span className="font-semibold text-slate-900 dark:text-white"> Content (10)</span>,
              <span className="font-semibold text-slate-900 dark:text-white"> Organisation (10)</span>,
              <span className="font-semibold text-slate-900 dark:text-white"> Expression (20)</span>, and
              <span className="font-semibold text-slate-900 dark:text-white"> Mechanical Accuracy (10)</span>,
              complete with exact line-by-line grammar corrections.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-4 h-4" />
              Past Scripts ({history.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (timerActive) {
                  setTimerActive(false);
                } else {
                  if (secondsLeft === 0) setSecondsLeft(50 * 60);
                  setTimerActive(true);
                }
              }}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
                timerActive
                  ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Clock className="w-4 h-4" />
              {timerActive ? `Pause ${formatTimer(secondsLeft)}` : `50m Timer (${formatTimer(secondsLeft)})`}
            </button>
          </div>
        </div>

        {/* Prompt selector tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {WAEC_PROMPTS.map((p) => {
            const active = p.id === activePrompt.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPrompt(p.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {p.essayType}
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Saved Essay History */}
      {showHistory && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Your Marked Essay History
            </h3>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              Hide
            </button>
          </div>
          {loadingHistory ? (
            <p className="text-sm text-slate-500">Loading saved scripts...</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No essays marked yet. Submit your first WAEC script below to save your COEMA score history.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.essayType} · {item.wordCount} words · C:{item.contentScore}/10 · O:{item.organisationScore}/10 · E:{item.expressionScore}/20 · M:{item.mechanicalScore}/10
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {item.totalScore}/50
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEssayText(item.content);
                        setReport(item.feedbackJson);
                        const match = WAEC_PROMPTS.find((p) => p.id === item.promptId);
                        if (match) setSelectedPromptId(match.id);
                        setShowHistory(false);
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Open & Redraft
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Prompt + Editor */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {activePrompt.essayType} · Target: {activePrompt.targetWords}+ words
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                {activePrompt.title}
              </h3>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {activePrompt.instruction}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                WAEC Organisation & Format Checklist
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {activePrompt.checklist.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Live Word Counter Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  {wordCount} / {activePrompt.targetWords} words · {paragraphCount} paragraph{paragraphCount === 1 ? '' : 's'}
                </span>
                <span
                  className={`font-semibold ${
                    wordCount >= activePrompt.targetWords
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {wordCount >= activePrompt.targetWords
                    ? 'WAEC minimum length reached'
                    : `${activePrompt.targetWords - wordCount} words to WAEC full-length target`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    wordCount >= activePrompt.targetWords ? 'bg-emerald-600' : 'bg-blue-600'
                  }`}
                  style={{ width: `${wordProgressPct}%` }}
                />
              </div>
            </div>

            {/* Writing Area */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="waec-essay-editor"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Your Examination Script
                </label>
                <button
                  type="button"
                  onClick={() => setEssayText(activePrompt.starterHint)}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Insert WAEC layout starter
                </button>
              </div>
              <textarea
                id="waec-essay-editor"
                value={essayText}
                onChange={(e) => setEssayText(e.target.value)}
                rows={14}
                placeholder="Write your essay or letter here. Keep paragraphs separated with a blank line just as you would on your WAEC answer booklet..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setEssayText('');
                  setReport(null);
                  setError(null);
                  setSecondsLeft(50 * 60);
                  setTimerActive(false);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Clear Script
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitEssay}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <PenTool className="w-4 h-4" />
                {submitting ? 'Marking with COEMA Rubric...' : 'Mark My Essay (50 Marks)'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Examiner COEMA Scorecard */}
        <div className="lg:col-span-5 space-y-4">
          {!report ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-base">
                <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>How WAEC Marks Your 50-Mark Essay</span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <div className="py-3 flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">Content (C)</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Relevance of points to every part of the question and depth of development.
                    </p>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">10 marks</span>
                </div>
                <div className="py-3 flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">Organisation (O)</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Required format (addresses, salutation, heading), paragraph unity, and logical flow.
                    </p>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">10 marks</span>
                </div>
                <div className="py-3 flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">Expression (E)</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Clarity, rich vocabulary, sentence variety, and appropriate formal/informal register.
                    </p>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">20 marks</span>
                </div>
                <div className="py-3 flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">Mechanical Accuracy (MA)</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Grammar, concord, tenses, spelling, and punctuation (0.5 deducted per slip).
                    </p>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">10 marks</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Submit your draft on the left to unlock your full COEMA breakdown, exact grammar corrections, and an A1 model opening paragraph.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
              {/* Total Score Banner */}
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Chief Examiner COEMA Report
                  </p>
                  <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {report.totalScore} <span className="text-lg font-semibold text-slate-400">/ 50</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    {report.gradeBand}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {wordCount} words marked
                  </p>
                </div>
              </div>

              {/* 4 COEMA Score Cells */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Content', score: report.contentScore, max: 10 },
                  { label: 'Organisation', score: report.organisationScore, max: 10 },
                  { label: 'Expression', score: report.expressionScore, max: 20 },
                  { label: 'Mechanical Accuracy', score: report.mechanicalScore, max: 10 },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3"
                  >
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{c.label}</p>
                    <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                      {c.score} / {c.max}
                    </p>
                  </div>
                ))}
              </div>

              {/* Examiner Summary */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Examiner Summary
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {report.examinerSummary}
                </p>
              </div>

              {/* Rubric Commentary */}
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <p><strong className="text-slate-900 dark:text-white">Content:</strong> {report.rubricNotes.content}</p>
                <p><strong className="text-slate-900 dark:text-white">Organisation:</strong> {report.rubricNotes.organisation}</p>
                <p><strong className="text-slate-900 dark:text-white">Expression:</strong> {report.rubricNotes.expression}</p>
                <p><strong className="text-slate-900 dark:text-white">Mechanical Accuracy:</strong> {report.rubricNotes.mechanicalAccuracy}</p>
              </div>

              {/* Line-by-line Grammar Fixes */}
              {report.mechanicalFixes.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Exact Grammar & Mechanics Corrections
                  </h4>
                  <div className="space-y-2">
                    {report.mechanicalFixes.map((fix, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1"
                      >
                        <p className="text-red-700 dark:text-red-400 line-through">{fix.original}</p>
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400">{fix.correction}</p>
                        <p className="text-slate-500 dark:text-slate-400">{fix.rule}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Model Opening */}
              {report.modelOpening && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    A1 Model Opening Paragraph
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {report.modelOpening}
                  </p>
                </div>
              )}

              {/* Next Rewrite Action */}
              {report.nextRewriteAction && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Next Draft Action (+5 to +8 marks)
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {report.nextRewriteAction}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
