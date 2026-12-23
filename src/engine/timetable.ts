import type { SkillRecord, SkillStateRecord } from './types';

export interface ExamCountdownItem {
  exam: 'UTME' | 'WASSCE';
  dateIso: string | null;
  daysRemaining: number | null;
  statusLabel: string;
  urgency: 'urgent' | 'upcoming' | 'planned' | 'unset' | 'passed';
}

export type StudyBlockFocus =
  | 'priority_skill'
  | 'annual_paper'
  | 'flashcards'
  | 'cbt_mock';

export interface WeeklyStudyDay {
  dayIndex: number;
  dayShort: string;
  dateLabel: string;
  dateIso: string;
  isToday: boolean;
  focusType: StudyBlockFocus;
  focusLabel: string;
  subject: string;
  title: string;
  rationale: string;
  minutes: number;
  actionSkillId: string | null;
  paperYear: number | null;
}

export interface AdaptiveTimetableResult {
  countdowns: ExamCountdownItem[];
  weekPlan: WeeklyStudyDay[];
  totalWeeklyMinutes: number;
  dailyMinutes: number;
  readinessNote: string;
}

function startOfDayUtc(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function computeExamCountdowns(
  examDates: Record<string, string> | null | undefined,
  exams: string[] | null | undefined,
  nowIso: string
): ExamCountdownItem[] {
  const now = new Date(nowIso);
  const todayUtc = startOfDayUtc(now);
  const activeExams: Array<'UTME' | 'WASSCE'> = [];
  for (const ex of exams && exams.length > 0 ? exams : ['UTME', 'WASSCE']) {
    if (ex === 'UTME' || ex === 'WASSCE') {
      if (!activeExams.includes(ex)) activeExams.push(ex);
    }
  }
  if (activeExams.length === 0) activeExams.push('UTME');

  return activeExams.map((exam) => {
    const key = exam.toLowerCase();
    const rawDate = examDates?.[key] || examDates?.[exam] || null;
    if (!rawDate || !/^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
      return {
        exam,
        dateIso: null,
        daysRemaining: null,
        statusLabel: 'Date not set',
        urgency: 'unset',
      };
    }

    const parsed = new Date(`${rawDate.slice(0, 10)}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      return {
        exam,
        dateIso: null,
        daysRemaining: null,
        statusLabel: 'Date not set',
        urgency: 'unset',
      };
    }

    const diffDays = Math.round((startOfDayUtc(parsed) - todayUtc) / 86400000);
    if (diffDays < 0) {
      return {
        exam,
        dateIso: rawDate.slice(0, 10),
        daysRemaining: diffDays,
        statusLabel: `${Math.abs(diffDays)}d ago — update date`,
        urgency: 'passed',
      };
    }
    if (diffDays === 0) {
      return {
        exam,
        dateIso: rawDate.slice(0, 10),
        daysRemaining: 0,
        statusLabel: 'Exam day today',
        urgency: 'urgent',
      };
    }
    if (diffDays <= 30) {
      return {
        exam,
        dateIso: rawDate.slice(0, 10),
        daysRemaining: diffDays,
        statusLabel: `${diffDays} day${diffDays === 1 ? '' : 's'} left · Final sprint`,
        urgency: 'urgent',
      };
    }
    if (diffDays <= 90) {
      const weeks = Math.floor(diffDays / 7);
      return {
        exam,
        dateIso: rawDate.slice(0, 10),
        daysRemaining: diffDays,
        statusLabel: `${diffDays} days left (${weeks} wks)`,
        urgency: 'upcoming',
      };
    }
    const weeks = Math.floor(diffDays / 7);
    return {
      exam,
      dateIso: rawDate.slice(0, 10),
      daysRemaining: diffDays,
      statusLabel: `${diffDays} days left (${weeks} wks)`,
      urgency: 'planned',
    };
  });
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function generateWeeklyStudyTimetable(input: {
  exams: string[];
  examDates?: Record<string, string> | null;
  subjects: string[];
  dailyMinutes: number;
  skillStates: SkillStateRecord[];
  skills: SkillRecord[];
  dueFlashcardsCount: number;
  nowIso: string;
}): AdaptiveTimetableResult {
  const dailyMinutes = Math.min(90, Math.max(15, Number(input.dailyMinutes) || 20));
  const subjects =
    input.subjects && input.subjects.length > 0
      ? input.subjects
      : ['Use of English', 'Mathematics', 'Physics', 'Chemistry'];

  const countdowns = computeExamCountdowns(input.examDates, input.exams, input.nowIso);

  const stateBySkill = new Map(input.skillStates.map((s) => [s.skillId, s]));
  const studentSkills = input.skills.filter((sk) => subjects.includes(sk.subject));
  const candidateSkills = studentSkills.length > 0 ? studentSkills : input.skills;

  const rankWeight = (skillId: string): number => {
    const st = stateBySkill.get(skillId);
    if (!st) return 2; // unassessed
    if (st.status === 'priority') return 0;
    if (st.status === 'developing') return 1;
    if (st.status === 'still_to_check') return 2;
    if (st.status === 'strong') return 3;
    return 4; // mastered
  };

  const orderedSkills = [...candidateSkills].sort((a, b) => {
    const wDiff = rankWeight(a.id) - rankWeight(b.id);
    if (wDiff !== 0) return wDiff;
    const aIdx = subjects.indexOf(a.subject);
    const bIdx = subjects.indexOf(b.subject);
    return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
  });

  let skillCursor = 0;
  const nextSkill = (): SkillRecord | null => {
    if (orderedSkills.length === 0) return null;
    const picked = orderedSkills[skillCursor % orderedSkills.length];
    skillCursor += 1;
    return picked;
  };
  const pickSubject = (idx: number): string => subjects[idx % subjects.length];

  const now = new Date(input.nowIso);
  const startUtc = startOfDayUtc(now);
  const nearestUrgent = countdowns.find((c) => c.urgency === 'urgent');
  const recentPaperYears = [2026, 2025, 2024, 2023];

  const weekPlan: WeeklyStudyDay[] = [];

  for (let i = 0; i < 7; i += 1) {
    const dayDate = new Date(startUtc + i * 86400000);
    const dayShort = i === 0 ? 'Today' : DAY_NAMES[dayDate.getUTCDay()];
    const dateLabel = `${MONTH_NAMES[dayDate.getUTCMonth()]} ${dayDate.getUTCDate()}`;
    const dateIso = dayDate.toISOString().slice(0, 10);
    const isToday = i === 0;

    if (i === 5) {
      // Day 6: Full Timed CBT Mock + Pacing Audit
      const mockMins = Math.max(dailyMinutes, nearestUrgent ? 45 : 30);
      weekPlan.push({
        dayIndex: i,
        dayShort,
        dateLabel,
        dateIso,
        isToday,
        focusType: 'cbt_mock',
        focusLabel: 'Timed CBT Mock',
        subject: subjects.slice(0, 4).join(' · '),
        title: `Timed ${input.exams.includes('UTME') ? 'UTME' : 'WASSCE'} Mock + Pacing Audit`,
        rationale:
          nearestUrgent
            ? `Final-sprint exam pacing drill (${nearestUrgent.daysRemaining}d to ${nearestUrgent.exam}).`
            : 'Build real exam stamina and spot slow topics before test week.',
        minutes: mockMins,
        actionSkillId: null,
        paperYear: null,
      });
    } else if (i === 6 || (i === 3 && input.dueFlashcardsCount >= 4)) {
      // Spaced Recall & Mistake Notebook consolidation
      const subj = pickSubject(i);
      weekPlan.push({
        dayIndex: i,
        dayShort,
        dateLabel,
        dateIso,
        isToday,
        focusType: 'flashcards',
        focusLabel: 'Spaced Recall',
        subject: subj,
        title:
          input.dueFlashcardsCount > 0
            ? `Clear ${input.dueFlashcardsCount} due flashcard${input.dueFlashcardsCount === 1 ? '' : 's'} + Mistake Notebook`
            : 'Mistake Notebook & Spaced Flashcard Review',
        rationale:
          'Delayed recall across separate days locks in true exam mastery instead of short-term cramming.',
        minutes: dailyMinutes,
        actionSkillId: null,
        paperYear: null,
      });
    } else if (i === 1 || i === 4) {
      // Syllabus-Aligned Original Practice Edition (or licensed paper if imported)
      const subj = pickSubject(i);
      const year = recentPaperYears[i % recentPaperYears.length];
      weekPlan.push({
        dayIndex: i,
        dayShort,
        dateLabel,
        dateIso,
        isToday,
        focusType: 'annual_paper',
        focusLabel: `Practice Edition #${year}`,
        subject: subj,
        title: `${subj} · Practice Edition #${year} (Study + CBT Check)`,
        rationale: `Practise syllabus-aligned objective and Paper 2/3 style questions for ${subj}.`,
        minutes: dailyMinutes,
        actionSkillId: null,
        paperYear: year,
      });
    } else {
      // Priority / Developing Skill Focus — strictly scoped to student's enrolled subjects in ranked order
      const sk = nextSkill();
      const st = sk ? stateBySkill.get(sk.id) : undefined;
      const reason =
        st?.status === 'priority'
          ? st.priorityReason || 'Flagged as your top priority error pattern.'
          : st?.status === 'developing'
            ? 'Needs fresh unaided questions across separate days to reach mastery.'
            : 'Untested syllabus topic — check early to expose hidden gaps.';
      weekPlan.push({
        dayIndex: i,
        dayShort,
        dateLabel,
        dateIso,
        isToday,
        focusType: 'priority_skill',
        focusLabel: st?.status === 'priority' ? 'Priority Fix' : 'Skill Drill',
        subject: sk?.subject || pickSubject(i),
        title: sk ? `${sk.topic}: ${sk.name}` : `${pickSubject(i)} Targeted Drill`,
        rationale: reason,
        minutes: dailyMinutes,
        actionSkillId: sk?.id || null,
        paperYear: null,
      });
    }
  }

  const totalWeeklyMinutes = weekPlan.reduce((sum, d) => sum + d.minutes, 0);
  const enrolledSkillIdSet = new Set(candidateSkills.map((s) => s.id));
  const priorityCount = input.skillStates.filter(
    (s) => s.status === 'priority' && enrolledSkillIdSet.has(s.skillId)
  ).length;

  let readinessNote = `Balanced ${totalWeeklyMinutes}-minute week across ${subjects.length} subjects (${dailyMinutes} min/day baseline + weekend CBT mock).`;
  if (nearestUrgent) {
    readinessNote = `${nearestUrgent.exam} is ${nearestUrgent.daysRemaining} day${nearestUrgent.daysRemaining === 1 ? '' : 's'} away — prioritising high-yield error fixes, syllabus practice editions, and timed CBT pacing.`;
  } else if (priorityCount > 0) {
    readinessNote = `${priorityCount} priority weak skill${priorityCount === 1 ? '' : 's'} placed first this week alongside syllabus practice editions and spaced recall.`;
  }

  return {
    countdowns,
    weekPlan,
    totalWeeklyMinutes,
    dailyMinutes,
    readinessNote,
  };
}
