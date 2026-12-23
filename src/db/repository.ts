import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assignments,
  attempts,
  classroomMembers,
  classrooms,
  flashcards,
  helpEffectiveness,
  itemStats,
  mockSessions,
  questions,
  skills,
  skillState,
  studentProfiles,
  syncLog,
  users,
} from './schema.ts';
import { ALL_SEED_QUESTIONS, CURATED_FLASHCARDS, SEED_SKILLS } from '../data/seedAll.ts';
import { evaluateSkillState } from '../engine/adaptive.ts';
import { hashPassword } from '../middleware/auth.ts';
import type { AttemptRecord, HelpType, QuestionRecord } from '../engine/types.ts';

let seedPromise: Promise<void> | null = null;
let publishedQuestionsCache: QuestionRecord[] | null = null;
let allQuestionsAdminCache: QuestionRecord[] | null = null;

export function invalidateQuestionsCache(): void {
  publishedQuestionsCache = null;
  allQuestionsAdminCache = null;
}

/**
 * Lazily seeds skills, 46 verified questions, 1 draft past-question governance example,
 * and Amina + Chidi reproducible proof accounts on first request (no eager startup probe!).
 */
export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Database seed failed:', err);
      throw new Error('Failed to initialise curriculum content.', { cause: err });
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  // 1. Batch-upsert all skills (keeping canonical topic labels aligned)
  await db
    .insert(skills)
    .values(
      SEED_SKILLS.map((s) => ({
        id: s.id,
        subject: s.subject,
        topic: s.topic,
        name: s.name,
        prerequisiteSkillId: s.prerequisiteSkillId,
        syllabusRef: s.syllabusRef,
        description: s.description,
      }))
    )
    .onConflictDoUpdate({
      target: skills.id,
      set: {
        topic: sql`excluded.topic`,
        name: sql`excluded.name`,
        syllabusRef: sql`excluded.syllabus_ref`,
        description: sql`excluded.description`,
      },
    });

  // 2. Fast-path check: sync verified questions when DB has fewer rows than seed bank,
  // legacy option suffixes remain, or legacy split topic labels need cleanup
  const [countRow] = await db
    .select({
      cnt: sql<number>`count(*)::int`,
      legacySuffixCnt: sql<number>`count(*) FILTER (WHERE options::text ~ '\\([1-9]\\)"')::int`,
      legacyTopicCnt: sql<number>`count(*) FILTER (WHERE topic IN ('Calculus: Differentiation & Integration', 'Double Entry & Trial Balance', 'Human Physiology & Homeostasis', 'Organic Chemistry & Electrolysis'))::int`,
      legacyCheckLabelCnt: sql<number>`count(*) FILTER (WHERE stem ~* 'check #[0-9]+')::int`,
    })
    .from(questions);
  const existingCount = Number(countRow?.cnt || 0);
  const legacySuffixCount = Number(countRow?.legacySuffixCnt || 0);
  const legacyTopicCount = Number(countRow?.legacyTopicCnt || 0);
  const legacyCheckLabelCount = Number(countRow?.legacyCheckLabelCnt || 0);

  if (
    existingCount < ALL_SEED_QUESTIONS.length ||
    legacySuffixCount > 0 ||
    legacyTopicCount > 0 ||
    legacyCheckLabelCount > 0
  ) {
    const CHUNK_SIZE = 400;
    for (let i = 0; i < ALL_SEED_QUESTIONS.length; i += CHUNK_SIZE) {
      const chunk = ALL_SEED_QUESTIONS.slice(i, i + CHUNK_SIZE);
      await db
        .insert(questions)
        .values(
          chunk.map((q) => ({
            id: q.id,
            subject: q.subject,
            topic: q.topic,
            skillId: q.skillId,
            exam: q.exam,
            format: q.format,
            difficulty: q.difficulty,
            stem: q.stem,
            options: q.options,
            correctOption: q.correctOption,
            optionExplanations: q.optionExplanations,
            workedSolution: q.workedSolution,
            alternativeMethods: q.alternativeMethods || [],
            plainEnglish: q.plainEnglish,
            cue: q.cue,
            analogy: q.analogy,
            diagramNote: q.diagramNote,
            markingScheme: q.markingScheme,
            twinQuestionId: q.twinQuestionId,
            sourceType: q.sourceType,
            year: q.year,
            paper: q.paper,
            questionNo: q.questionNo,
            rightsStatus: q.rightsStatus,
            verifiedBy: q.verifiedBy,
            secondReviewer: q.secondReviewer,
            verifiedAt: q.verifiedAt ? new Date(q.verifiedAt) : new Date(),
            syllabusRef: q.syllabusRef,
            status: q.status,
          }))
        )
        .onConflictDoUpdate({
          target: questions.id,
          set: {
            skillId: sql`excluded.skill_id`,
            topic: sql`excluded.topic`,
            stem: sql`excluded.stem`,
            options: sql`excluded.options`,
            correctOption: sql`excluded.correct_option`,
            optionExplanations: sql`excluded.option_explanations`,
            workedSolution: sql`excluded.worked_solution`,
            alternativeMethods: sql`excluded.alternative_methods`,
            plainEnglish: sql`excluded.plain_english`,
            cue: sql`excluded.cue`,
            analogy: sql`excluded.analogy`,
            diagramNote: sql`excluded.diagram_note`,
            markingScheme: sql`excluded.marking_scheme`,
            syllabusRef: sql`excluded.syllabus_ref`,
          },
        });
    }
    invalidateQuestionsCache();
  }

  // 3. Seed 1 unpublished licensed past question sample WITHOUT rights_status to demonstrate governance gate
  await db
    .insert(questions)
    .values({
      id: 'q_draft_past_sample',
      subject: 'Physics',
      topic: 'Kinematics',
      skillId: 'phy_kinematics_distance',
      exam: 'UTME',
      format: 'utme_objective',
      difficulty: 2,
      stem: '[Pending Rights Clearance] A body starts from rest and accelerates uniformly at 3 m/s² for 4 s. Calculate the distance covered.',
      options: { A: '12 m', B: '24 m', C: '48 m', D: '6 m' },
      correctOption: 'B',
      optionExplanations: {
        A: {
          option: 'A',
          label: '12 m',
          represents: 'Found final velocity v = at = 12 m/s instead of distance.',
          whatRight: 'You multiplied a × t cleanly.',
          whereBroke: 'Distance needs s = ½at² = ½(3)(16) = 24 m.',
          misconceptionId: 'phy_kin_stopped_at_accel',
          misconceptionLabel: 'Computed velocity instead of distance',
        },
        B: {
          option: 'B',
          label: '24 m',
          represents: 's = ½at² = ½(3)(4²) = 24 m.',
          whatRight: 'Squared t and applied ½.',
          whereBroke: 'None.',
          misconceptionId: null,
          misconceptionLabel: null,
        },
        C: {
          option: 'C',
          label: '48 m',
          represents: 'Used at² without the ½ factor.',
          whatRight: 'Squared t cleanly.',
          whereBroke: 'Forgot ½ in s = ½at².',
          misconceptionId: 'phy_kin_used_vt_constant_speed',
          misconceptionLabel: 'Omitted ½ factor in ½at²',
        },
        D: {
          option: 'D',
          label: '6 m',
          represents: 'Used ½at = ½(3)(4) without squaring t.',
          whatRight: 'Included ½.',
          whereBroke: 'Forgot to square t.',
          misconceptionId: 'phy_kin_forgot_square_t',
          misconceptionLabel: 'Forgot to square t in s = ½at²',
        },
      },
      workedSolution: 's = ut + ½at² = 0 + ½(3)(4²) = ½(3)(16) = 24 m.',
      plainEnglish: 'Always square the time before multiplying by half the acceleration.',
      cue: 'Given u = 0, a, t → use s = ½at².',
      analogy: 'A danfo building speed covers 4 times as much ground in 2 seconds as in 1 second because time is squared.',
      diagramNote: 's = ½ × 3 × 16 = 24 m',
      markingScheme: null,
      twinQuestionId: 'q_phy_kin_1',
      sourceType: 'licensed_past_question',
      year: 2022,
      paper: 'UTME Physics Paper I',
      questionNo: 14,
      rightsStatus: null, // Intentionally blank -> cannot publish until filled!
      verifiedBy: 'Engr. T. Okafor',
      secondReviewer: null,
      verifiedAt: null,
      syllabusRef: 'JAMB-PHY-MECH-03',
      status: 'draft',
    })
    .onConflictDoNothing({ target: questions.id });

  // 4. Seed reproducible proof students: Amina (picks C: v*t) & Chidi (picks D: forgot to square t)
  await seedProofStudent({
    uid: 'demo-amina-001',
    email: 'amina@smartyou.ng',
    firstName: 'Amina',
    selectedOption: 'C',
    misconceptionId: 'phy_kin_used_vt_constant_speed',
    cardFront: 'Why does s = v × t over-count distance when a car accelerates from rest?',
    cardBack: 'Because the car only reaches top speed v at the very end. Use average speed ½(u + v) × t.',
    cardExample: 'From rest to 20 m/s in 5 s: s = ½(0 + 20)(5) = 50 m (NOT 20 × 5 = 100 m).',
  });

  await seedProofStudent({
    uid: 'demo-chidi-002',
    email: 'chidi@smartyou.ng',
    firstName: 'Chidi',
    selectedOption: 'D',
    misconceptionId: 'phy_kin_forgot_square_t',
    cardFront: 'In s = ut + ½at², what happens if you forget to square time t?',
    cardBack: 'You calculate ½at (half the velocity) instead of distance. Always square t first!',
    cardExample: 'a = 4 m/s², t = 5 s: s = ½(4)(5²) = 2 × 25 = 50 m (NOT ½ × 4 × 5 = 10 m).',
  });

  // 5. Seed demo Teacher / School Admin account for Content Integrity & Theory Marking Queue
  const existingTeacher = await db
    .select()
    .from(users)
    .where(eq(users.email, 'teacher@smartyou.ng'))
    .limit(1);
  if (existingTeacher.length === 0) {
    const [teacher] = await db
      .insert(users)
      .values({
        uid: 'demo-teacher-001',
        email: 'teacher@smartyou.ng',
        passwordHash: hashPassword('SmartYou2026!'),
        firstName: 'Mrs. Adeyemi',
        role: 'teacher',
      })
      .onConflictDoNothing({ target: users.email })
      .returning();

    if (teacher) {
      await db
        .insert(studentProfiles)
        .values({
          userId: teacher.id,
          exams: ['UTME', 'WASSCE'],
          subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry', 'Biology'],
          utmeTarget: 320,
          timezone: 'Africa/Lagos',
          dailyMinutes: 20,
          onboardingCompleted: true,
          diagnosticStatus: 'completed',
        })
        .onConflictDoNothing({ target: studentProfiles.userId });
    }
  }

  // 6. Seed 1 flagged WASSCE Theory script for Amina so teachers have a real script in the Marking Queue
  const [aminaRow] = await db
    .select()
    .from(users)
    .where(eq(users.email, 'amina@smartyou.ng'))
    .limit(1);
  if (aminaRow) {
    const yesterdayTheory = new Date(Date.now() - 23 * 3600 * 1000);
    await db
      .insert(attempts)
      .values({
        userId: aminaRow.id,
        questionId: 'q_math_quad_theory_1',
        skillId: 'math_quadratic_roots',
        selectedOption: null,
        writtenWork:
          'Divided by 2: x² - (5/2)x = 3/2. Completed the square: (x - 5/4)² = 3/2 + 25/16 = 49/16. Taking square root: x - 5/4 = ±7/4, so x = 3 or x = -0.5.',
        misconceptionId: 'theory_missing_step',
        outcome: 'incorrect',
        marksEarned: 2,
        marksTotal: 3,
        teacherReviewFlag: true,
        hintsUsed: 0,
        helpType: 'worked_steps',
        isNewQuestion: true,
        attemptMode: 'independent',
        sessionType: 'guided',
        timeSpentMs: 42000,
        idempotencyKey: 'seed-demo-amina-wassce-theory-flagged-1',
        attemptedAt: yesterdayTheory,
      })
      .onConflictDoNothing({ target: attempts.idempotencyKey });
  }

  // 7. Seed default school classroom (SS3 Science A, join code SS3SCI) for Mrs. Adeyemi with Amina & Chidi + 1 assignment
  const [teacherRow] = await db
    .select()
    .from(users)
    .where(eq(users.email, 'teacher@smartyou.ng'))
    .limit(1);
  if (teacherRow) {
    await db
      .insert(classrooms)
      .values({
        teacherId: teacherRow.id,
        name: 'SS3 Science A',
        subject: 'Physics',
        joinCode: 'SS3SCI',
      })
      .onConflictDoNothing({ target: classrooms.joinCode });

    const [defaultClass] = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.joinCode, 'SS3SCI'))
      .limit(1);

    if (defaultClass) {
      const demoStudents = await db
        .select()
        .from(users)
        .where(inArray(users.email, ['amina@smartyou.ng', 'chidi@smartyou.ng']));
      for (const st of demoStudents) {
        await db
          .insert(classroomMembers)
          .values({
            classroomId: defaultClass.id,
            studentId: st.id,
          })
          .onConflictDoNothing({
            target: [classroomMembers.classroomId, classroomMembers.studentId],
          });
      }

      const existingAssignments = await db
        .select()
        .from(assignments)
        .where(eq(assignments.classroomId, defaultClass.id))
        .limit(1);
      if (existingAssignments.length === 0) {
        await db.insert(assignments).values({
          classroomId: defaultClass.id,
          teacherId: teacherRow.id,
          title: 'Kinematics: 15-min Average Speed & t² Mastery Drill',
          subject: 'Physics',
          skillId: 'phy_kinematics_distance',
          targetQuestions: 5,
          dueDate: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
        });
      }
    }
  }
}

