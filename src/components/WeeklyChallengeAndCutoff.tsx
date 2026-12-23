import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  GraduationCap,
  Play,
  Share2,
  Trophy,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { FivePartExplanation } from './FivePartExplanation';
import { MathFormulaText } from './MathFormulaText';
import { ShareScoreCardModal } from './ShareScoreCardModal';
import type { QuestionRecord } from '../engine/types';

interface WeeklyChallengePayload {
  weekKey: string;
  weekLabel: string;
  questionCount: number;
  durationMinutes: number;
  subjectsCovered: string[];
  questions: Array<{
    id: string;
    subject: string;
    topic: string;
    exam: string;
    stem: string;
    options: Record<string, string> | null;
  }>;
  reviewQuestions: QuestionRecord[] | null;
  totalParticipants: number;
  myEntry: {
    score: number;
    totalQuestions: number;
    accuracyPct: number;
    durationSec: number;
  } | null;
  myRank: number | null;
  myPercentile: number | null;
  leaderboard: Array<{
    rank: number;
    firstName: string;
    score: number;
    totalQuestions: number;
    accuracyPct: number;
    durationSec: number;
    isCurrentUser: boolean;
  }>;
}

/* ======================== UNIVERSITY CUTOFF DATA ======================== */

type OLevelGrade = 'A1' | 'B2' | 'B3' | 'C4' | 'C5' | 'C6' | 'D7' | 'E8' | 'F9';

const UNILAG_POINTS: Record<OLevelGrade, number> = {
  A1: 4.0, B2: 3.6, B3: 3.2, C4: 2.8, C5: 2.4, C6: 2.0, D7: 0, E8: 0, F9: 0,
};

const STANDARD_100_POINTS: Record<OLevelGrade, number> = {
  A1: 10, B2: 9, B3: 8, C4: 7, C5: 6, C6: 5, D7: 0, E8: 0, F9: 0,
};

interface UniversityModel {
  id: string;
  shortName: string;
  name: string;
  usesPostUtme: boolean;
  formulaSummary: string;
  computeAggregate: (utme: number, grades: OLevelGrade[], postUtmePct: number) => number;
  cutoffs: Record<string, { merit: number; catchment: number }>;
}

const COURSE_SUBJECT_COMBOS: Record<string, string> = {
  'Medicine & Surgery': 'Use of English, Biology, Chemistry, Physics',
  'Law': 'Use of English, Literature-in-English + any 2 Arts/Social Science (e.g. Government, CRS/IRS, Economics)',
  'Computer Science': 'Use of English, Mathematics, Physics + Chemistry, Biology, or Economics',
  'Mechanical Engineering': 'Use of English, Mathematics, Physics, Chemistry',
  'Nursing Science': 'Use of English, Biology, Chemistry, Physics',
  'Accounting': 'Use of English, Mathematics, Economics + Financial Accounting, Commerce, or Government',
  'Economics': 'Use of English, Mathematics, Economics + Government, Commerce, or Geography',
  'Mass Communication': 'Use of English, Literature-in-English + any 2 Arts/Social Science subjects',
  'Pharmacy': 'Use of English, Biology, Chemistry, Physics',
};

