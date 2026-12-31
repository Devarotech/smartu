import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Calendar,
  CheckCircle2,
  GraduationCap,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  EXAM_CALENDAR_MILESTONES,
  JAMB_REGISTRATION_STEPS,
  POST_UTME_AND_NECO_DRILL_BANK,
  UNIVERSITY_SCREENING_PROFILES,
} from '../data/postUtmeData';
import { calculateUniversityAggregate, type OLevelGrade } from '../engine/postUtme';

const OLEVEL_GRADES: OLevelGrade[] = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6'];
const REG_CHECKLIST_KEY = 'smartyou_reg_checklist_v1';

export const PostUtmeHub: React.FC = () => {
  const [subTab, setSubTab] = useState<'schools' | 'drill' | 'calendar'>('schools');

  // University Screening & Aggregate Calculator
  const [selectedUniId, setSelectedUniId] = useState<string>(UNIVERSITY_SCREENING_PROFILES[0].id);
  const [courseIdx, setCourseIdx] = useState<number>(0);
  const [utmeInput, setUtmeInput] = useState<string>('290');
  const [postUtmeInput, setPostUtmeInput] = useState<string>('76');
  const [screeningMode, setScreeningMode] = useState<'hypothetical' | 'actual'>('hypothetical');
  const [oLevelGrades, setOLevelGrades] = useState<OLevelGrade[]>(['A1', 'B2', 'B2', 'B3', 'B3']);

  const parsedUtme = Number(utmeInput.trim());
  const utmeValid =
    utmeInput.trim() !== '' &&
    Number.isFinite(parsedUtme) &&
    Number.isInteger(parsedUtme) &&
    parsedUtme >= 0 &&
    parsedUtme <= 400;
  const utmeScore = utmeValid ? parsedUtme : Math.min(400, Math.max(0, Math.round(parsedUtme || 0)));

  const parsedPutme = Number(postUtmeInput.trim());
  const putmeValid =
    postUtmeInput.trim() !== '' &&
    Number.isFinite(parsedPutme) &&
    parsedPutme >= 0 &&
    parsedPutme <= 100;
  const postUtmeScore = putmeValid ? parsedPutme : Math.min(100, Math.max(0, parsedPutme || 0));

  // Post-UTME & NECO Drill state
  const [drillTrack, setDrillTrack] = useState<'Post-UTME' | 'NECO SSCE'>('Post-UTME');
  const [drillAnswers, setDrillAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});

  // Registration checklist & audio read-aloud
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>(() => {
    try {
      const raw = localStorage.getItem(REG_CHECKLIST_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(REG_CHECKLIST_KEY, JSON.stringify(checkedSteps));
    } catch {
      // ignore
    }
  }, [checkedSteps]);

  const uni =
    UNIVERSITY_SCREENING_PROFILES.find((u) => u.id === selectedUniId) ||
    UNIVERSITY_SCREENING_PROFILES[0];
  const course = uni.popularCourses[courseIdx] || uni.popularCourses[0];

  const aggregate = useMemo(
    () =>
      calculateUniversityAggregate({
        formulaId: uni.formulaId,
        utmeScore,
        postUtmeScore,
        oLevelGrades,
        meritCutoff: course.meritCutoff,
        catchmentCutoff: course.catchmentCutoff,
      }),
    [uni.formulaId, utmeScore, postUtmeScore, oLevelGrades, course]
  );

  const meetsMinUtme = utmeValid && utmeScore >= uni.minUtme;

  const drillQuestions = useMemo(
    () => POST_UTME_AND_NECO_DRILL_BANK.filter((q) => q.examTag === drillTrack),
    [drillTrack]
  );

  const drillAnsweredCount = drillQuestions.filter((q) => Boolean(drillAnswers[q.id])).length;
  const drillCorrectCount = drillQuestions.filter(
    (q) => drillAnswers[q.id] === q.correctOption
  ).length;

  const speakStep = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-NG';
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="space-y-6 sy-enter">
      {/* Header & Sub-Navigation */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
              Post-UTME · NECO SSCE · 2027 Admission Roadmap
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-slate-950 dark:text-slate-50">
              12 Nigerian university screening calculators, NECO drills &amp; exam dates
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Post-UTME and NECO sections"
            className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-1 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'schools'}
              onClick={() => setSubTab('schools')}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                subTab === 'schools'
                  ? 'bg-[#0B6E4F] text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              12 Universities &amp; Aggregate
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'drill'}
              onClick={() => setSubTab('drill')}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                subTab === 'drill'
                  ? 'bg-[#0B6E4F] text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Post-UTME &amp; NECO Drill
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'calendar'}
              onClick={() => setSubTab('calendar')}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                subTab === 'calendar'
                  ? 'bg-[#0B6E4F] text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Exam Dates &amp; Reg Guide
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: 12 UNIVERSITIES + LIVE AGGREGATE CALCULATOR */}
      {subTab === 'schools' && (
        <div className="space-y-5">
          {/* School Selector Strip */}
          <div className="flex flex-wrap gap-2">
            {UNIVERSITY_SCREENING_PROFILES.map((item) => {
              const active = item.id === uni.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedUniId(item.id);
                    setCourseIdx(0);
                  }}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.shortName}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 cols: University Profile & Interactive Sliders */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {uni.location} · Min UTME {uni.minUtme}
                </p>
                <h3 className="mt-0.5 font-display text-xl font-semibold text-slate-950 dark:text-slate-50">
                  {uni.fullName} ({uni.shortName})
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Screening Format:</strong> {uni.screeningFormat}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  <strong>Aggregate Formula:</strong> {uni.formulaSummary}
                </p>
              </div>

              {/* Target Course Buttons */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Target Course
                </p>
                <div className="flex flex-wrap gap-2">
                  {uni.popularCourses.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setCourseIdx(idx)}
                      className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        idx === courseIdx
                          ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Full-Scale Numeric + Slider Inputs */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold mb-1.5">
                    <label htmlFor="putme-utme-number" className="text-slate-700 dark:text-slate-200">
                      JAMB UTME Score (0 – 400)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="putme-utme-number"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={400}
                        step={1}
                        value={utmeInput}
                        onChange={(e) => setUtmeInput(e.target.value)}
                        aria-invalid={!utmeValid}
                        className={`w-20 min-h-[36px] rounded-lg border px-2.5 py-1 text-right font-mono text-xs font-bold tabular-nums focus:outline-none ${
                          utmeValid
                            ? 'border-slate-300 bg-white text-[#0B6E4F] focus:border-[#0B6E4F] dark:border-slate-700 dark:bg-slate-950 dark:text-emerald-300'
                            : 'border-rose-400 bg-rose-50 text-rose-800 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-200'
                        }`}
                      />
                      <span className="font-mono text-slate-500">/ 400</span>
                    </div>
                  </div>
                  <input
                    id="putme-utme-slider"
                    aria-label="JAMB UTME score slider"
                    type="range"
                    min={0}
                    max={400}
                    step={1}
                    value={utmeScore}
                    onChange={(e) => setUtmeInput(e.target.value)}
                    className="w-full accent-[#0B6E4F]"
                  />
                  {!utmeValid && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">
                      Enter a whole UTME score between 0 and 400.
                    </p>
                  )}
                </div>

                {aggregate.postUtmeMax > 0 && (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold mb-1.5">
                      <label htmlFor="putme-test-number" className="text-slate-700 dark:text-slate-200">
                        {screeningMode === 'actual'
                          ? 'Actual Post-UTME Screening Score (%)'
                          : 'Hypothetical Post-UTME Score (%)'}
                      </label>
                      <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setScreeningMode('hypothetical')}
                            className={`rounded-md px-2 py-0.5 font-semibold ${
                              screeningMode === 'hypothetical'
                                ? 'bg-[#0B6E4F] text-white'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            Hypothetical
                          </button>
                          <button
                            type="button"
                            onClick={() => setScreeningMode('actual')}
                            className={`rounded-md px-2 py-0.5 font-semibold ${
                              screeningMode === 'actual'
                                ? 'bg-[#0B6E4F] text-white'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            Actual
                          </button>
                        </div>
                        <input
                          id="putme-test-number"
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step={1}
                          value={postUtmeInput}
                          onChange={(e) => setPostUtmeInput(e.target.value)}
                          aria-invalid={!putmeValid}
                          className={`w-18 min-h-[36px] rounded-lg border px-2 py-1 text-right font-mono text-xs font-bold tabular-nums focus:outline-none ${
                            putmeValid
                              ? 'border-slate-300 bg-white text-[#0B6E4F] focus:border-[#0B6E4F] dark:border-slate-700 dark:bg-slate-950 dark:text-emerald-300'
                              : 'border-rose-400 bg-rose-50 text-rose-800 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-200'
                          }`}
                        />
                        <span className="font-mono text-slate-500">%</span>
                      </div>
                    </div>
                    <input
                      id="putme-test-slider"
                      aria-label="Post-UTME score slider"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={postUtmeScore}
                      onChange={(e) => setPostUtmeInput(e.target.value)}
                      className="w-full accent-[#0B6E4F]"
                    />
                    {!putmeValid && (
                      <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">
                        Enter a screening percentage between 0 and 100.
                      </p>
                    )}
                  </div>
                )}

                {/* 5 O'Level Grades */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      5 Relevant WAEC / NECO O&rsquo;Level Grades
                    </p>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {aggregate.oLevelMax > 0
                        ? `Weighted up to ${aggregate.oLevelMax} pts`
                        : 'Eligibility check only · Not weighted in aggregate'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {oLevelGrades.map((grade, idx) => (
                      <div key={idx}>
                        <label htmlFor={`olevel-grade-${idx}`} className="block text-[11px] text-slate-500 mb-1">
                          Subj {idx + 1}
                        </label>
                        <select
                          id={`olevel-grade-${idx}`}
                          value={grade}
                          onChange={(e) => {
                            const next = [...oLevelGrades];
                            next[idx] = e.target.value as OLevelGrade;
                            setOLevelGrades(next);
                          }}
                          className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                        >
                          {OLEVEL_GRADES.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <p className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong>Admissions Tip:</strong> {uni.screeningTip}
              </p>
            </div>

            {/* Right 5 cols: Live Aggregate Scoreboard */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                  Illustrative Aggregate Estimate
                </h4>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {aggregate.utmeMax}/{aggregate.oLevelMax}/{aggregate.postUtmeMax}
                </span>
              </div>

              <div className="rounded-2xl bg-slate-950 text-white p-5 text-center space-y-1">
                <p className="text-xs text-slate-400">
                  {uni.shortName} · {course.name}
                </p>
                <p className="font-mono text-4xl font-bold tabular-nums text-emerald-400">
                  {utmeValid && (aggregate.postUtmeMax === 0 || putmeValid)
                    ? `${aggregate.totalAggregate.toFixed(1)} / 100`
                    : '—'}
                </p>
                <p className="text-xs font-medium text-amber-300 pt-1">
                  Illustrative estimate · Official cut-off must be verified
                </p>
              </div>

              <div className="space-y-2 text-xs font-mono tabular-nums">
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">
                    UTME Contribution (/{aggregate.utmeMax})
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {aggregate.utmeComponent.toFixed(1)} / {aggregate.utmeMax}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">
                    O&rsquo;Level Contribution
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {aggregate.oLevelMax > 0
                      ? `${aggregate.oLevelComponent.toFixed(1)} / ${aggregate.oLevelMax}`
                      : 'Not weighted'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">
                    Post-UTME Screening
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {aggregate.postUtmeMax > 0
                      ? `${aggregate.postUtmeComponent.toFixed(1)} / ${aggregate.postUtmeMax}`
                      : 'No written test'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">
                    Illustrative Reference Band
                  </span>
                  <span className="font-bold text-[#0B6E4F] dark:text-emerald-400">
                    {course.catchmentCutoff} – {course.meritCutoff}
                  </span>
                </div>
              </div>

              {/* Separate Eligibility Checks */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 space-y-1.5 text-xs">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  Eligibility checks (separate from aggregate)
                </p>
                <p className={meetsMinUtme ? 'text-emerald-800 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'}>
                  {meetsMinUtme ? '✓' : '!'} Institutional UTME floor ({uni.minUtme}):{' '}
                  {meetsMinUtme ? `Met (${utmeScore})` : `Below ${uni.minUtme}`}
                </p>
                <p className="text-emerald-800 dark:text-emerald-300">
                  ✓ 5 relevant O&rsquo;Level credits (C6 or better): Selected
                </p>
              </div>

              <p className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-900/60 p-3 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                <strong>Note:</strong> Departmental cut-offs and screening weights change every
                admission cycle. Confirm official rules directly on the {uni.shortName} admissions
                portal before choosing a course.
              </p>

              <button
                type="button"
                onClick={() => setSubTab('drill')}
                className="min-h-[44px] w-full rounded-xl bg-[#0B6E4F] hover:bg-[#08533b] px-4 py-2 text-sm font-semibold text-white"
              >
                Practise Post-UTME &amp; NECO questions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: POST-UTME & NECO PRACTICE DRILL */}
      {subTab === 'drill' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2">
              {(['Post-UTME', 'NECO SSCE'] as const).map((track) => (
                <button
                  key={track}
                  type="button"
                  onClick={() => setDrillTrack(track)}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    drillTrack === track
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {track} Pack (5 Qs)
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span className="text-slate-600 dark:text-slate-300">
                Score: <strong>{drillCorrectCount} / {drillQuestions.length}</strong> ({drillAnsweredCount} answered)
              </span>
              {drillAnsweredCount > 0 && (
                <button
                  type="button"
                  onClick={() => setDrillAnswers({})}
                  className="inline-flex items-center gap-1 font-sans font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {drillQuestions.map((q, idx) => {
              const picked = drillAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Question {idx + 1} · {q.examTag}
                    {q.university ? ` · ${q.university}` : ''} · {q.subject}
                  </p>
                  <p className="text-sm sm:text-base font-medium text-slate-950 dark:text-slate-50 leading-relaxed">
                    {q.stem}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                      const isPicked = picked === letter;
                      const isRight = letter === q.correctOption;
                      let style =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-[#0B6E4F]';
                      if (picked && isRight) {
                        style =
                          'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200';
                      } else if (picked && isPicked && !isRight) {
                        style =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200';
                      }
                      return (
                        <button
                          key={letter}
                          type="button"
                          onClick={() =>
                            setDrillAnswers((prev) => ({ ...prev, [q.id]: letter }))
                          }
                          className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs sm:text-sm transition-colors ${style}`}
                        >
                          <span>
                            <strong className="mr-2 font-mono">{letter}.</strong>
                            {q.options[letter]}
                          </span>
                          {picked && isRight && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {picked && isPicked && !isRight && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {picked && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      <p>
                        <strong>{picked === q.correctOption ? 'Correct.' : `Correct answer: ${q.correctOption}.`}</strong>{' '}
                        {q.explanation}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Why option {picked}: {q.optionReasons[picked]}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: EXAM DATES & AUDIO REGISTRATION CHECKLIST */}
      {subTab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
              Nigerian Exam Season Calendar
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {EXAM_CALENDAR_MILESTONES.map((ms) => (
                <div key={ms.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <p className="text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400">
                    {ms.exam} · {ms.windowLabel}
                  </p>
                  <p className="text-sm font-semibold text-slate-950 dark:text-slate-50">{ms.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ms.actionTip}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                Step-by-Step JAMB Registration Guide
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {Object.values(checkedSteps).filter(Boolean).length} / {JAMB_REGISTRATION_STEPS.length} done
              </span>
            </div>

            <div className="space-y-3">
              {JAMB_REGISTRATION_STEPS.map((st) => {
                const done = Boolean(checkedSteps[st.step]);
                return (
                  <div
                    key={st.step}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      done
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() =>
                            setCheckedSteps((prev) => ({ ...prev, [st.step]: !done }))
                          }
                          className="mt-1 h-4 w-4 accent-[#0B6E4F]"
                        />
                        <span>
                          <span className="block text-sm font-semibold text-slate-950 dark:text-slate-50">
                            {st.step}. {st.title}
                          </span>
                          <span className="mt-1 block text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {st.detail}
                          </span>
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => speakStep(`Step ${st.step}: ${st.title}. ${st.detail}`)}
                        aria-label={`Read registration step ${st.step} aloud`}
                        className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-[#0B6E4F]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