async function seedProofStudent(cfg: {
  uid: string;
  email: string;
  firstName: string;
  selectedOption: 'C' | 'D';
  misconceptionId: string;
  cardFront: string;
  cardBack: string;
  cardExample: string;
}) {
  const existing = await db.select().from(users).where(eq(users.email, cfg.email)).limit(1);
  if (existing.length > 0) return;

  const [user] = await db
    .insert(users)
    .values({
      uid: cfg.uid,
      email: cfg.email,
      passwordHash: hashPassword('SmartYou2026!'),
      firstName: cfg.firstName,
      role: 'student',
    })
    .onConflictDoNothing({ target: users.email })
    .returning();

  if (!user) return;

  await db
    .insert(studentProfiles)
    .values({
      userId: user.id,
      exams: ['UTME', 'WASSCE'],
      subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
      utmeTarget: 310,
      wassceTargets: {
        'Use of English': 'B3',
        Mathematics: 'B2',
        Physics: 'B3',
        Chemistry: 'C4',
      },
      examDates: { utme: '2027-04-24', wassce: '2027-05-18' },
      timezone: 'Africa/Lagos',
      dailyMinutes: 20,
      onboardingCompleted: true,
      diagnosticStatus: 'completed',
    })
    .onConflictDoNothing({ target: studentProfiles.userId });

  const yesterday = new Date(Date.now() - 24 * 3600 * 1000);
  const yesterdayLater = new Date(yesterday.getTime() + 4 * 60 * 1000);

  // Two saved Physics kinematics attempts with the exact same score (0/2) but different error patterns!
  await db
    .insert(attempts)
    .values([
      {
        userId: user.id,
        questionId: 'q_phy_kin_1',
        skillId: 'phy_kinematics_distance',
        selectedOption: cfg.selectedOption,
        misconceptionId: cfg.misconceptionId,
        outcome: 'incorrect',
        hintsUsed: 0,
        helpType: 'worked_steps',
        isNewQuestion: true,
        attemptMode: 'independent',
        sessionType: 'guided',
        timeSpentMs: 18400,
        idempotencyKey: `seed-${cfg.uid}-kin1`,
        attemptedAt: yesterday,
      },
      {
        userId: user.id,
        questionId: 'q_phy_kin_2',
        skillId: 'phy_kinematics_distance',
        selectedOption: cfg.selectedOption,
        misconceptionId: cfg.misconceptionId,
        outcome: 'incorrect',
        hintsUsed: 0,
        helpType: 'everyday_analogy',
        isNewQuestion: true,
        attemptMode: 'independent',
        sessionType: 'guided',
        timeSpentMs: 16200,
        idempotencyKey: `seed-${cfg.uid}-kin2`,
        attemptedAt: yesterdayLater,
      },
      {
        userId: user.id,
        questionId: 'q_eng_concord_1',
        skillId: 'eng_concord_proximity',
        selectedOption: 'B',
        misconceptionId: null,
        outcome: 'correct',
        hintsUsed: 0,
        helpType: 'worked_steps',
        isNewQuestion: true,
        attemptMode: 'independent',
        sessionType: 'guided',
        timeSpentMs: 11200,
        idempotencyKey: `seed-${cfg.uid}-eng1`,
        attemptedAt: new Date(yesterdayLater.getTime() + 2 * 60 * 1000),
      },
    ])
    .onConflictDoNothing({ target: attempts.idempotencyKey });

  await db
    .insert(flashcards)
    .values({
      userId: user.id,
      misconceptionId: cfg.misconceptionId,
      subject: 'Physics',
      skillId: 'phy_kinematics_distance',
      front: cfg.cardFront,
      back: cfg.cardBack,
      example: cfg.cardExample,
      source: 'mistake',
      intervalDays: 1,
      repetitions: 0,
      dueAt: new Date(Date.now() - 3600 * 1000), // Due right now!
    })
    .onConflictDoNothing({ target: [flashcards.userId, flashcards.misconceptionId] });

  await recomputeUserSkillState(user.id, 'phy_kinematics_distance', 'Africa/Lagos');
  await recomputeUserSkillState(user.id, 'eng_concord_proximity', 'Africa/Lagos');
}