const UNIVERSITIES: UniversityModel[] = [
  {
    id: 'unilag',
    shortName: 'UNILAG',
    name: 'University of Lagos (UNILAG)',
    usesPostUtme: true,
    formulaSummary: 'UTME ÷ 8 (50%) + 5 O-Level grades (20%) + Post-UTME (30%)',
    computeAggregate: (utme, grades, postUtmePct) => {
      const oLevel = grades.reduce((sum, g) => sum + UNILAG_POINTS[g], 0);
      return Number(((utme / 8) + oLevel + (postUtmePct * 0.3)).toFixed(2));
    },
    cutoffs: {
      'Medicine & Surgery': { merit: 84.5, catchment: 80.0 },
      'Law': { merit: 78.0, catchment: 73.5 },
      'Computer Science': { merit: 79.5, catchment: 75.0 },
      'Mechanical Engineering': { merit: 76.5, catchment: 71.5 },
      'Nursing Science': { merit: 78.5, catchment: 74.0 },
      'Accounting': { merit: 75.0, catchment: 70.5 },
      'Economics': { merit: 74.0, catchment: 69.5 },
      'Mass Communication': { merit: 74.5, catchment: 70.0 },
      'Pharmacy': { merit: 79.0, catchment: 74.5 },
    },
  },
  {
    id: 'ui',
    shortName: 'UI',
    name: 'University of Ibadan (UI)',
    usesPostUtme: true,
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME (50%) · Requires 5 O-Level Credits',
    computeAggregate: (utme, _grades, postUtmePct) =>
      Number(((utme / 8) + (postUtmePct * 0.5)).toFixed(2)),
    cutoffs: {
      'Medicine & Surgery': { merit: 78.5, catchment: 75.0 },
      'Law': { merit: 69.5, catchment: 66.0 },
      'Computer Science': { merit: 68.0, catchment: 64.5 },
      'Mechanical Engineering': { merit: 66.5, catchment: 63.0 },
      'Nursing Science': { merit: 71.5, catchment: 68.0 },
      'Accounting': { merit: 65.0, catchment: 61.5 },
      'Economics': { merit: 66.0, catchment: 62.5 },
      'Mass Communication': { merit: 64.5, catchment: 61.0 },
      'Pharmacy': { merit: 72.5, catchment: 69.0 },
    },
  },
  {
    id: 'oau',
    shortName: 'OAU',
    name: 'Obafemi Awolowo University (OAU)',
    usesPostUtme: true,
    formulaSummary: 'UTME ÷ 8 (50%) + 5 O-Level grades (10%) + Post-UTME (40%)',
    computeAggregate: (utme, grades, postUtmePct) => {
      const oLevel = grades.reduce((sum, g) => sum + (STANDARD_100_POINTS[g] / 5), 0); // max 10
      return Number(((utme / 8) + oLevel + (postUtmePct * 0.4)).toFixed(2));
    },
    cutoffs: {
      'Medicine & Surgery': { merit: 82.0, catchment: 77.5 },
      'Law': { merit: 74.5, catchment: 70.0 },
      'Computer Science': { merit: 74.0, catchment: 69.5 },
      'Mechanical Engineering': { merit: 72.0, catchment: 67.5 },
      'Nursing Science': { merit: 75.5, catchment: 71.0 },
      'Accounting': { merit: 70.5, catchment: 66.0 },
      'Economics': { merit: 69.5, catchment: 65.0 },
      'Mass Communication': { merit: 68.5, catchment: 64.0 },
      'Pharmacy': { merit: 76.0, catchment: 71.5 },
    },
  },
  {
    id: 'unn',
    shortName: 'UNN',
    name: 'University of Nigeria, Nsukka (UNN)',
    usesPostUtme: false,
    formulaSummary: '60% UTME + 40% O-Level Screening (scaled to 100%)',
    computeAggregate: (utme, grades) => {
      const oLevelPct = (grades.reduce((sum, g) => sum + STANDARD_100_POINTS[g], 0) / 50) * 100;
      return Number((((utme / 400) * 60) + (oLevelPct * 0.4)).toFixed(2));
    },
    cutoffs: {
      'Medicine & Surgery': { merit: 79.0, catchment: 74.5 },
      'Law': { merit: 73.5, catchment: 69.0 },
      'Computer Science': { merit: 71.0, catchment: 66.5 },
      'Mechanical Engineering': { merit: 69.0, catchment: 64.5 },
      'Nursing Science': { merit: 74.5, catchment: 70.0 },
      'Accounting': { merit: 68.0, catchment: 63.5 },
      'Economics': { merit: 66.5, catchment: 62.0 },
      'Mass Communication': { merit: 67.5, catchment: 63.0 },
      'Pharmacy': { merit: 74.0, catchment: 69.5 },
    },
  },
  {
    id: 'lasu',
    shortName: 'LASU',
    name: 'Lagos State University (LASU)',
    usesPostUtme: false,
    formulaSummary: '50% UTME (UTME ÷ 8) + 50% O-Level (5 subjects × 10 pts)',
    computeAggregate: (utme, grades) => {
      const oLevel = grades.reduce((sum, g) => sum + STANDARD_100_POINTS[g], 0);
      return Number(((utme / 8) + oLevel).toFixed(2));
    },
    cutoffs: {
      'Medicine & Surgery': { merit: 82.0, catchment: 78.0 },
      'Law': { merit: 77.5, catchment: 73.5 },
      'Computer Science': { merit: 76.0, catchment: 71.5 },
      'Mechanical Engineering': { merit: 72.5, catchment: 68.0 },
      'Nursing Science': { merit: 77.0, catchment: 73.0 },
      'Accounting': { merit: 72.0, catchment: 68.0 },
      'Economics': { merit: 71.0, catchment: 67.0 },
      'Mass Communication': { merit: 72.5, catchment: 68.5 },
      'Pharmacy': { merit: 77.5, catchment: 73.5 },
    },
  },
  {
    id: 'abu',
    shortName: 'ABU',
    name: 'Ahmadu Bello University (ABU Zaria)',
    usesPostUtme: true,
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME Screening (50%) · 5 O-Level Credits',
    computeAggregate: (utme, _grades, postUtmePct) =>
      Number(((utme / 8) + (postUtmePct * 0.5)).toFixed(2)),
    cutoffs: {
      'Medicine & Surgery': { merit: 76.0, catchment: 71.0 },
      'Law': { merit: 70.0, catchment: 65.5 },
      'Computer Science': { merit: 67.5, catchment: 63.0 },
      'Mechanical Engineering': { merit: 66.0, catchment: 61.5 },
      'Nursing Science': { merit: 70.5, catchment: 66.0 },
      'Accounting': { merit: 65.0, catchment: 60.5 },
      'Economics': { merit: 64.5, catchment: 60.0 },
      'Mass Communication': { merit: 65.5, catchment: 61.0 },
      'Pharmacy': { merit: 71.5, catchment: 67.0 },
    },
  },
  {
    id: 'uniben',
    shortName: 'UNIBEN',
    name: 'University of Benin (UNIBEN)',
    usesPostUtme: true,
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME (50%) · 5 O-Level Credits required',
    computeAggregate: (utme, _grades, postUtmePct) =>
      Number(((utme / 8) + (postUtmePct * 0.5)).toFixed(2)),
    cutoffs: {
      'Medicine & Surgery': { merit: 77.0, catchment: 72.5 },
      'Law': { merit: 71.0, catchment: 66.5 },
      'Computer Science': { merit: 68.5, catchment: 64.0 },
      'Mechanical Engineering': { merit: 67.0, catchment: 62.5 },
      'Nursing Science': { merit: 72.0, catchment: 67.5 },
      'Accounting': { merit: 66.0, catchment: 61.5 },
      'Economics': { merit: 65.0, catchment: 60.5 },
      'Mass Communication': { merit: 66.5, catchment: 62.0 },
      'Pharmacy': { merit: 73.0, catchment: 68.5 },
    },
  },
  {
    id: 'unilorin',
    shortName: 'UNILORIN',
    name: 'University of Ilorin (UNILORIN)',
    usesPostUtme: true,
    formulaSummary: 'UTME ÷ 8 (50%) + 5 O-Level grades (20%) + Post-UTME (30%)',
    computeAggregate: (utme, grades, postUtmePct) => {
      const oLevel = grades.reduce((sum, g) => sum + UNILAG_POINTS[g], 0);
      return Number(((utme / 8) + oLevel + (postUtmePct * 0.3)).toFixed(2));
    },
    cutoffs: {
      'Medicine & Surgery': { merit: 81.5, catchment: 77.0 },
      'Law': { merit: 74.0, catchment: 69.5 },
      'Computer Science': { merit: 73.5, catchment: 69.0 },
      'Mechanical Engineering': { merit: 70.5, catchment: 66.0 },
      'Nursing Science': { merit: 75.5, catchment: 71.0 },
      'Accounting': { merit: 69.5, catchment: 65.0 },
      'Economics': { merit: 68.5, catchment: 64.0 },
      'Mass Communication': { merit: 70.0, catchment: 65.5 },
      'Pharmacy': { merit: 76.0, catchment: 71.5 },
    },
  },
  {
    id: 'futa',
    shortName: 'FUTA',
    name: 'Federal University of Technology, Akure (FUTA)',
    usesPostUtme: false,
    formulaSummary: '75% UTME + 25% O-Level Screening (5 core subjects)',
    computeAggregate: (utme, grades) => {
      const oLevelPts = (grades.reduce((sum, g) => sum + STANDARD_100_POINTS[g], 0) / 50) * 25;
      return Number((((utme / 400) * 75) + oLevelPts).toFixed(2));
    },
    cutoffs: {
      'Medicine & Surgery': { merit: 76.5, catchment: 72.0 },
      'Law': { merit: 70.0, catchment: 66.0 },
      'Computer Science': { merit: 72.5, catchment: 68.0 },
      'Mechanical Engineering': { merit: 70.0, catchment: 65.5 },
      'Nursing Science': { merit: 73.0, catchment: 68.5 },
      'Accounting': { merit: 66.5, catchment: 62.0 },
      'Economics': { merit: 66.0, catchment: 61.5 },
      'Mass Communication': { merit: 65.5, catchment: 61.0 },
      'Pharmacy': { merit: 72.0, catchment: 67.5 },
    },
  },
  {
    id: 'buk',
    shortName: 'BUK',
    name: 'Bayero University, Kano (BUK)',
    usesPostUtme: true,
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME Screening (50%) · 5 O-Level Credits',
    computeAggregate: (utme, _grades, postUtmePct) =>
      Number(((utme / 8) + (postUtmePct * 0.5)).toFixed(2)),
    cutoffs: {
      'Medicine & Surgery': { merit: 74.5, catchment: 69.5 },
      'Law': { merit: 68.5, catchment: 64.0 },
      'Computer Science': { merit: 65.5, catchment: 61.0 },
      'Mechanical Engineering': { merit: 64.5, catchment: 60.0 },
      'Nursing Science': { merit: 69.0, catchment: 64.5 },
      'Accounting': { merit: 63.0, catchment: 58.5 },
      'Economics': { merit: 62.5, catchment: 58.0 },
      'Mass Communication': { merit: 64.0, catchment: 59.5 },
      'Pharmacy': { merit: 70.0, catchment: 65.5 },
    },
  },
  {
    id: 'uniport',
    shortName: 'UNIPORT',
    name: 'University of Port Harcourt (UNIPORT)',
    usesPostUtme: true,
    formulaSummary: 'UTME ÷ 8 (50%) + Post-UTME (50%) · 5 O-Level Credits',
    computeAggregate: (utme, _grades, postUtmePct) =>
      Number(((utme / 8) + (postUtmePct * 0.5)).toFixed(2)),
    cutoffs: {
      'Medicine & Surgery': { merit: 76.5, catchment: 71.5 },
      'Law': { merit: 70.0, catchment: 65.5 },
      'Computer Science': { merit: 67.0, catchment: 62.5 },
      'Mechanical Engineering': { merit: 66.5, catchment: 62.0 },
      'Nursing Science': { merit: 71.0, catchment: 66.5 },
      'Accounting': { merit: 64.5, catchment: 60.0 },
      'Economics': { merit: 64.0, catchment: 59.5 },
      'Mass Communication': { merit: 65.0, catchment: 60.5 },
      'Pharmacy': { merit: 72.0, catchment: 67.5 },
    },
  },
  {
    id: 'covenant',
    shortName: 'Covenant',
    name: 'Covenant University (Ota)',
    usesPostUtme: true,
    formulaSummary: '60% UTME + 20% O-Level + 20% CUSAS Screening',
    computeAggregate: (utme, grades, postUtmePct) => {
      const oLevel = grades.reduce((sum, g) => sum + UNILAG_POINTS[g], 0);
      return Number((((utme / 400) * 60) + oLevel + (postUtmePct * 0.2)).toFixed(2));
    },
    cutoffs: {
      'Medicine & Surgery': { merit: 78.0, catchment: 74.0 },
      'Law': { merit: 72.5, catchment: 68.5 },
      'Computer Science': { merit: 73.0, catchment: 69.0 },
      'Mechanical Engineering': { merit: 70.5, catchment: 66.5 },
      'Nursing Science': { merit: 73.5, catchment: 69.5 },
      'Accounting': { merit: 69.0, catchment: 65.0 },
      'Economics': { merit: 68.5, catchment: 64.5 },
      'Mass Communication': { merit: 68.0, catchment: 64.0 },
      'Pharmacy': { merit: 74.0, catchment: 70.0 },
    },
  },
];