export async function recomputeUserSkillState(
  userId: number,
  skillId: string,
  timezone = 'Africa/Lagos'
) {
  try {
    const userSkillAttempts = await db
      .select()
      .from(attempts)
      .where(and(eq(attempts.userId, userId), eq(attempts.skillId, skillId)));

    const helpRows = await db
      .select()
      .from(helpEffectiveness)
      .where(and(eq(helpEffectiveness.userId, userId), eq(helpEffectiveness.skillId, skillId)));

    const mappedAttempts: AttemptRecord[] = userSkillAttempts.map((a) => ({
      id: a.id,
      userId: a.userId,
      questionId: a.questionId,
      skillId: a.skillId,
      selectedOption: a.selectedOption,
      writtenWork: a.writtenWork,
      misconceptionId: a.misconceptionId,
      outcome: a.outcome as AttemptRecord['outcome'],
      marksEarned: a.marksEarned,
      marksTotal: a.marksTotal,
      teacherReviewFlag: a.teacherReviewFlag,
      selfExplanation: a.selfExplanation,
      hintsUsed: a.hintsUsed,
      helpType: a.helpType as HelpType,
      isNewQuestion: a.isNewQuestion,
      attemptMode: a.attemptMode as AttemptRecord['attemptMode'],
      sessionType: a.sessionType as AttemptRecord['sessionType'],
      timeSpentMs: a.timeSpentMs,
      idempotencyKey: a.idempotencyKey,
      attemptedAt: a.attemptedAt.toISOString(),
    }));

    const evaluated = evaluateSkillState(
      skillId,
      mappedAttempts,
      helpRows.map((h) => ({
        skillId: h.skillId,
        helpType: h.helpType as HelpType,
        usesCount: h.usesCount,
        followedByIndependentSuccessCount: h.followedByIndependentSuccessCount,
      })),
      timezone
    );

    await db
      .insert(skillState)
      .values({
        userId,
        skillId,
        status: evaluated.status,
        priorityReason: evaluated.priorityReason,
        errorPatternCounts: evaluated.errorPatternCounts,
        unaidedCorrectQuestionIds: evaluated.unaidedCorrectQuestionIds,
        unaidedCorrectDays: evaluated.unaidedCorrectDays,
        firstUnaidedCorrectAt: evaluated.firstUnaidedCorrectAt
          ? new Date(evaluated.firstUnaidedCorrectAt)
          : null,
        masteredAt: evaluated.masteredAt ? new Date(evaluated.masteredAt) : null,
        recommendedHelpType: evaluated.recommendedHelpType,
        prerequisiteNeeded: evaluated.prerequisiteNeeded,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [skillState.userId, skillState.skillId],
        set: {
          status: evaluated.status,
          priorityReason: evaluated.priorityReason,
          errorPatternCounts: evaluated.errorPatternCounts,
          unaidedCorrectQuestionIds: evaluated.unaidedCorrectQuestionIds,
          unaidedCorrectDays: evaluated.unaidedCorrectDays,
          firstUnaidedCorrectAt: evaluated.firstUnaidedCorrectAt
            ? new Date(evaluated.firstUnaidedCorrectAt)
            : null,
          masteredAt: evaluated.masteredAt ? new Date(evaluated.masteredAt) : null,
          recommendedHelpType: evaluated.recommendedHelpType,
          prerequisiteNeeded: evaluated.prerequisiteNeeded,
          updatedAt: new Date(),
        },
      });

    return evaluated;
  } catch (error) {
    console.error('Failed to recompute skill state:', error);
    throw new Error('Could not update skill mastery state.', { cause: error });
  }
}

export async function recordHelpOutcome(
  userId: number,
  skillId: string,
  helpType: HelpType,
  isIndependentSuccess: boolean
) {
  try {
    const [existing] = await db
      .select()
      .from(helpEffectiveness)
      .where(
        and(
          eq(helpEffectiveness.userId, userId),
          eq(helpEffectiveness.skillId, skillId),
          eq(helpEffectiveness.helpType, helpType)
        )
      )
      .limit(1);

    if (!existing) {
      await db.insert(helpEffectiveness).values({
        userId,
        skillId,
        helpType,
        usesCount: 1,
        followedByIndependentSuccessCount: isIndependentSuccess ? 1 : 0,
      });
    } else {
      await db
        .update(helpEffectiveness)
        .set({
          usesCount: existing.usesCount + 1,
          followedByIndependentSuccessCount:
            existing.followedByIndependentSuccessCount + (isIndependentSuccess ? 1 : 0),
          updatedAt: new Date(),
        })
        .where(eq(helpEffectiveness.id, existing.id));
    }
  } catch (error) {
    console.error('Failed to update help effectiveness:', error);
  }
}

export async function updateItemCalibrationStats(
  questionId: string,
  selectedOption: string | null,
  isCorrect: boolean,
  timeSpentMs: number
) {
  try {
    const [existing] = await db
      .select()
      .from(itemStats)
      .where(eq(itemStats.questionId, questionId))
      .limit(1);

    const dist: Record<string, number> = { ...(existing?.optionDistribution || {}) };
    if (selectedOption) {
      dist[selectedOption] = (dist[selectedOption] || 0) + 1;
    }
    const times = [...(existing?.timesMs || []), Math.max(0, timeSpentMs)].slice(-200);
    const sorted = [...times].sort((a, b) => a - b);
    const medianTimeMs = sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)] : 0;

    if (!existing) {
      await db.insert(itemStats).values({
        questionId,
        attemptsCount: 1,
        correctCount: isCorrect ? 1 : 0,
        optionDistribution: dist,
        timesMs: times,
        medianTimeMs,
        updatedAt: new Date(),
      });
    } else {
      await db
        .update(itemStats)
        .set({
          attemptsCount: existing.attemptsCount + 1,
          correctCount: existing.correctCount + (isCorrect ? 1 : 0),
          optionDistribution: dist,
          timesMs: times,
          medianTimeMs,
          updatedAt: new Date(),
        })
        .where(eq(itemStats.questionId, questionId));
    }
  } catch (error) {
    console.error('Failed to update item stats:', error);
  }
}