const COURSES = Object.keys(UNIVERSITIES[0].cutoffs);
const GRADES: OLevelGrade[] = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6', 'D7', 'E8', 'F9'];

export const WeeklyChallengeAndCutoff: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'challenge' | 'cutoff'>('challenge');

  // Weekly Challenge State
  const [data, setData] = useState<WeeklyChallengePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [inSprint, setInSprint] = useState(false);
  const [sprintIdx, setSprintIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [startedAtMs, setStartedAtMs] = useState<number>(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    attemptScore: number;
    attemptAccuracyPct: number;
    alreadySubmitted: boolean;
    gradedBreakdown: Array<{ questionId: string; selectedOption: string | null; correctOption: string; isCorrect: boolean }>;
  } | null>(null);
  const [expandedReviewId, setExpandedReviewId] = useState<string | null>(null);
  const [showShareCard, setShowShareCard] = useState(false);

  // Cutoff Simulator State
  const [uniId, setUniId] = useState<string>('unilag');
  const [course, setCourse] = useState<string>('Computer Science');
  const [utmeScore, setUtmeScore] = useState<number>(280);
  const [postUtmePct, setPostUtmePct] = useState<number>(74);
  const [oLevelGrades, setOLevelGrades] = useState<OLevelGrade[]>(['B2', 'B3', 'B2', 'B3', 'C4']);

  useEffect(() => {
    let mounted = true;
    apiFetch<WeeklyChallengePayload>('/api/challenges/weekly')
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch((err) => {
        if (mounted) setError(err?.message || 'Could not load this week’s challenge.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!inSprint) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          handleSubmitSprint();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inSprint]);

  const startSprint = () => {
    setAnswers({});
    setSprintIdx(0);
    setSecondsLeft((data?.durationMinutes || 10) * 60);
    setStartedAtMs(Date.now());
    setSubmitResult(null);
    setInSprint(true);
  };

  const handleSubmitSprint = async () => {
    if (submitting || !data) return;
    setSubmitting(true);
    setError(null);
    const durationSec = Math.max(5, Math.round((Date.now() - startedAtMs) / 1000));
    try {
      const res = await apiFetch<any>('/api/challenges/weekly/submit', {
        method: 'POST',
        body: JSON.stringify({ answers, durationSec }),
      });
      setInSprint(false);
      setSubmitResult({
        attemptScore: res.attemptScore,
        attemptAccuracyPct: res.attemptAccuracyPct,
        alreadySubmitted: res.alreadySubmitted,
        gradedBreakdown: res.gradedBreakdown || [],
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              reviewQuestions: res.reviewQuestions || prev.reviewQuestions,
              totalParticipants: res.totalParticipants,
              myEntry: res.myEntry,
              myRank: res.myRank,
              myPercentile: res.myPercentile,
              leaderboard: res.leaderboard,
            }
          : prev
      );
    } catch (err: any) {
      setError(err?.message || 'Could not submit your sprint.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatSecs = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  // Cutoff calculations
  const activeUni = useMemo(
    () => UNIVERSITIES.find((u) => u.id === uniId) || UNIVERSITIES[0],
    [uniId]
  );
  const cutoff = activeUni.cutoffs[course] || { merit: 75, catchment: 70 };
  const aggregate = useMemo(
    () => activeUni.computeAggregate(utmeScore, oLevelGrades, postUtmePct),
    [activeUni, utmeScore, oLevelGrades, postUtmePct]
  );
  const creditsCount = oLevelGrades.filter((g) => !['D7', 'E8', 'F9'].includes(g)).length;
  const statusLabel =
    creditsCount < 5
      ? 'Needs 5 O-Level Credits (C6 or better)'
      : aggregate >= cutoff.merit
      ? 'Above Historical Merit Band'
      : aggregate >= cutoff.catchment
      ? 'Within Catchment / ELDS Band'
      : 'Below Merit Target — Boost UTME Score';

  const utmeNeededForMerit = useMemo(() => {
    for (let u = 150; u <= 400; u += 1) {
      if (activeUni.computeAggregate(u, oLevelGrades, postUtmePct) >= cutoff.merit) {
        return u;
      }
    }
    return null;
  }, [activeUni, oLevelGrades, postUtmePct, cutoff.merit]);

  const crossUniMatrix = useMemo(() => {
    return UNIVERSITIES.map((u) => {
      const c = u.cutoffs[course] || { merit: 75, catchment: 70 };
      const agg = u.computeAggregate(utmeScore, oLevelGrades, postUtmePct);
      let reqUtme: number | null = null;
      for (let score = 150; score <= 400; score += 1) {
        if (u.computeAggregate(score, oLevelGrades, postUtmePct) >= c.merit) {
          reqUtme = score;
          break;
        }
      }
      const standing =
        creditsCount < 5
          ? 'credits_missing'
          : agg >= c.merit
          ? 'merit'
          : agg >= c.catchment
          ? 'catchment'
          : 'below';
      return {
        uni: u,
        aggregate: agg,
        merit: c.merit,
        catchment: c.catchment,
        reqUtme,
        standing,
      };
    });
  }, [course, utmeScore, oLevelGrades, postUtmePct, creditsCount]);

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              National Benchmarking &amp; Admission Planning
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Weekly Mock Challenge &amp; University Cutoff Simulator
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Test yourself against the same weekly 12-question timed sprint as other Nigerian candidates, then simulate your exact JAMB + WAEC O-Level admission aggregate across top Nigerian universities.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('challenge')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'challenge'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Trophy className="w-4 h-4" />
              Weekly Mock Challenge
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cutoff')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'cutoff'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              JAMB Cutoff Simulator
            </button>
          </div>
        </div>
      </div>

      {/* TAB A: WEEKLY NATIONAL MOCK CHALLENGE */}
      {activeTab === 'challenge' && (
        <div className="space-y-5">
          {loading ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              Loading this week’s national mock sprint...
            </div>
          ) : error ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-red-200 dark:border-red-900/50 p-6 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          ) : inSprint && data ? (
            /* Active Timed 12-Question Sprint */
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {data.weekLabel} · Closed-Book Timed Sprint
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    Question {sprintIdx + 1} of {data.questions.length} · {Object.keys(answers).length} answered
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-bold tabular-nums inline-flex items-center gap-1.5 ${
                      secondsLeft <= 60 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                    {formatSecs(secondsLeft)}
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitSprint}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {submitting ? 'Grading...' : 'Submit Sprint'}
                  </button>
                </div>
              </div>

              {(() => {
                const q = data.questions[sprintIdx];
                if (!q) return null;
                return (
                  <div className="space-y-4">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {q.subject} · {q.topic} · {q.exam}
                    </p>
                    <div className="text-base font-medium text-slate-900 dark:text-white leading-relaxed">
                      <MathFormulaText text={q.stem} />
                    </div>
                    {q.options && (
                      <div className="space-y-2.5">
                        {Object.entries(q.options).map(([letter, text]) => {
                          const picked = answers[q.id] === letter;
                          return (
                            <button
                              key={letter}
                              type="button"
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: letter }))}
                              className={`w-full min-h-[46px] px-4 py-3 rounded-xl border text-left text-sm flex items-start gap-3 transition-colors cursor-pointer ${
                                picked
                                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-slate-900 dark:text-white font-semibold'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-emerald-400'
                              }`}
                            >
                              <span className="font-bold shrink-0">{letter}.</span>
                              <span>
                                <MathFormulaText text={text} />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-3">
                      <button
                        type="button"
                        disabled={sprintIdx === 0}
                        onClick={() => setSprintIdx((i) => Math.max(0, i - 1))}
                        className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                      >
                        Previous
                      </button>
                      <div className="flex flex-wrap gap-1.5 justify-center">
                        {data.questions.map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSprintIdx(idx)}
                            className={`w-8 h-8 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                              idx === sprintIdx
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                : answers[item.id]
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (sprintIdx < data.questions.length - 1) setSprintIdx((i) => i + 1);
                          else handleSubmitSprint();
                        }}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        {sprintIdx < data.questions.length - 1 ? 'Next' : 'Finish & Submit'}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : data ? (
            /* Challenge Lobby + Standings + Post-Submit 9-Part Review */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        {data.weekLabel} · {data.questionCount} Questions · {data.durationMinutes} Minutes
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                        National Multi-Subject Readiness Sprint
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Subjects this week: {data.subjectsCovered.join(' · ')}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {data.myEntry && (
                        <button
                          type="button"
                          onClick={() => setShowShareCard(true)}
                          className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-[#0B6E4F] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Share2 className="w-4 h-4 text-[#0B6E4F] dark:text-emerald-400" />
                          Share Rank Card
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={startSprint}
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        {data.myEntry ? 'Practise Again' : 'Start Official Sprint'}
                      </button>
                    </div>
                  </div>

                  {/* Standing metrics */}
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Your Official Score</p>
                      <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {data.myEntry ? `${data.myEntry.score}/${data.myEntry.totalQuestions}` : '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">National Standing</p>
                      <p className="mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {data.myPercentile !== null ? `Top ${100 - data.myPercentile + 1}%` : 'Unranked'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Participants</p>
                      <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {data.totalParticipants}
                      </p>
                    </div>
                  </div>

                  {submitResult && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                      <div>
                        <p className="font-bold">
                          Sprint graded: {submitResult.attemptScore} / {data.questionCount} ({submitResult.attemptAccuracyPct}%)
                        </p>
                        <p className="mt-0.5">
                          {submitResult.alreadySubmitted
                            ? 'Your first official entry for this week stays locked on the leaderboard; use the 9-part review below to master every missed item.'
                            : 'Your official weekly score is now recorded on the leaderboard. Expand any question below for its full 9-part review.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Unlocked Post-Submit Full 9-Part Review */}
                {data.reviewQuestions && data.reviewQuestions.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Unlocked 9-Part Answer Review ({data.reviewQuestions.length} Questions)
                    </h4>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {data.reviewQuestions.map((q, idx) => {
                        const open = expandedReviewId === q.id;
                        const breakdown = submitResult?.gradedBreakdown.find((b) => b.questionId === q.id);
                        return (
                          <div key={q.id} className="py-3">
                            <button
                              type="button"
                              onClick={() => setExpandedReviewId(open ? null : q.id)}
                              className="w-full text-left flex items-start justify-between gap-3 cursor-pointer"
                            >
                              <div className="space-y-0.5">
                                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  Q{idx + 1} · {q.subject} · Correct: {q.correctOption}
                                  {breakdown && (
                                    <span className={breakdown.isCorrect ? ' text-emerald-700 dark:text-emerald-400' : ' text-amber-700 dark:text-amber-400'}>
                                      {' '}· You picked {breakdown.selectedOption || 'None'}
                                    </span>
                                  )}
                                </p>
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                                  <MathFormulaText text={q.stem} />
                                </p>
                              </div>
                              {open ? <ChevronUp className="w-4 h-4 shrink-0 text-slate-400" /> : <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />}
                            </button>
                            {open && (
                              <div className="mt-4">
                                <FivePartExplanation
                                  question={q}
                                  selectedOption={breakdown?.selectedOption || q.correctOption}
                                  outcome={breakdown ? (breakdown.isCorrect ? 'correct' : 'incorrect') : 'correct'}
                                  selectedExplanation={
                                    q.optionExplanations?.[breakdown?.selectedOption || q.correctOption] || null
                                  }
                                  onTryFreshQuestion={() => setExpandedReviewId(null)}
                                  hasTwin={false}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Opt-In National Leaderboard */}
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {data.weekLabel} Leaderboard
                    </h3>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    Opt-in only
                  </span>
                </div>

                {data.leaderboard.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed py-4">
                    Be the first student on the board for {data.weekLabel}! Complete the 10-minute sprint on the left to set the pace.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {data.leaderboard.map((row) => (
                      <div
                        key={`${row.rank}-${row.firstName}`}
                        className={`py-2.5 flex items-center justify-between gap-2 ${
                          row.isCurrentUser ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 text-slate-500 dark:text-slate-400 font-bold tabular-nums">
                            #{row.rank}
                          </span>
                          <span className="truncate">
                            {row.firstName} {row.isCurrentUser ? '(You)' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 tabular-nums">
                          <span>{row.score}/{row.totalQuestions}</span>
                          <span className="text-slate-500 dark:text-slate-400">{formatSecs(row.durationSec)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* TAB B: JAMB AGGREGATE & UNIVERSITY CUTOFF SIMULATOR */}
      {activeTab === 'cutoff' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200">Target University</span>
                <select
                  value={uniId}
                  onChange={(e) => setUniId(e.target.value)}
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {UNIVERSITIES.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200">Target Course</span>
                <select
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {COURSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>

            {/* UTME Score Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700 dark:text-slate-200">Projected JAMB UTME Score</span>
                <span className="text-base text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {utmeScore} / 400
                </span>
              </div>
              <input
                type="range"
                min={150}
                max={390}
                value={utmeScore}
                onChange={(e) => setUtmeScore(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            {/* Post-UTME Projection Slider (when applicable) */}
            {activeUni.usesPostUtme && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-200">Projected Post-UTME / Screening Score</span>
                  <span className="text-sm text-slate-900 dark:text-white tabular-nums">{postUtmePct}%</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={98}
                  value={postUtmePct}
                  onChange={(e) => setPostUtmePct(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            )}

            {/* 5 WAEC O-Level Subject Grades */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                5 Core WAEC / NECO O-Level Subjects (English, Maths + 3 Course Subjects)
              </p>
              <div className="grid grid-cols-5 gap-2">
                {oLevelGrades.map((grade, idx) => (
                  <label key={idx} className="block text-[11px] text-slate-500 dark:text-slate-400">
                    Subj {idx + 1}
                    <select
                      value={grade}
                      onChange={(e) => {
                        const next = [...oLevelGrades];
                        next[idx] = e.target.value as OLevelGrade;
                        setOLevelGrades(next);
                      }}
                      className="mt-1 w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>

            {COURSE_SUBJECT_COMBOS[course] && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 text-xs text-slate-700 dark:text-slate-200">
                <span className="font-bold text-slate-900 dark:text-white">JAMB Subject Combination ({course}): </span>
                {COURSE_SUBJECT_COMBOS[course]}
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Formula used: <strong>{activeUni.formulaSummary}</strong>. Cutoffs shown are realistic historical planning benchmarks; always confirm the current session’s departmental merit list on JAMB CAPS and the university portal.
            </p>
          </div>

          {/* Result Summary Card */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Simulated Admission Aggregate
              </p>
              <p className="mt-1 text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {aggregate.toFixed(2)}<span className="text-lg font-semibold text-slate-400">%</span>
              </p>
              <p
                className={`mt-1.5 text-xs font-bold ${
                  creditsCount < 5 || aggregate < cutoff.catchment
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {statusLabel}
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs tabular-nums">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">{course} Merit Benchmark</span>
                <span className="font-bold text-slate-900 dark:text-white">{cutoff.merit.toFixed(1)}%</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Catchment / ELDS Benchmark</span>
                <span className="font-bold text-slate-900 dark:text-white">{cutoff.catchment.toFixed(1)}%</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">O-Level Credits (C6 or better)</span>
                <span className={`font-bold ${creditsCount >= 5 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                  {creditsCount} / 5
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">UTME Needed for Merit</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {utmeNeededForMerit !== null ? `${utmeNeededForMerit} / 400` : 'Raise O-Level / Post-UTME'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              {creditsCount < 5
                ? `You currently have ${creditsCount}/5 O-Level credits. Nigerian universities strictly require at least 5 credits (C6 or better, including English & Mathematics) before admission can be offered on JAMB CAPS.`
                : aggregate >= cutoff.merit
                ? `You are ${(aggregate - cutoff.merit).toFixed(2)} points above the typical ${activeUni.shortName} merit benchmark for ${course}. Keep taking timed 4-subject mocks to lock in consistency.`
                : utmeNeededForMerit !== null && utmeNeededForMerit > utmeScore
                ? `Raising your UTME score by ${utmeNeededForMerit - utmeScore} marks (to ${utmeNeededForMerit}) puts you squarely in the merit range for ${course} at ${activeUni.shortName}.`
                : `Strengthening your WAEC grades and Post-UTME screening score alongside daily UTME drills will close the gap to merit admission.`}
            </div>
          </div>

          {/* 12-University Cross-Comparison Matrix */}
          <div className="lg:col-span-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  12-University Eligibility Snapshot — {course}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Comparing your {utmeScore}/400 UTME, {creditsCount}/5 O-Level credits, and {postUtmePct}% Post-UTME projection across 12 Nigerian universities. Click any row to inspect its formula.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {crossUniMatrix.filter((m) => m.standing === 'merit').length}/12 Merit Ready
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">University</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Your Aggregate</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Merit Cutoff</th>
                    <th className="py-2.5 px-3 font-semibold text-right">UTME for Merit</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 tabular-nums">
                  {crossUniMatrix.map((row) => {
                    const isSelected = row.uni.id === activeUni.id;
                    const gapMarks = row.reqUtme !== null ? Math.max(0, row.reqUtme - utmeScore) : null;
                    return (
                      <tr
                        key={row.uni.id}
                        onClick={() => setUniId(row.uni.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/35'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {row.uni.name}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {row.aggregate.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {row.merit.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                          {row.reqUtme !== null ? `${row.reqUtme}/400` : 'Raise O-Level'}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-semibold whitespace-nowrap">
                          {row.standing === 'credits_missing' ? (
                            <span className="text-red-600 dark:text-red-400">Need 5 Credits</span>
                          ) : row.standing === 'merit' ? (
                            <span className="text-emerald-700 dark:text-emerald-400">Merit Ready</span>
                          ) : row.standing === 'catchment' ? (
                            <span className="text-sky-700 dark:text-sky-400">
                              Catchment{gapMarks ? ` (+${gapMarks} for Merit)` : ''}
                            </span>
                          ) : (
                            <span className="text-amber-700 dark:text-amber-400">
                              {gapMarks ? `Need +${gapMarks} UTME` : 'Raise O-Level'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showShareCard && data?.myEntry && (
        <ShareScoreCardModal
          payload={{
            kind: 'weekly_sprint',
            studentName: 'SmartYou Candidate',
            kicker: `${data.weekLabel} · National Readiness Sprint`,
            headline: 'Weekly National Exam Sprint',
            heroScore: `${data.myEntry.score} / ${data.myEntry.totalQuestions}`,
            heroSublabel:
              data.myPercentile !== null
                ? `Top ${100 - data.myPercentile + 1}% nationally · ${data.myEntry.accuracyPct}% accuracy`
                : `${data.myEntry.accuracyPct}% accuracy · ${data.totalParticipants} candidates`,
            badgeLine: data.subjectsCovered.slice(0, 3).join(' · '),
            stats: [
              { label: 'Accuracy', value: `${data.myEntry.accuracyPct}%` },
              {
                label: 'Standing',
                value: data.myPercentile !== null ? `Top ${100 - data.myPercentile + 1}%` : 'Ranked',
              },
              { label: 'Candidates', value: String(data.totalParticipants) },
            ],
            challengePrompt: `I scored ${data.myEntry.score}/${data.myEntry.totalQuestions} (${data.myEntry.accuracyPct}%) on this week’s SmartYou National Exam Sprint — can you top my score?`,
            shareUrl: `${window.location.origin}/hub/weekly`,
            filenameSlug: `smartyou-weekly-sprint-${data.weekKey.toLowerCase()}`,
          }}
          onClose={() => setShowShareCard(false)}
        />
      )}
    </div>
  );
};