export async function seedCuratedFlashcardsForUser(userId: number, subjects: string[]) {
  try {
    const relevant = CURATED_FLASHCARDS.filter((c) => subjects.includes(c.subject));
    if (relevant.length === 0) return;
    await db
      .insert(flashcards)
      .values(
        relevant.map((card) => ({
          userId,
          misconceptionId: card.misconceptionId,
          subject: card.subject,
          skillId: card.skillId,
          front: card.front,
          back: card.back,
          example: card.example,
          source: 'curated',
          intervalDays: 1,
          repetitions: 0,
          dueAt: new Date(),
        }))
      )
      .onConflictDoNothing({ target: [flashcards.userId, flashcards.misconceptionId] });
  } catch (error) {
    console.error('Curated flashcard seed error:', error);
  }
}

export async function listPublishedQuestions(): Promise<QuestionRecord[]> {
  if (publishedQuestionsCache) {
    return publishedQuestionsCache;
  }
  try {
    const rows = await db
      .select()
      .from(questions)
      .where(eq(questions.status, 'published'));
    publishedQuestionsCache = rows.map(mapQuestionRow);
    return publishedQuestionsCache;
  } catch (error) {
    console.error('Failed to fetch published questions:', error);
    throw new Error('Could not load published questions.', { cause: error });
  }
}

export async function listAllQuestionsAdmin(): Promise<QuestionRecord[]> {
  if (allQuestionsAdminCache) {
    return allQuestionsAdminCache;
  }
  try {
    const rows = await db.select().from(questions).orderBy(desc(questions.createdAt));
    allQuestionsAdminCache = rows.map(mapQuestionRow);
    return allQuestionsAdminCache;
  } catch (error) {
    console.error('Failed to fetch admin questions:', error);
    throw new Error('Could not load question bank.', { cause: error });
  }
}

function extractLinkedPassage(row: typeof questions.$inferSelect): {
  passageTitle: string | null;
  passageText: string | null;
} {
  if (row.subject !== 'Use of English' && row.skillId !== 'eng_summary_comprehension') {
    return { passageTitle: null, passageText: null };
  }
  const stem = row.stem || '';
  // Match structured comprehension/summary stems: `Passage [1.2]: "..." ...` or `Read this short WASSCE passage excerpt: "..." ...`
  const passageMatch = stem.match(
    /(?:Passage\s*\[([^\]]+)\]|Read this short WASSCE passage excerpt):\s*[“"]([^”"]{40,})[”"]/i
  );
  if (passageMatch) {
    const ref = passageMatch[1] ? `Passage ${passageMatch[1]}` : 'WASSCE Comprehension Excerpt';
    return {
      passageTitle: `${row.topic} · ${ref}`,
      passageText: passageMatch[2].trim(),
    };
  }
  return { passageTitle: null, passageText: null };
}

export function mapQuestionRow(row: typeof questions.$inferSelect): QuestionRecord {
  const { passageTitle, passageText } = extractLinkedPassage(row);
  return {
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    skillId: row.skillId,
    exam: row.exam as QuestionRecord['exam'],
    format: row.format as QuestionRecord['format'],
    difficulty: row.difficulty as 1 | 2 | 3,
    stem: row.stem,
    passageTitle,
    passageText,
    options: row.options,
    correctOption: row.correctOption,
    optionExplanations: row.optionExplanations,
    workedSolution: row.workedSolution,
    alternativeMethods: row.alternativeMethods || [],
    plainEnglish: row.plainEnglish,
    cue: row.cue,
    analogy: row.analogy,
    diagramNote: row.diagramNote,
    markingScheme: row.markingScheme,
    twinQuestionId: row.twinQuestionId,
    sourceType: row.sourceType as QuestionRecord['sourceType'],
    completenessStatus:
      (row.completenessStatus as QuestionRecord['completenessStatus']) ||
      (row.sourceType === 'licensed_past_question' ? 'year_collection' : 'original_practice'),
    keyAuthority:
      (row.keyAuthority as QuestionRecord['keyAuthority']) ||
      (row.sourceType === 'licensed_past_question'
        ? 'publisher_key'
        : 'smartyou_verified_solution'),
    sourceReference: row.sourceReference ?? null,
    candidateType: (row.candidateType as QuestionRecord['candidateType']) || 'all',
    examSession: row.examSession ?? null,
    conflictStatus: (row.conflictStatus as QuestionRecord['conflictStatus']) || 'verified',
    conflictNote: row.conflictNote ?? null,
    memoryTrick: row.memoryTrick ?? null,
    keyTakeaway: row.keyTakeaway ?? null,
    watchOutAction: row.watchOutAction ?? null,
    year: row.year,
    paper: row.paper,
    questionNo: row.questionNo,
    rightsStatus: row.rightsStatus,
    verifiedBy: row.verifiedBy,
    secondReviewer: row.secondReviewer,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    syllabusRef: row.syllabusRef,
    status: row.status as QuestionRecord['status'],
  };
}

export async function getUserSyncedKeys(userId: number, keys: string[]): Promise<Set<string>> {
  if (keys.length === 0) return new Set();
  const rows = await db
    .select({ idempotencyKey: syncLog.idempotencyKey })
    .from(syncLog)
    .where(and(eq(syncLog.userId, userId), inArray(syncLog.idempotencyKey, keys)));
  return new Set(rows.map((r) => r.idempotencyKey));
}

export async function getUserMocks(userId: number) {
  return db
    .select()
    .from(mockSessions)
    .where(eq(mockSessions.userId, userId))
    .orderBy(desc(mockSessions.startedAt));
}
