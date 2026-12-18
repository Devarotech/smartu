import express from 'express';
import compression from 'compression';
import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { and, desc, eq, gt, inArray, isNull, or } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  assignments,
  attempts,
  classroomMembers,
  classrooms,
  duels,
  flashcards,
  itemStats,
  mockSessions,
  parentReportShares,
  questions,
  skills,
  skillState,
  studentProfiles,
  syncLog,
  users,
} from './src/db/schema.ts';
import {
  attachDuelRealtimeServer,
  broadcastDuelServerEvent,
  buildLiveRoomSnapshot,
} from './src/lib/duelRealtime.ts';
import {
  ensureSeeded,
  getUserMocks,
  getUserSyncedKeys,
  invalidateQuestionsCache,
  listAllQuestionsAdmin,
  listPublishedQuestions,
  mapQuestionRow,
  recomputeUserSkillState,
  recordHelpOutcome,
  seedCuratedFlashcardsForUser,
  updateItemCalibrationStats,
} from './src/db/repository.ts';
import {
  clearSessionCookie,
  hashPassword,
  isSameOriginOrCustomHeader,
  requireAuth,
  requireTeacherOrAdmin,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthRequest,
} from './src/middleware/auth.ts';
import { selectNextDiagnosticQuestion, summarizeDiagnostic } from './src/engine/adaptive.ts';
import type { QuestionRecord } from './src/engine/types.ts';
import { generateReturningBriefing } from './src/engine/briefing.ts';
import { scheduleFlashcardReview } from './src/engine/flashcards.ts';
import {
  calculateUtmeScoreRange,
  evaluateItemCalibration,
  gradeTheoryResponse,
  sanitizeMockQuestionsForClient,
} from './src/engine/grading.ts';
import {
  generateKinematicsVariant,
  generateLogarithmVariant,
  generateMoleVariant,
  generateOhmsLawVariant,
  generateQuadraticVariant,
} from './src/engine/mathVariants.ts';
import { filterIdempotentSyncBatch } from './src/engine/offlineQueue.ts';
import {
  assembleAnnualPaperQuestions,
  PAPER_END_YEAR,
  PAPER_START_YEAR,
  PAPER_YEARS,
} from './src/engine/annualPapers.ts';
import {
  mapSubjectToAlocSlug,
  normalizeLicensedApiItems,
  parsePastPaperCsv,
  type RawPastPaperImportItem,
} from './src/engine/csvPastPapers.ts';
import { generateWeeklyStudyTimetable } from './src/engine/timetable.ts';
import { PILOT_STUDY_DATA, SEED_SKILLS, UNCOVERED_SUBJECTS } from './src/data/seedAll.ts';
import {
  answerExplanationFollowUp,
  generateQuestionHint,
  rephraseVerifiedExplanation,
  solveStudentQuestion,
} from './src/lib/gemini.ts';
import type {
  AttemptMode,
  AttemptOutcome,
  AttemptRecord,
  DiagnosticState,
  FlashcardRating,
  FlashcardRecord,
  HelpType,
  SkillStateRecord,
} from './src/engine/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(compression());
app.use(express.json({ limit: '8mb' }));

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// ==================== AUTH & ONBOARDING ====================

app.post('/api/auth/register', async (req, res) => {
  try {
    await ensureSeeded();
    const {
      firstName,
      email,
      password,
      exams = ['UTME'],
      subjects = ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
      utmeTarget = 300,
      wassceTargets = {},
      examDates = {},
      dailyMinutes = 20,
      timezone = 'Africa/Lagos',
    } = req.body || {};

    if (!firstName || typeof firstName !== 'string' || firstName.trim().length < 2) {
      return res.status(400).json({ error: 'Please enter your first name (at least 2 letters).' });
    }
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const finalSubjects = Array.isArray(subjects) ? [...subjects] : ['Use of English'];
    if (Array.isArray(exams) && exams.includes('UTME') && !finalSubjects.includes('Use of English')) {
      finalSubjects.unshift('Use of English');
    }

    const [createdUser] = await db
      .insert(users)
      .values({
        uid: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        firstName: firstName.trim(),
        role: 'student',
      })
      .returning();

    const defaultWassce: Record<string, string> = {};
    for (const s of finalSubjects) {
      defaultWassce[s] = wassceTargets[s] || 'C6';
    }

    const [profile] = await db
      .insert(studentProfiles)
      .values({
        userId: createdUser.id,
        exams: Array.isArray(exams) && exams.length > 0 ? exams : ['UTME'],
        subjects: finalSubjects,
        utmeTarget: Math.min(400, Math.max(120, Number(utmeTarget) || 300)),
        wassceTargets: defaultWassce,
        examDates: examDates || {},
        timezone: timezone || 'Africa/Lagos',
        dailyMinutes: Math.min(180, Math.max(10, Number(dailyMinutes) || 20)),
        onboardingCompleted: true,
        diagnosticStatus: 'not_started',
      })
      .returning();

    await seedCuratedFlashcardsForUser(createdUser.id, finalSubjects);

    const token = signSessionToken(createdUser);
    setSessionCookie(res, token);
    res.status(201).json({
      token,
      user: {
        id: createdUser.id,
        email: createdUser.email,
        firstName: createdUser.firstName,
        role: createdUser.role,
      },
      profile,
    });
  } catch (error: any) {
    console.error('Register error:', error);
    res.status(500).json({ error: error.message || 'Could not create your account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    await ensureSeeded();
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (!user || !user.passwordHash || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, user.id))
      .limit(1);

    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        role: user.role,
      },
      profile: profile || null,
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Sign-in failed. Please try again.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  if (req.headers.cookie && !isSameOriginOrCustomHeader(req)) {
    return res.status(403).json({ error: 'Cross-site request blocked.' });
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

const handleGetMe = async (req: AuthRequest, res: express.Response) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    let [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    if (!profile) {
      [profile] = await db
        .insert(studentProfiles)
        .values({ userId })
        .returning();
    }

    res.json({
      user: req.authUser,
      profile,
    });
  } catch (error) {
    console.error('/api/auth/me error:', error);
    res.status(500).json({ error: 'Unable to load profile.' });
  }
};

app.get('/api/me', requireAuth, handleGetMe);
app.get('/api/auth/me', requireAuth, handleGetMe);

// Offline study pack bundle endpoint (downloads verified questions + due flashcards for zero-data study)
app.get('/api/offline-pack', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const subject = typeof req.query.subject === 'string' && req.query.subject !== 'all'
      ? req.query.subject
      : null;

    const published = await listPublishedQuestions();
    const subjectPool = subject
      ? published.filter((q) => q.subject === subject)
      : published;

    // Prioritize flagship items first, then a balanced sample across all skills (compact ~60-item mobile pack)
    const flagship = subjectPool.filter((q) => !q.id.startsWith('q_gen_'));
    const generated = subjectPool.filter((q) => q.id.startsWith('q_gen_'));
    const packLimit = subject ? 60 : 90;
    const picked: typeof subjectPool = [...flagship];
    if (picked.length < packLimit && generated.length > 0) {
      const step = Math.max(1, Math.floor(generated.length / (packLimit - picked.length)));
      for (let i = 0; i < generated.length && picked.length < packLimit; i += step) {
        picked.push(generated[i]);
      }
    }
    const filteredQuestions = picked.slice(0, packLimit);

    const userCards = await db
      .select()
      .from(flashcards)
      .where(eq(flashcards.userId, userId));

    const filteredCards = subject
      ? userCards.filter((c) => c.subject === subject)
      : userCards;

    res.json({
      subject: subject || 'All Subjects',
      downloadedAt: new Date().toISOString(),
      questionCount: filteredQuestions.length,
      totalSubjectQuestions: subjectPool.length,
      flashcardCount: filteredCards.length,
      questions: filteredQuestions,
      flashcards: filteredCards.map((c) => ({
        id: c.id,
        userId: c.userId,
        misconceptionId: c.misconceptionId,
        subject: c.subject,
        skillId: c.skillId,
        front: c.front,
        back: c.back,
        example: c.example,
        source: c.source,
        intervalDays: c.intervalDays,
        repetitions: c.repetitions,
        dueAt: c.dueAt.toISOString(),
        lastReviewedAt: c.lastReviewedAt?.toISOString() || null,
        isDue: c.dueAt.getTime() <= Date.now(),
      })),
    });
  } catch (error) {
    console.error('Offline pack download error:', error);
    res.status(500).json({ error: 'Could not bundle offline study pack.' });
  }
});

app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const {
      firstName,
      exams,
      subjects,
      utmeTarget,
      wassceTargets,
      examDates,
      dailyMinutes,
      timezone,
      leaderboardOptIn,
      onboardingCompleted,
    } = req.body || {};

    if (firstName && typeof firstName === 'string' && firstName.trim().length >= 2) {
      await db
        .update(users)
        .set({ firstName: firstName.trim().slice(0, 60) })
        .where(eq(users.id, userId));
    }

    const [existing] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const nextExams =
      Array.isArray(exams) && exams.length > 0
        ? exams.filter((e: unknown) => e === 'UTME' || e === 'WASSCE')
        : existing?.exams || ['UTME'];
    const safeExams = nextExams.length > 0 ? nextExams : ['UTME'];
    const nextSubjects =
      Array.isArray(subjects) && subjects.length > 0
        ? subjects.filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
        : existing?.subjects || ['Use of English'];
    if (safeExams.includes('UTME') && !nextSubjects.includes('Use of English')) {
      nextSubjects.unshift('Use of English');
    }

    const rawUtme = utmeTarget !== undefined ? Number(utmeTarget) : existing?.utmeTarget || 300;
    const boundedUtme = Number.isFinite(rawUtme) ? Math.min(400, Math.max(100, Math.round(rawUtme))) : 300;
    const rawMins = dailyMinutes !== undefined ? Number(dailyMinutes) : existing?.dailyMinutes || 20;
    const boundedMins = Number.isFinite(rawMins) ? Math.min(180, Math.max(5, Math.round(rawMins))) : 20;

    const [updated] = await db
      .update(studentProfiles)
      .set({
        exams: safeExams,
        subjects: nextSubjects,
        utmeTarget: boundedUtme,
        wassceTargets: wassceTargets || existing?.wassceTargets || {},
        examDates: examDates || existing?.examDates || {},
        dailyMinutes: boundedMins,
        timezone: typeof timezone === 'string' && timezone.trim() ? timezone.trim().slice(0, 64) : existing?.timezone || 'Africa/Lagos',
        leaderboardOptIn:
          leaderboardOptIn !== undefined ? Boolean(leaderboardOptIn) : existing?.leaderboardOptIn ?? true,
        onboardingCompleted:
          onboardingCompleted !== undefined ? Boolean(onboardingCompleted) : existing?.onboardingCompleted ?? true,
        updatedAt: new Date(),
      })
      .where(eq(studentProfiles.userId, userId))
      .returning();

    await seedCuratedFlashcardsForUser(userId, nextSubjects);

    const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    res.json({
      user: {
        id: userRow.id,
        email: userRow.email,
        firstName: userRow.firstName,
        role: userRow.role,
      },
      profile: updated,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Could not save study settings.' });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!isSameOriginOrCustomHeader(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || !currentPassword) {
      res.status(400).json({ error: 'Enter your current password.' });
      return;
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    const userId = req.authUser!.id;
    const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!userRow) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (!userRow.passwordHash) {
      res.status(400).json({ error: 'This account uses Google Sign-In and has no local password.' });
      return;
    }
    if (!verifyPassword(currentPassword, userRow.passwordHash)) {
      res.status(401).json({ error: 'Your current password is incorrect.' });
      return;
    }

    const nextHash = hashPassword(newPassword);
    await db.update(users).set({ passwordHash: nextHash }).where(eq(users.id, userId));
    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Could not update password.' });
  }
});

// ==================== PUBLIC COVERAGE & SKILLS ====================

app.get('/api/coverage', async (_req, res) => {
  try {
    await ensureSeeded();
    const published = await listPublishedQuestions();
    const allSkills = await db.select().from(skills);

    const bySubject: Record<
      string,
      {
        subject: string;
        publishedCount: number;
        topics: Array<{ topic: string; count: number; verified: boolean }>;
      }
    > = {};

    for (const q of published) {
      if (!bySubject[q.subject]) {
        bySubject[q.subject] = { subject: q.subject, publishedCount: 0, topics: [] };
      }
      bySubject[q.subject].publishedCount += 1;
      const existingTopic = bySubject[q.subject].topics.find((t) => t.topic === q.topic);
      if (existingTopic) {
        existingTopic.count += 1;
      } else {
        bySubject[q.subject].topics.push({ topic: q.topic, count: 1, verified: true });
      }
    }

    res.set('Cache-Control', 'public, max-age=120');
    res.json({
      totalPublished: published.length,
      coveredSubjects: Object.values(bySubject),
      uncoveredSubjects: UNCOVERED_SUBJECTS,
      skills: allSkills,
      pilotStudy: PILOT_STUDY_DATA,
    });
  } catch (error) {
    console.error('Coverage error:', error);
    res.status(500).json({ error: 'Unable to load content coverage.' });
  }
});

// Public interactive sample preview (15 curated published questions, zero auth / zero PII)
app.get('/api/public/sample-questions', async (req, res) => {
  try {
    await ensureSeeded();
    const published = await listPublishedQuestions();
    const requestedSubject =
      typeof req.query.subject === 'string' ? req.query.subject.trim() : '';

    const eligible = published.filter(
      (q) =>
        (q.format === 'utme_objective' || q.format === 'wassce_objective') &&
        q.options &&
        Object.keys(q.options).length >= 4 &&
        q.optionExplanations &&
        Object.keys(q.optionExplanations).length >= 4
    );

    const availableSubjects = Array.from(new Set(eligible.map((q) => q.subject))).sort();
    const TARGET_COUNT = 15;
    const curated: QuestionRecord[] = [];
    const usedIds = new Set<string>();

    if (requestedSubject && requestedSubject !== 'All') {
      const subjectPool = eligible.filter((q) => q.subject === requestedSubject);
      // Spread across distinct skills/topics first so the 15-question sprint feels varied
      const bySkill = new Map<string, QuestionRecord[]>();
      for (const q of subjectPool) {
        const list = bySkill.get(q.skillId) || [];
        list.push(q);
        bySkill.set(q.skillId, list);
      }
      const skillBuckets = Array.from(bySkill.values());
      let round = 0;
      while (curated.length < TARGET_COUNT && skillBuckets.length > 0) {
        let addedInRound = false;
        for (const bucket of skillBuckets) {
          if (curated.length >= TARGET_COUNT) break;
          const candidate = bucket[round];
          if (candidate && !usedIds.has(candidate.id)) {
            curated.push(candidate);
            usedIds.add(candidate.id);
            addedInRound = true;
          }
        }
        if (!addedInRound) break;
        round += 1;
      }
    } else {
      // Balanced 15-question sprint spanning core & elective WAEC/JAMB subjects
      const preferredOrder = [
        'Physics',
        'Use of English',
        'Mathematics',
        'Chemistry',
        'Biology',
        'Economics',
        'Government',
        'Literature-in-English',
        'Financial Accounting',
        'Commerce',
        'Civic Education',
        'Agricultural Science',
        'Geography',
        'Computer Studies',
        'Further Mathematics',
      ];
      const bySubject = new Map<string, QuestionRecord[]>();
      for (const q of eligible) {
        const list = bySubject.get(q.subject) || [];
        list.push(q);
        bySubject.set(q.subject, list);
      }

      // Pass 1: 1 question from each preferred subject (up to 15)
      for (const subj of preferredOrder) {
        if (curated.length >= TARGET_COUNT) break;
        const pool = bySubject.get(subj);
        if (pool && pool.length > 0) {
          curated.push(pool[0]);
          usedIds.add(pool[0].id);
        }
      }

      // Pass 2: fill any remaining slots cleanly across distinct skills
      for (const q of eligible) {
        if (curated.length >= TARGET_COUNT) break;
        if (!usedIds.has(q.id)) {
          curated.push(q);
          usedIds.add(q.id);
        }
      }
    }

    res.set('Cache-Control', 'public, max-age=300');
    res.json({
      totalPublished: published.length,
      availableSubjects,
      selectedSubject: requestedSubject || 'All',
      questions: curated.map((q) => {
        const mappedOptions: Record<string, string> = {};
        for (const [optKey, exp] of Object.entries(q.optionExplanations || {})) {
          if (exp) {
            mappedOptions[optKey] = exp.whereBroke
              ? `${exp.represents} ${exp.whereBroke}`
              : exp.represents;
          }
        }
        return {
          id: q.id,
          exam: q.exam,
          subject: q.subject,
          topic: q.topic,
          stem: q.stem,
          options: q.options,
          correctOption: q.correctOption,
          workedSolution: q.workedSolution,
          plainEnglish: q.plainEnglish,
          examCue: q.cue,
          nigerianAnalogy: q.analogy,
          commonTrap: q.diagramNote || '',
          optionExplanations: mappedOptions,
        };
      }),
    });
  } catch (error) {
    console.error('Sample questions error:', error);
    res.status(500).json({ error: 'Unable to load sample questions.' });
  }
});

// ==================== RETURNING BRIEFING & HOME ====================

app.get('/api/briefing', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const userAttempts = await db
      .select()
      .from(attempts)
      .where(eq(attempts.userId, userId))
      .orderBy(desc(attempts.attemptedAt));

    const userSkillStates = await db
      .select()
      .from(skillState)
      .where(eq(skillState.userId, userId));

    const userCards = await db
      .select()
      .from(flashcards)
      .where(eq(flashcards.userId, userId));

    const allSkills = await db.select().from(skills);
    const published = await listPublishedQuestions();

    const mappedAttempts: AttemptRecord[] = userAttempts.map((a) => ({
      id: a.id,
      userId: a.userId,
      questionId: a.questionId,
      skillId: a.skillId,
      selectedOption: a.selectedOption,
      writtenWork: a.writtenWork,
      misconceptionId: a.misconceptionId,
      outcome: a.outcome as AttemptOutcome,
      marksEarned: a.marksEarned,
      marksTotal: a.marksTotal,
      teacherReviewFlag: a.teacherReviewFlag,
      selfExplanation: a.selfExplanation,
      hintsUsed: a.hintsUsed,
      helpType: a.helpType as HelpType,
      isNewQuestion: a.isNewQuestion,
      attemptMode: a.attemptMode as AttemptMode,
      sessionType: a.sessionType as AttemptRecord['sessionType'],
      timeSpentMs: a.timeSpentMs,
      idempotencyKey: a.idempotencyKey,
      attemptedAt: a.attemptedAt.toISOString(),
    }));

    const mappedStates: SkillStateRecord[] = userSkillStates.map((s) => ({
      skillId: s.skillId,
      status: s.status as SkillStateRecord['status'],
      priorityReason: s.priorityReason,
      errorPatternCounts: s.errorPatternCounts,
      unaidedCorrectQuestionIds: s.unaidedCorrectQuestionIds,
      unaidedCorrectDays: s.unaidedCorrectDays,
      firstUnaidedCorrectAt: s.firstUnaidedCorrectAt?.toISOString() || null,
      masteredAt: s.masteredAt?.toISOString() || null,
      recommendedHelpType: s.recommendedHelpType as HelpType,
      prerequisiteNeeded: s.prerequisiteNeeded,
    }));

    const mappedCards: FlashcardRecord[] = userCards.map((c) => ({
      id: c.id,
      userId: c.userId,
      misconceptionId: c.misconceptionId,
      subject: c.subject,
      skillId: c.skillId,
      front: c.front,
      back: c.back,
      example: c.example,
      source: c.source as 'mistake' | 'curated',
      intervalDays: c.intervalDays,
      repetitions: c.repetitions,
      dueAt: c.dueAt.toISOString(),
      lastReviewedAt: c.lastReviewedAt?.toISOString() || null,
    }));

    const briefing = generateReturningBriefing({
      firstName: req.authUser!.firstName,
      timezone: profile?.timezone || 'Africa/Lagos',
      dailyMinutes: profile?.dailyMinutes || 20,
      nowIso: new Date().toISOString(),
      diagnosticStatus: profile?.diagnosticStatus || 'not_started',
      diagnosticState: (profile?.diagnosticState as DiagnosticState | null) || null,
      attempts: mappedAttempts,
      skillStates: mappedStates,
      skills: allSkills,
      questions: published,
      flashcards: mappedCards,
      subjects: profile?.subjects || ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
    });

    const evidenceAttempts = mappedAttempts
      .filter((a) => briefing.evidenceAttemptIds.includes(a.id))
      .map((a) => {
        const q = published.find((item) => item.id === a.questionId);
        return {
          ...a,
          questionStem: q?.stem || '',
          subject: q?.subject || '',
          topic: q?.topic || '',
          correctOption: q?.correctOption || '',
          chosenExplanation:
            a.selectedOption && q?.optionExplanations ? q.optionExplanations[a.selectedOption] : null,
        };
      });

    res.json({ briefing, evidenceAttempts });
  } catch (error) {
    console.error('Briefing error:', error);
    res.status(500).json({ error: 'Could not generate returning briefing.' });
  }
});

// ==================== DIAGNOSTIC (FIRST CHECK) ====================

app.post('/api/diagnostic/start', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const requestedCount = Math.min(14, Math.max(8, Number(req.body?.questionCount) || 10));

    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const subjects = profile?.subjects || ['Use of English', 'Mathematics', 'Physics', 'Chemistry'];
    const published = await listPublishedQuestions();
    const allSkills = await db.select().from(skills);

    // If already in progress and not explicitly resetting, resume cleanly!
    if (
      profile?.diagnosticStatus === 'in_progress' &&
      profile.diagnosticState &&
      !req.body?.restart
    ) {
      const state = profile.diagnosticState;
      const currentQId = state.questionIds[state.currentIndex];
      const currentQ = published.find((q) => q.id === currentQId) || null;
      return res.json({
        status: 'in_progress',
        totalQuestions: state.questionIds.length,
        currentIndex: state.currentIndex,
        answeredCount: state.responses.length,
        question: currentQ ? sanitizeMockQuestionsForClient([currentQ], false)[0] : null,
      });
    }

    const firstQ = selectNextDiagnosticQuestion(subjects, published, allSkills, [], []);
    if (!firstQ) {
      return res.status(400).json({ error: 'No verified diagnostic items available for selected subjects.' });
    }

    const initialState: DiagnosticState = {
      questionIds: [firstQ.id],
      currentIndex: 0,
      responses: [],
      pausedAt: null,
      completedAt: null,
    };

    await db
      .update(studentProfiles)
      .set({
        diagnosticStatus: 'in_progress',
        diagnosticConfig: { questionCount: requestedCount },
        diagnosticState: initialState,
        updatedAt: new Date(),
      })
      .where(eq(studentProfiles.userId, userId));

    res.json({
      status: 'in_progress',
      totalQuestions: requestedCount,
      currentIndex: 0,
      answeredCount: 0,
      // Hold explanations until the end!
      question: sanitizeMockQuestionsForClient([firstQ], false)[0],
    });
  } catch (error) {
    console.error('Diagnostic start error:', error);
    res.status(500).json({ error: 'Could not start your first check.' });
  }
});

app.post('/api/diagnostic/answer', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const {
      questionId,
      selectedOption = null,
      notSure = false,
      isGuess = false,
      timeSpentMs = 0,
    } = req.body || {};

    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    if (!profile || !profile.diagnosticState) {
      return res.status(400).json({ error: 'No active diagnostic check found.' });
    }

    const published = await listPublishedQuestions();
    const allSkills = await db.select().from(skills);
    const q = published.find((item) => item.id === questionId);
    if (!q) {
      return res.status(404).json({ error: 'Question not found.' });
    }

    const outcome: AttemptOutcome = notSure
      ? 'skipped'
      : selectedOption === q.correctOption
        ? 'correct'
        : 'incorrect';

    const optExp = selectedOption ? q.optionExplanations[selectedOption] : null;
    const misconceptionId = outcome === 'incorrect' ? optExp?.misconceptionId || null : null;

    // Save real attempt row
    await db.insert(attempts).values({
      userId,
      questionId: q.id,
      skillId: q.skillId,
      selectedOption: notSure ? null : selectedOption,
      misconceptionId,
      outcome,
      hintsUsed: 0,
      helpType: 'worked_steps',
      isNewQuestion: true,
      attemptMode: notSure ? 'skip' : isGuess ? 'reported_guess' : 'independent',
      sessionType: 'diagnostic',
      timeSpentMs: Number(timeSpentMs) || 0,
      idempotencyKey: `diag-${userId}-${q.id}-${Date.now()}`,
    });

    await updateItemCalibrationStats(q.id, notSure ? null : selectedOption, outcome === 'correct', Number(timeSpentMs) || 0);
    await recomputeUserSkillState(userId, q.skillId, profile.timezone);

    const state: DiagnosticState = {
      ...profile.diagnosticState,
      responses: [
        ...profile.diagnosticState.responses,
        {
          questionId: q.id,
          skillId: q.skillId,
          subject: q.subject,
          selectedOption: notSure ? null : selectedOption,
          outcome,
          isGuess: Boolean(isGuess),
          misconceptionId,
          timeSpentMs: Number(timeSpentMs) || 0,
          difficulty: q.difficulty,
        },
      ],
    };

    const targetCount = profile.diagnosticConfig?.questionCount || 10;

    if (state.responses.length >= targetCount) {
      state.completedAt = new Date().toISOString();
      await db
        .update(studentProfiles)
        .set({
          diagnosticStatus: 'completed',
          diagnosticState: state,
          updatedAt: new Date(),
        })
        .where(eq(studentProfiles.userId, userId));

      const summary = summarizeDiagnostic(state.responses, allSkills, profile.subjects);
      return res.json({
        status: 'completed',
        summary,
        // Reveal review items ONLY now that diagnostic has finished
        reviewItems: state.responses.map((r) => {
          const item = published.find((pq) => pq.id === r.questionId);
          return { response: r, question: item };
        }),
      });
    }

    const nextQ = selectNextDiagnosticQuestion(
      profile.subjects,
      published,
      allSkills,
      state.responses,
      state.questionIds
    );

    if (!nextQ) {
      state.completedAt = new Date().toISOString();
      await db
        .update(studentProfiles)
        .set({
          diagnosticStatus: 'completed',
          diagnosticState: state,
          updatedAt: new Date(),
        })
        .where(eq(studentProfiles.userId, userId));

      const summary = summarizeDiagnostic(state.responses, allSkills, profile.subjects);
      return res.json({
        status: 'completed',
        summary,
        reviewItems: state.responses.map((r) => ({
          response: r,
          question: published.find((pq) => pq.id === r.questionId),
        })),
      });
    }

    state.questionIds.push(nextQ.id);
    state.currentIndex = state.questionIds.length - 1;

    await db
      .update(studentProfiles)
      .set({
        diagnosticState: state,
        updatedAt: new Date(),
      })
      .where(eq(studentProfiles.userId, userId));

    res.json({
      status: 'in_progress',
      totalQuestions: targetCount,
      currentIndex: state.currentIndex,
      answeredCount: state.responses.length,
      question: sanitizeMockQuestionsForClient([nextQ], false)[0],
    });
  } catch (error) {
    console.error('Diagnostic answer error:', error);
    res.status(500).json({ error: 'Could not save your diagnostic response.' });
  }
});

app.post('/api/diagnostic/pause', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    if (!profile?.diagnosticState) {
      return res.json({ ok: true });
    }

    const updatedState = {
      ...profile.diagnosticState,
      pausedAt: new Date().toISOString(),
    };

    await db
      .update(studentProfiles)
      .set({
        diagnosticStatus: 'in_progress',
        diagnosticState: updatedState,
        updatedAt: new Date(),
      })
      .where(eq(studentProfiles.userId, userId));

    res.json({ ok: true, pausedAt: updatedState.pausedAt });
  } catch (error) {
    console.error('Diagnostic pause error:', error);
    res.status(500).json({ error: 'Could not pause check.' });
  }
});

// ==================== EXAM COUNTDOWN & ADAPTIVE WEEKLY TIMETABLE ====================

app.get('/api/timetable', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const userSkillStates = await db
      .select()
      .from(skillState)
      .where(eq(skillState.userId, userId));
    const allSkills = await db.select().from(skills);
    const userCards = await db
      .select()
      .from(flashcards)
      .where(eq(flashcards.userId, userId));

    const nowMs = Date.now();
    const dueFlashcardsCount = userCards.filter((c) => c.dueAt.getTime() <= nowMs).length;

    const timetable = generateWeeklyStudyTimetable({
      exams: profile?.exams || ['UTME', 'WASSCE'],
      examDates: (profile?.examDates as Record<string, string>) || {},
      subjects: profile?.subjects || ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
      dailyMinutes: profile?.dailyMinutes || 20,
      skillStates: userSkillStates.map((s) => ({
        skillId: s.skillId,
        status: s.status as SkillStateRecord['status'],
        priorityReason: s.priorityReason,
        errorPatternCounts: s.errorPatternCounts,
        unaidedCorrectQuestionIds: s.unaidedCorrectQuestionIds,
        unaidedCorrectDays: s.unaidedCorrectDays,
        firstUnaidedCorrectAt: s.firstUnaidedCorrectAt?.toISOString() || null,
        masteredAt: s.masteredAt?.toISOString() || null,
        recommendedHelpType: s.recommendedHelpType as HelpType,
        prerequisiteNeeded: s.prerequisiteNeeded,
      })),
      skills: allSkills,
      dueFlashcardsCount,
      nowIso: new Date().toISOString(),
    });

    res.json(timetable);
  } catch (error) {
    console.error('Timetable error:', error);
    res.status(500).json({ error: 'Could not generate adaptive study timetable.' });
  }
});

// ==================== CATALOGUE & PRACTICE ATTEMPTS ====================

app.get('/api/questions', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const {
      exam,
      subject,
      topic,
      difficulty,
      format,
      filter,
      skillId,
      search,
      limit: rawLimit,
      offset: rawOffset,
    } = req.query;

    const allPublished = await listPublishedQuestions();
    const subjectCounts: Record<string, number> = {};
    const skillCounts: Record<string, number> = {};
    for (const q of allPublished) {
      subjectCounts[q.subject] = (subjectCounts[q.subject] || 0) + 1;
      skillCounts[q.skillId] = (skillCounts[q.skillId] || 0) + 1;
    }

    let items = allPublished;
    const userAttempts = await db
      .select()
      .from(attempts)
      .where(eq(attempts.userId, userId));

    const seenIds = new Set(userAttempts.map((a) => a.questionId));
    const missedIds = new Set(
      userAttempts.filter((a) => a.outcome === 'incorrect').map((a) => a.questionId)
    );

    if (exam && exam !== 'all') items = items.filter((q) => q.exam === exam);
    if (subject && subject !== 'all') items = items.filter((q) => q.subject === subject);
    if (topic && topic !== 'all') items = items.filter((q) => q.topic === topic);
    if (difficulty && difficulty !== 'all')
      items = items.filter((q) => q.difficulty === Number(difficulty));
    if (format && format !== 'all') items = items.filter((q) => q.format === format);
    if (skillId && skillId !== 'all') items = items.filter((q) => q.skillId === skillId);
    if (filter === 'unseen') items = items.filter((q) => !seenIds.has(q.id));
    if (filter === 'mistakes') items = items.filter((q) => missedIds.has(q.id));
    if (typeof search === 'string' && search.trim().length > 0) {
      const qLower = search.trim().toLowerCase();
      items = items.filter(
        (q) =>
          q.stem.toLowerCase().includes(qLower) ||
          q.subject.toLowerCase().includes(qLower) ||
          q.topic.toLowerCase().includes(qLower) ||
          q.syllabusRef.toLowerCase().includes(qLower)
      );
    }

    // Prioritize flagship items first, then unseen items, so sessions start strong & varied
    const sorted = [...items].sort((a, b) => {
      const aGen = a.id.startsWith('q_gen_') ? 1 : 0;
      const bGen = b.id.startsWith('q_gen_') ? 1 : 0;
      if (aGen !== bGen) return aGen - bGen;
      const aSeen = seenIds.has(a.id) ? 1 : 0;
      const bSeen = seenIds.has(b.id) ? 1 : 0;
      return aSeen - bSeen;
    });

    const limit = Math.min(200, Math.max(1, Number(rawLimit) || 40));
    const offset = Math.max(0, Number(rawOffset) || 0);
    const pageItems = sorted.slice(offset, offset + limit);

    res.json({
      questions: pageItems,
      totalCount: sorted.length,
      totalBankCount: allPublished.length,
      subjectCounts,
      skillCounts,
      limit,
      offset,
      hasMore: offset + pageItems.length < sorted.length,
      seenQuestionIds: Array.from(seenIds),
      missedQuestionIds: Array.from(missedIds),
    });
  } catch (error) {
    console.error('Questions fetch error:', error);
    res.status(500).json({ error: 'Unable to load practice questions.' });
  }
});

app.post('/api/attempts', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const {
      questionId,
      selectedOption = null,
      writtenWork = null,
      selfExplanation = null,
      hintsUsed = 0,
      helpType = 'worked_steps',
      attemptMode = 'independent',
      sessionType = 'guided',
      timeSpentMs = 0,
      idempotencyKey = null,
      teacherReviewFlag = false,
      attemptedAt = null,
    } = req.body || {};

    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required.' });
    }

    // Idempotency check if key provided
    if (idempotencyKey) {
      const existingSync = await db
        .select()
        .from(syncLog)
        .where(eq(syncLog.idempotencyKey, String(idempotencyKey)))
        .limit(1);
      if (existingSync.length > 0) {
        return res.json({ duplicateSkipped: true, idempotencyKey });
      }
    }

    const [qRow] = await db
      .select()
      .from(questions)
      .where(eq(questions.id, String(questionId)))
      .limit(1);
    if (!qRow) {
      return res.status(404).json({ error: 'Question not found.' });
    }
    const q = mapQuestionRow(qRow);

    const priorOnSameQ = await db
      .select()
      .from(attempts)
      .where(and(eq(attempts.userId, userId), eq(attempts.questionId, q.id)));

    const isNewQuestion = priorOnSameQ.length === 0;
    const resolvedAttemptMode: AttemptMode =
      !isNewQuestion && priorOnSameQ.some((a) => a.outcome === 'incorrect' && a.sessionType === 'guided')
        ? 'retry_after_explanation'
        : (attemptMode as AttemptMode);

    let outcome: AttemptOutcome = 'incorrect';
    let marksEarned: number | null = null;
    let marksTotal: number | null = null;
    let theoryReport = null;
    let finalTeacherFlag = Boolean(teacherReviewFlag);
    let misconceptionId: string | null = null;

    if (q.format === 'wassce_theory' && q.markingScheme) {
      theoryReport = gradeTheoryResponse(String(writtenWork || ''), q.markingScheme);
      marksEarned = theoryReport.marksEarned;
      marksTotal = theoryReport.marksTotal;
      outcome = theoryReport.marksEarned === theoryReport.marksTotal ? 'correct' : 'incorrect';
      finalTeacherFlag = finalTeacherFlag || theoryReport.uncertainMarking;
      if (outcome === 'incorrect') {
        misconceptionId = q.optionExplanations.THEORY?.misconceptionId || 'theory_missing_step';
      }
    } else if (attemptMode === 'skip') {
      outcome = 'skipped';
    } else {
      outcome = selectedOption === q.correctOption ? 'correct' : 'incorrect';
      if (outcome === 'incorrect' && selectedOption && q.optionExplanations[selectedOption]) {
        misconceptionId = q.optionExplanations[selectedOption].misconceptionId;
      }
    }

    // Check if student previously got help on this skill and now succeeded independently
    const priorSkillAttempts = await db
      .select()
      .from(attempts)
      .where(and(eq(attempts.userId, userId), eq(attempts.skillId, q.skillId)))
      .orderBy(desc(attempts.attemptedAt))
      .limit(3);

    const lastMissHelpType = priorSkillAttempts.find((a) => a.outcome === 'incorrect')?.helpType as
      | HelpType
      | undefined;
    if (outcome === 'correct' && resolvedAttemptMode === 'independent' && lastMissHelpType) {
      await recordHelpOutcome(userId, q.skillId, lastMissHelpType, true);
    } else if (outcome === 'incorrect') {
      await recordHelpOutcome(userId, q.skillId, helpType as HelpType, false);
    }

    const [inserted] = await db
      .insert(attempts)
      .values({
        userId,
        questionId: q.id,
        skillId: q.skillId,
        selectedOption,
        writtenWork,
        misconceptionId,
        outcome,
        marksEarned,
        marksTotal,
        teacherReviewFlag: finalTeacherFlag,
        selfExplanation,
        hintsUsed: Number(hintsUsed) || 0,
        helpType: helpType as HelpType,
        isNewQuestion,
        attemptMode: resolvedAttemptMode,
        sessionType,
        timeSpentMs: Number(timeSpentMs) || 0,
        idempotencyKey: idempotencyKey || null,
        attemptedAt: attemptedAt ? new Date(attemptedAt) : new Date(),
      })
      .returning();

    if (idempotencyKey) {
      await db
        .insert(syncLog)
        .values({
          idempotencyKey: String(idempotencyKey),
          userId,
          entityType: 'attempt',
          entityId: String(inserted.id),
        })
        .onConflictDoNothing({ target: syncLog.idempotencyKey });
    }

    await updateItemCalibrationStats(q.id, selectedOption, outcome === 'correct', Number(timeSpentMs) || 0);

    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    const updatedSkillState = await recomputeUserSkillState(
      userId,
      q.skillId,
      profile?.timezone || 'Africa/Lagos'
    );

    // Fetch fresh twin question if available
    let twinQuestion = null;
    if (q.twinQuestionId) {
      const [twinRow] = await db
        .select()
        .from(questions)
        .where(eq(questions.id, q.twinQuestionId))
        .limit(1);
      if (twinRow && twinRow.status === 'published') {
        twinQuestion = mapQuestionRow(twinRow);
      }
    }

    // Fetch prerequisite skill info if triggered
    let prerequisiteSkill = null;
    if (updatedSkillState.prerequisiteNeeded) {
      const [skillRow] = await db.select().from(skills).where(eq(skills.id, q.skillId)).limit(1);
      if (skillRow?.prerequisiteSkillId) {
        const [prereqRow] = await db
          .select()
          .from(skills)
          .where(eq(skills.id, skillRow.prerequisiteSkillId))
          .limit(1);
        prerequisiteSkill = prereqRow || null;
      }
    }

    res.status(201).json({
      attempt: inserted,
      outcome,
      selectedExplanation:
        selectedOption && q.optionExplanations[selectedOption]
          ? q.optionExplanations[selectedOption]
          : q.optionExplanations.THEORY || null,
      correctExplanation: q.optionExplanations[q.correctOption] || null,
      theoryReport,
      skillState: updatedSkillState,
      twinQuestion,
      prerequisiteSkill,
    });
  } catch (error) {
    console.error('Save attempt error:', error);
    res.status(500).json({ error: 'Could not save your answer.' });
  }
});

// Idempotent offline sync batch endpoint
app.post('/api/sync/attempts', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const incoming: Array<{ idempotencyKey: string; payload?: Record<string, any>; [key: string]: any }> =
      Array.isArray(req.body?.items) ? req.body.items : [];
    const keys = incoming
      .map((i) => i.idempotencyKey)
      .filter((k): k is string => typeof k === 'string' && k.length > 0);

    const existingKeys = await getUserSyncedKeys(userId, keys);
    const { toInsert, duplicatesSkipped } = filterIdempotentSyncBatch(incoming, existingKeys);

    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const insertedIds: number[] = [];
    const touchedSkills = new Set<string>();

    for (const item of toInsert) {
      const p: Record<string, any> = item.payload || item;
      const [qRow] = await db
        .select()
        .from(questions)
        .where(eq(questions.id, String(p.questionId)))
        .limit(1);
      if (!qRow) continue;
      const q = mapQuestionRow(qRow);
      const outcome: AttemptOutcome =
        p.attemptMode === 'skip'
          ? 'skipped'
          : p.selectedOption === q.correctOption
            ? 'correct'
            : 'incorrect';
      const misconceptionId =
        outcome === 'incorrect' && p.selectedOption
          ? q.optionExplanations[p.selectedOption]?.misconceptionId || null
          : null;

      const [row] = await db
        .insert(attempts)
        .values({
          userId,
          questionId: q.id,
          skillId: q.skillId,
          selectedOption: p.selectedOption || null,
          writtenWork: p.writtenWork || null,
          misconceptionId,
          outcome,
          selfExplanation: p.selfExplanation || null,
          hintsUsed: Number(p.hintsUsed) || 0,
          helpType: p.helpType || 'worked_steps',
          isNewQuestion: Boolean(p.isNewQuestion ?? true),
          attemptMode: p.attemptMode || 'independent',
          sessionType: p.sessionType || 'guided',
          timeSpentMs: Number(p.timeSpentMs) || 0,
          idempotencyKey: item.idempotencyKey,
          attemptedAt: p.attemptedAt ? new Date(p.attemptedAt) : new Date(),
        })
        .onConflictDoNothing({ target: attempts.idempotencyKey })
        .returning();

      if (row) {
        insertedIds.push(row.id);
        touchedSkills.add(q.skillId);
        await db
          .insert(syncLog)
          .values({
            idempotencyKey: item.idempotencyKey,
            userId,
            entityType: 'attempt',
            entityId: String(row.id),
          })
          .onConflictDoNothing({ target: syncLog.idempotencyKey });
        await updateItemCalibrationStats(q.id, p.selectedOption || null, outcome === 'correct', Number(p.timeSpentMs) || 0);
      }
    }

    for (const skillId of touchedSkills) {
      await recomputeUserSkillState(userId, skillId, profile?.timezone || 'Africa/Lagos');
    }

    res.json({
      syncedCount: insertedIds.length,
      duplicatesSkippedCount: duplicatesSkipped.length,
      syncedKeys: toInsert.map((i: any) => i.idempotencyKey),
      duplicateKeys: duplicatesSkipped,
    });
  } catch (error) {
    console.error('Offline sync error:', error);
    res.status(500).json({ error: 'Offline sync failed; items remain safely queued.' });
  }
});

// ==================== MISTAKE NOTEBOOK ====================

app.get('/api/mistakes', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const allAttempts = await db
      .select()
      .from(attempts)
      .where(eq(attempts.userId, userId))
      .orderBy(desc(attempts.attemptedAt));

    const published = await listPublishedQuestions();
    const allSkills = await db.select().from(skills);

    const misses = allAttempts.filter((a) => a.outcome === 'incorrect');
    const items = misses.map((miss) => {
      const q = published.find((item) => item.id === miss.questionId);
      const skill = allSkills.find((s) => s.id === miss.skillId);
      const twin = q?.twinQuestionId
        ? published.find((item) => item.id === q.twinQuestionId) || null
        : published.find((item) => item.skillId === miss.skillId && item.id !== miss.questionId) || null;

      // Did the student later solve a DIFFERENT question on the same skill independently?
      const laterIndependentSuccess = allAttempts.find(
        (later) =>
          later.skillId === miss.skillId &&
          later.questionId !== miss.questionId &&
          later.outcome === 'correct' &&
          later.attemptMode === 'independent' &&
          later.attemptedAt.getTime() > miss.attemptedAt.getTime()
      );

      return {
        attemptId: miss.id,
        attemptedAt: miss.attemptedAt.toISOString(),
        questionId: miss.questionId,
        skillId: miss.skillId,
        skillName: skill?.name || miss.skillId,
        subject: q?.subject || '',
        topic: q?.topic || '',
        stem: q?.stem || '',
        selectedOption: miss.selectedOption,
        writtenWork: miss.writtenWork,
        correctOption: q?.correctOption || '',
        chosenExplanation:
          miss.selectedOption && q?.optionExplanations
            ? q.optionExplanations[miss.selectedOption]
            : q?.optionExplanations.THEORY || null,
        workedSolution: q?.workedSolution || '',
        analogy: q?.analogy || '',
        cue: q?.cue || '',
        freshQuestion: twin,
        resolvedIndependently: Boolean(laterIndependentSuccess),
        resolvedAttempt: laterIndependentSuccess
          ? {
              attemptId: laterIndependentSuccess.id,
              questionId: laterIndependentSuccess.questionId,
              attemptedAt: laterIndependentSuccess.attemptedAt.toISOString(),
              selfExplanation: laterIndependentSuccess.selfExplanation,
            }
          : null,
      };
    });

    res.json({ mistakes: items });
  } catch (error) {
    console.error('Mistake notebook error:', error);
    res.status(500).json({ error: 'Could not load mistake notebook.' });
  }
});

// ==================== FLASHCARDS ====================

app.get('/api/flashcards', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const rows = await db
      .select()
      .from(flashcards)
      .where(eq(flashcards.userId, userId))
      .orderBy(flashcards.dueAt);

    const nowMs = Date.now();
    const mapped = rows.map((c) => ({
      ...c,
      dueAt: c.dueAt.toISOString(),
      lastReviewedAt: c.lastReviewedAt?.toISOString() || null,
      createdAt: c.createdAt.toISOString(),
      isDue: c.dueAt.getTime() <= nowMs,
    }));

    res.json({
      flashcards: mapped,
      dueCount: mapped.filter((c) => c.isDue).length,
    });
  } catch (error) {
    console.error('Flashcards fetch error:', error);
    res.status(500).json({ error: 'Could not load flashcards.' });
  }
});

app.post('/api/flashcards', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const { misconceptionId, subject, skillId, front, back, example, source = 'mistake' } = req.body || {};

    if (!misconceptionId || !front || !back) {
      return res.status(400).json({ error: 'misconceptionId, front, and back are required.' });
    }

    const existing = await db
      .select()
      .from(flashcards)
      .where(and(eq(flashcards.userId, userId), eq(flashcards.misconceptionId, String(misconceptionId))))
      .limit(1);

    if (existing.length > 0) {
      return res.json({
        created: false,
        duplicatePrevented: true,
        message: 'A flashcard for this misconception is already in your deck.',
        flashcard: existing[0],
      });
    }

    const [created] = await db
      .insert(flashcards)
      .values({
        userId,
        misconceptionId: String(misconceptionId),
        subject: String(subject || 'General'),
        skillId: skillId ? String(skillId) : null,
        front: String(front),
        back: String(back),
        example: String(example || ''),
        source: source === 'curated' ? 'curated' : 'mistake',
        intervalDays: 1,
        repetitions: 0,
        dueAt: new Date(),
      })
      .returning();

    res.status(201).json({ created: true, duplicatePrevented: false, flashcard: created });
  } catch (error) {
    console.error('Create flashcard error:', error);
    res.status(500).json({ error: 'Could not save flashcard.' });
  }
});

app.post('/api/flashcards/:id/review', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const cardId = Number(req.params.id);
    const rating = req.body?.rating as FlashcardRating;

    if (!['again', 'hard', 'good', 'easy'].includes(rating)) {
      return res.status(400).json({ error: 'Invalid rating. Use again, hard, good, or easy.' });
    }

    const [card] = await db
      .select()
      .from(flashcards)
      .where(and(eq(flashcards.id, cardId), eq(flashcards.userId, userId)))
      .limit(1);

    if (!card) {
      return res.status(404).json({ error: 'Flashcard not found.' });
    }

    const schedule = scheduleFlashcardReview(
      { intervalDays: card.intervalDays, repetitions: card.repetitions },
      rating,
      new Date().toISOString()
    );

    const [updated] = await db
      .update(flashcards)
      .set({
        intervalDays: schedule.intervalDays,
        repetitions: schedule.repetitions,
        dueAt: new Date(schedule.dueAt),
        lastReviewedAt: new Date(),
      })
      .where(and(eq(flashcards.id, cardId), eq(flashcards.userId, userId)))
      .returning();

    res.json({
      flashcard: {
        ...updated,
        dueAt: updated.dueAt.toISOString(),
        lastReviewedAt: updated.lastReviewedAt?.toISOString() || null,
      },
      requeueInSession: schedule.requeueInSession,
    });
  } catch (error) {
    console.error('Review flashcard error:', error);
    res.status(500).json({ error: 'Could not update flashcard schedule.' });
  }
});

// ==================== ANNUAL PAPERS ARCHIVE (2000–2026) ====================

app.get('/api/papers/catalogue', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const exam: 'UTME' | 'WASSCE' = req.query.exam === 'WASSCE' ? 'WASSCE' : 'UTME';
    const published = await listPublishedQuestions();
    const coveredSubjects = Array.from(
      new Set(published.filter((q) => q.options !== null).map((q) => q.subject))
    );
    const requestedSubject = String(req.query.subject || '');
    const subject = coveredSubjects.includes(requestedSubject)
      ? requestedSubject
      : coveredSubjects[0] || 'Use of English';

    const userAttempts = await db
      .select({
        questionId: attempts.questionId,
        outcome: attempts.outcome,
      })
      .from(attempts)
      .where(eq(attempts.userId, userId));

    const latestOutcomeByQuestion = new Map<string, string>();
    for (const row of userAttempts) {
      latestOutcomeByQuestion.set(row.questionId, row.outcome);
    }

    const papers = PAPER_YEARS.map((year) => {
      const assembled = assembleAnnualPaperQuestions({
        subject,
        exam,
        year,
        publishedQuestions: published,
      });
      let attemptedCount = 0;
      let correctCount = 0;
      for (const q of assembled.questions) {
        const outcome = latestOutcomeByQuestion.get(q.id);
        if (outcome) {
          attemptedCount += 1;
          if (outcome === 'correct') correctCount += 1;
        }
      }
      const topicCount = new Set(assembled.questions.map((q) => q.topic)).size;
      return {
        year,
        exam,
        subject,
        paperType: assembled.paperType,
        provenanceLabel: assembled.provenanceLabel,
        questionCount: assembled.questions.length,
        durationSeconds: assembled.durationSeconds,
        topicCount,
        attemptedCount,
        correctCount,
      };
    });

    const licensedYearsCount = papers.filter((p) => p.paperType === 'licensed_past_paper').length;
    const subjectTheoryCount = published.filter(
      (q) => q.subject === subject && q.format === 'wassce_theory'
    ).length;
    const subjectPracticalCount = published.filter(
      (q) => q.subject === subject && q.format === 'practical_style'
    ).length;

    res.json({
      exam,
      subject,
      startYear: PAPER_START_YEAR,
      endYear: PAPER_END_YEAR,
      coveredSubjects,
      licensedYearsCount,
      subjectTheoryCount,
      subjectPracticalCount,
      papers,
    });
  } catch (error) {
    console.error('Annual papers catalogue error:', error);
    res.status(500).json({ error: 'Could not load 2000–2026 annual papers catalogue.' });
  }
});

app.get('/api/papers/:year', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const year = Number(req.params.year);
    if (!Number.isInteger(year) || year < PAPER_START_YEAR || year > PAPER_END_YEAR) {
      return res.status(400).json({
        error: `Please select an exam year between ${PAPER_START_YEAR} and ${PAPER_END_YEAR}.`,
      });
    }
    const exam: 'UTME' | 'WASSCE' = req.query.exam === 'WASSCE' ? 'WASSCE' : 'UTME';
    const rawPart = String(req.query.paperPart || 'paper1_objective');
    const paperPart =
      rawPart === 'paper2_theory' || rawPart === 'paper3_practical'
        ? rawPart
        : 'paper1_objective';
    const subject = String(req.query.subject || 'Use of English');
    const published = await listPublishedQuestions();
    const assembled = assembleAnnualPaperQuestions({
      subject,
      exam,
      year,
      paperPart,
      publishedQuestions: published,
    });

    if (assembled.questions.length === 0) {
      return res.status(404).json({ error: `No verified questions found for ${subject}.` });
    }

    res.json({
      exam: assembled.exam,
      subject: assembled.subject,
      year: assembled.year,
      paperPart: assembled.paperPart,
      paperType: assembled.paperType,
      provenanceLabel: assembled.provenanceLabel,
      questionCount: assembled.questions.length,
      durationSeconds: assembled.durationSeconds,
      questions: assembled.questions,
    });
  } catch (error) {
    console.error('Load annual paper error:', error);
    res.status(500).json({ error: 'Could not load selected year paper.' });
  }
});

app.post('/api/papers/:year/start-cbt', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const year = Number(req.params.year);
    if (!Number.isInteger(year) || year < PAPER_START_YEAR || year > PAPER_END_YEAR) {
      return res.status(400).json({
        error: `Please select an exam year between ${PAPER_START_YEAR} and ${PAPER_END_YEAR}.`,
      });
    }
    const exam: 'UTME' | 'WASSCE' = req.body?.exam === 'WASSCE' ? 'WASSCE' : 'UTME';
    const subject = String(req.body?.subject || 'Use of English');
    const published = await listPublishedQuestions();
    const assembled = assembleAnnualPaperQuestions({
      subject,
      exam,
      year,
      publishedQuestions: published,
    });

    if (assembled.questions.length === 0) {
      return res.status(404).json({ error: `No verified questions available for ${subject}.` });
    }

    const [session] = await db
      .insert(mockSessions)
      .values({
        userId,
        exam,
        subjects: [subject],
        questionIds: assembled.questions.map((q) => q.id),
        answers: {},
        flaggedIds: [],
        timeByQuestionMs: {},
        durationSeconds: assembled.durationSeconds,
      })
      .returning();

    res.status(201).json({
      mock: session,
      paperMeta: {
        year: assembled.year,
        exam: assembled.exam,
        subject: assembled.subject,
        paperType: assembled.paperType,
        provenanceLabel: assembled.provenanceLabel,
      },
      // Strictly hide answers & explanations until submitted!
      questions: sanitizeMockQuestionsForClient(assembled.questions, false),
    });
  } catch (error) {
    console.error('Start annual paper CBT error:', error);
    res.status(500).json({ error: 'Could not start timed paper CBT.' });
  }
});

// ==================== TIMED CBT MOCK ====================

function computePacingAudit(
  sessionQuestions: Array<{ id: string; subject: string; topic: string; correctOption: string | null }>,
  answers: Record<string, string>,
  timeByQuestionMs: Record<string, number>
) {
  const topicPacing = new Map<
    string,
    { subject: string; topic: string; count: number; correct: number; totalMs: number }
  >();

  for (const q of sessionQuestions) {
    const selected = answers?.[q.id] || null;
    const isCorrect = selected === q.correctOption;
    const rawMs = Number(timeByQuestionMs?.[q.id]);
    const qTimeMs = Number.isFinite(rawMs) && rawMs >= 0 ? Math.min(600_000, Math.round(rawMs)) : 20000;

    const paceKey = `${q.subject}::${q.topic}`;
    const pace = topicPacing.get(paceKey) || {
      subject: q.subject,
      topic: q.topic,
      count: 0,
      correct: 0,
      totalMs: 0,
    };
    pace.count += 1;
    if (isCorrect) pace.correct += 1;
    pace.totalMs += qTimeMs;
    topicPacing.set(paceKey, pace);
  }

  return Array.from(topicPacing.values())
    .map((p) => {
      const avgSeconds = Math.round((p.totalMs / Math.max(1, p.count)) / 1000);
      const totalSeconds = Math.round(p.totalMs / 1000);
      const accuracyPct = Math.round((p.correct / Math.max(1, p.count)) * 100);
      // Official JAMB benchmark: 120 min / 180 Q = 40 seconds/question
      const pacingStatus: 'fast' | 'on_pace' | 'slow_drain' =
        avgSeconds > 50 ? 'slow_drain' : avgSeconds <= 35 ? 'fast' : 'on_pace';
      return {
        subject: p.subject,
        topic: p.topic,
        questionsCount: p.count,
        avgSeconds,
        totalSeconds,
        accuracyPct,
        pacingStatus,
      };
    })
    .sort((a, b) => b.avgSeconds - a.avgSeconds);
}

app.get('/api/mocks', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const allMocks = await getUserMocks(userId);
    const submittedMocks = allMocks.filter((m) => Boolean(m.submittedAt)).slice(0, 10);

    if (submittedMocks.length === 0) {
      return res.json({ mocks: [] });
    }

    const published = await listPublishedQuestions();
    const publishedMap = new Map(published.map((q) => [q.id, q]));

    const history = submittedMocks.map((m) => {
      const breakdown = (m.scoreBreakdown || {}) as Record<string, { correct: number; total: number }>;
      const totalCorrect = Object.values(breakdown).reduce((acc, s) => acc + (s?.correct || 0), 0);
      const totalQuestions = Object.values(breakdown).reduce((acc, s) => acc + (s?.total || 0), 0) || m.questionIds.length;
      const sessionQuestions = (m.questionIds || [])
        .map((id) => publishedMap.get(id))
        .filter((q): q is (typeof published)[number] => Boolean(q));
      const pacingAudit = computePacingAudit(
        sessionQuestions,
        (m.answers || {}) as Record<string, string>,
        (m.timeByQuestionMs || {}) as Record<string, number>
      );
      return {
        id: m.id,
        exam: m.exam,
        subjects: m.subjects,
        questionCount: totalQuestions,
        totalCorrect,
        durationSeconds: m.durationSeconds,
        startedAt: m.startedAt,
        submittedAt: m.submittedAt,
        scoreBreakdown: breakdown,
        estimatedRangeLow: m.estimatedRangeLow,
        estimatedRangeHigh: m.estimatedRangeHigh,
        pacingAudit,
      };
    });

    res.json({ mocks: history });
  } catch (error) {
    console.error('Mock history error:', error);
    res.status(500).json({ error: 'Could not load completed CBT mock history.' });
  }
});

app.post('/api/mocks/start', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const exam = req.body?.exam === 'WASSCE' ? 'WASSCE' : 'UTME';
    const mode = req.body?.mode === 'full_utme' && exam === 'UTME' ? 'full_utme' : 'quick';
    const requestedSubjects: string[] =
      Array.isArray(req.body?.subjects) && req.body.subjects.length > 0
        ? req.body.subjects
        : profile?.subjects || ['Use of English', 'Mathematics', 'Physics', 'Chemistry'];

    const published = await listPublishedQuestions();
    const coveredPool = Array.from(new Set(published.filter((q) => q.options !== null).map((q) => q.subject)));

    // Ensure 4 covered subjects for UTME comparability (English + 3 others)
    const subjects = [...new Set(requestedSubjects.filter((s) => coveredPool.includes(s)))];
    if (exam === 'UTME' && !subjects.includes('Use of English')) {
      subjects.unshift('Use of English');
    }
    const fallbackOrder = ['Use of English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government'];
    while (exam === 'UTME' && subjects.length < 4) {
      const next = fallbackOrder.find((s) => coveredPool.includes(s) && !subjects.includes(s))
        || coveredPool.find((s) => !subjects.includes(s));
      if (!next) break;
      subjects.push(next);
    }
    // Official JAMB UTME is strictly 4 subjects
    const finalSubjects = exam === 'UTME' ? subjects.slice(0, 4) : subjects.slice(0, 5);

    const priorAttempts = await db
      .select({ questionId: attempts.questionId })
      .from(attempts)
      .where(eq(attempts.userId, userId));
    const seenSet = new Set(priorAttempts.map((a) => a.questionId));

    const selectedQuestions: typeof published = [];
    for (const subj of finalSubjects) {
      const targetCount =
        mode === 'full_utme'
          ? subj === 'Use of English'
            ? 60
            : 40
          : 4;

      const objPool = published.filter((q) => q.subject === subj && q.options !== null);
      // Prioritize unseen items and spread evenly across skills/topics within each subject
      const unseen = objPool.filter((q) => !seenSet.has(q.id));
      const seen = objPool.filter((q) => seenSet.has(q.id));
      const ordered = [...unseen, ...seen];

      // Interleave across topics so a 40-question or 60-question paper covers every syllabus skill
      const bySkill = new Map<string, typeof published>();
      for (const item of ordered) {
        const arr = bySkill.get(item.skillId) || [];
        arr.push(item);
        bySkill.set(item.skillId, arr);
      }
      const buckets = Array.from(bySkill.values());
      const pickedForSubj: typeof published = [];
      let cursor = 0;
      while (pickedForSubj.length < targetCount) {
        let addedAny = false;
        for (const bucket of buckets) {
          if (cursor < bucket.length && pickedForSubj.length < targetCount) {
            pickedForSubj.push(bucket[cursor]);
            addedAny = true;
          }
        }
        if (!addedAny) break;
        cursor += 1;
      }
      selectedQuestions.push(...pickedForSubj);
    }

    // Official Full JAMB UTME is 180 questions in 120 minutes (7,200 seconds)
    const durationSeconds =
      mode === 'full_utme' ? 7200 : Math.max(300, selectedQuestions.length * 60);

    const [session] = await db
      .insert(mockSessions)
      .values({
        userId,
        exam,
        subjects: finalSubjects,
        questionIds: selectedQuestions.map((q) => q.id),
        answers: {},
        flaggedIds: [],
        timeByQuestionMs: {},
        durationSeconds,
      })
      .returning();

    res.status(201).json({
      mock: session,
      mode,
      // Strictly hide answers & explanations until submitted!
      questions: sanitizeMockQuestionsForClient(selectedQuestions, false),
    });
  } catch (error) {
    console.error('Mock start error:', error);
    res.status(500).json({ error: 'Could not start timed CBT simulation.' });
  }
});

app.post('/api/mocks/:id/submit', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const mockId = Number(req.params.id);
    const { answers = {}, flaggedIds = [], timeByQuestionMs = {} } = req.body || {};

    const [session] = await db
      .select()
      .from(mockSessions)
      .where(and(eq(mockSessions.id, mockId), eq(mockSessions.userId, userId)))
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: 'Mock session not found.' });
    }

    const published = await listPublishedQuestions();
    const publishedMap = new Map(published.map((q) => [q.id, q]));
    const sessionQuestions = session.questionIds
      .map((id) => publishedMap.get(id))
      .filter((q): q is (typeof published)[number] => Boolean(q));

    const cleanTimes: Record<string, number> = {};
    if (timeByQuestionMs && typeof timeByQuestionMs === 'object') {
      for (const [qId, ms] of Object.entries(timeByQuestionMs)) {
        const n = Number(ms);
        if (Number.isFinite(n) && n >= 0) {
          cleanTimes[qId] = Math.min(600_000, Math.round(n));
        }
      }
    }

    const breakdown: Record<string, { correct: number; total: number }> = {};
    const touchedSkills = new Set<string>();
    const attemptRows: Array<typeof attempts.$inferInsert> = [];

    for (const q of sessionQuestions) {
      if (!breakdown[q.subject]) {
        breakdown[q.subject] = { correct: 0, total: 0 };
      }
      breakdown[q.subject].total += 1;

      const selected = answers[q.id] || null;
      const isCorrect = selected === q.correctOption;
      if (isCorrect) breakdown[q.subject].correct += 1;

      const qTimeMs = cleanTimes[q.id] ?? 20000;
      const misconceptionId =
        !isCorrect && selected && q.optionExplanations[selected]
          ? q.optionExplanations[selected].misconceptionId
          : null;

      attemptRows.push({
        userId,
        questionId: q.id,
        skillId: q.skillId,
        selectedOption: selected,
        misconceptionId,
        outcome: selected ? (isCorrect ? 'correct' : 'incorrect') : 'skipped',
        hintsUsed: 0,
        helpType: 'worked_steps',
        isNewQuestion: true,
        attemptMode: selected ? 'independent' : 'skip',
        sessionType: 'mock',
        timeSpentMs: qTimeMs,
        idempotencyKey: `mock-${mockId}-${q.id}`,
      });

      touchedSkills.add(q.skillId);
    }

    // Batch-insert attempts so 180-question full UTME submission completes in milliseconds
    if (attemptRows.length > 0) {
      await db
        .insert(attempts)
        .values(attemptRows)
        .onConflictDoNothing({ target: attempts.idempotencyKey });
    }

    // Update calibration for answered questions (cap loop gracefully for huge mocks)
    const answeredForCal = sessionQuestions.filter((q) => Boolean(answers[q.id])).slice(0, 60);
    for (const q of answeredForCal) {
      const selected = answers[q.id] || null;
      await updateItemCalibrationStats(
        q.id,
        selected,
        selected === q.correctOption,
        cleanTimes[q.id] ?? 20000
      );
    }

    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    for (const sId of touchedSkills) {
      await recomputeUserSkillState(userId, sId, profile?.timezone || 'Africa/Lagos');
    }

    const pacingAudit = computePacingAudit(sessionQuestions, answers, cleanTimes);

    const now = new Date();
    const utmeEstimate = calculateUtmeScoreRange(
      [
        {
          exam: session.exam,
          subjects: session.subjects,
          submittedAt: now.toISOString(),
          scoreBreakdown: breakdown,
        },
      ],
      profile?.utmeTarget || 300
    );

    const [updated] = await db
      .update(mockSessions)
      .set({
        answers,
        flaggedIds,
        timeByQuestionMs: cleanTimes,
        submittedAt: now,
        scoreBreakdown: breakdown,
        estimatedRangeLow: utmeEstimate.rangeLow,
        estimatedRangeHigh: utmeEstimate.rangeHigh,
      })
      .where(and(eq(mockSessions.id, mockId), eq(mockSessions.userId, userId)))
      .returning();

    res.json({
      mock: updated,
      utmeEstimate,
      pacingAudit,
      // Explanations now released after submission
      questions: sanitizeMockQuestionsForClient(sessionQuestions, true),
    });
  } catch (error) {
    console.error('Mock submit error:', error);
    res.status(500).json({ error: 'Could not submit CBT mock.' });
  }
});

// ==================== PROGRESS STUDENTS CAN TRUST ====================

app.get('/api/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const allAttempts = await db
      .select()
      .from(attempts)
      .where(eq(attempts.userId, userId))
      .orderBy(desc(attempts.attemptedAt));

    const userSkillStates = await db
      .select()
      .from(skillState)
      .where(eq(skillState.userId, userId));

    const userMocks = await getUserMocks(userId);
    const allSkills = await db.select().from(skills);
    const published = await listPublishedQuestions();

    // First-attempt accuracy (only counting isNewQuestion=true and non-skipped)
    const firstAttempts = allAttempts.filter((a) => a.isNewQuestion && a.outcome !== 'skipped');
    const firstCorrect = firstAttempts.filter((a) => a.outcome === 'correct').length;

    // Recurring mistakes (>= 2 occurrences of same misconceptionId)
    const misconceptionCounts: Record<string, { count: number; skillId: string; questionId: string }> = {};
    for (const a of allAttempts) {
      if (a.outcome === 'incorrect' && a.misconceptionId) {
        if (!misconceptionCounts[a.misconceptionId]) {
          misconceptionCounts[a.misconceptionId] = {
            count: 0,
            skillId: a.skillId,
            questionId: a.questionId,
          };
        }
        misconceptionCounts[a.misconceptionId].count += 1;
      }
    }

    const recurringMistakes = Object.entries(misconceptionCounts)
      .map(([id, info]) => {
        const q = published.find((item) => item.id === info.questionId);
        const skill = allSkills.find((s) => s.id === info.skillId);
        const opt = q
          ? Object.values(q.optionExplanations).find((o) => o.misconceptionId === id)
          : null;
        return {
          misconceptionId: id,
          label: opt?.misconceptionLabel || id.replace(/_/g, ' '),
          count: info.count,
          subject: skill?.subject || '',
          skillName: skill?.name || info.skillId,
        };
      })
      .sort((a, b) => b.count - a.count);

    // Skills recalled days later (unaidedCorrectDays >= 2)
    const recalledLater = userSkillStates
      .filter((s) => (s.unaidedCorrectDays?.length || 0) >= 2)
      .map((s) => {
        const sk = allSkills.find((k) => k.id === s.skillId);
        return {
          skillId: s.skillId,
          skillName: sk?.name || s.skillId,
          subject: sk?.subject || '',
          status: s.status,
          distinctDays: s.unaidedCorrectDays.length,
          distinctQuestions: s.unaidedCorrectQuestionIds.length,
        };
      });

    // Syllabus areas not yet covered by this student
    const attemptedSkillIds = new Set(allAttempts.map((a) => a.skillId));
    const uncoveredByStudent = allSkills.filter(
      (s) =>
        (profile?.subjects || []).includes(s.subject) && !attemptedSkillIds.has(s.id)
    );

    // UTME score range (strictly gated on full 4-subject mock)
    const utmeEstimate = calculateUtmeScoreRange(
      userMocks.map((m) => ({
        exam: m.exam,
        subjects: m.subjects,
        submittedAt: m.submittedAt?.toISOString() || null,
        scoreBreakdown: m.scoreBreakdown,
      })),
      profile?.utmeTarget || 300
    );

    // WASSCE subject & marking criterion progress
    const wassceBySubject = (profile?.subjects || []).map((subject) => {
      const subjAttempts = allAttempts.filter((a) => {
        const q = published.find((item) => item.id === a.questionId);
        return q?.subject === subject;
      });
      const correct = subjAttempts.filter((a) => a.outcome === 'correct').length;
      const theoryAttempts = subjAttempts.filter((a) => a.marksTotal !== null);
      const theoryMarksEarned = theoryAttempts.reduce((acc, a) => acc + (a.marksEarned || 0), 0);
      const theoryMarksTotal = theoryAttempts.reduce((acc, a) => acc + (a.marksTotal || 0), 0);

      return {
        subject,
        targetGrade: profile?.wassceTargets?.[subject] || 'C6',
        attemptsCount: subjAttempts.length,
        correctCount: correct,
        theoryMarksEarned,
        theoryMarksTotal,
      };
    });

    // 14-day study consistency calendar strictly derived from saved attempts
    const tz = profile?.timezone || 'Africa/Lagos';
    const dayCounts = new Map<string, { total: number; correct: number }>();
    for (const a of allAttempts) {
      if (!a.attemptedAt) continue;
      const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(a.attemptedAt));
      const cur = dayCounts.get(dayKey) || { total: 0, correct: 0 };
      cur.total += 1;
      if (a.outcome === 'correct') cur.correct += 1;
      dayCounts.set(dayKey, cur);
    }

    const last14DaysActivity: Array<{
      dateIso: string;
      dayShort: string;
      dateShort: string;
      attempts: number;
      correct: number;
      isToday: boolean;
    }> = [];
    const nowMs = Date.now();
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(nowMs - offset * 24 * 60 * 60 * 1000);
      const dateIso = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d);
      const dayShort = new Intl.DateTimeFormat('en-NG', { weekday: 'short', timeZone: tz }).format(d);
      const dateShort = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', timeZone: tz }).format(d);
      const stats = dayCounts.get(dateIso) || { total: 0, correct: 0 };
      last14DaysActivity.push({
        dateIso,
        dayShort,
        dateShort,
        attempts: stats.total,
        correct: stats.correct,
        isToday: offset === 0,
      });
    }

    // Per-subject mastery distribution across syllabus skills
    const stateBySkillId = new Map(userSkillStates.map((s) => [s.skillId, s.status]));
    const studentSubjectsList =
      Array.isArray(profile?.subjects) && profile.subjects.length > 0
        ? profile.subjects
        : Array.from(new Set(allSkills.map((s) => s.subject))).slice(0, 4);

    const subjectMasteryBars = studentSubjectsList.map((subject) => {
      const subjSkills = allSkills.filter((sk) => sk.subject === subject);
      let mastered = 0;
      let strong = 0;
      let developing = 0;
      let priority = 0;
      let stillToCheck = 0;
      for (const sk of subjSkills) {
        const st = stateBySkillId.get(sk.id) || 'still_to_check';
        if (st === 'mastered') mastered += 1;
        else if (st === 'strong') strong += 1;
        else if (st === 'developing') developing += 1;
        else if (st === 'priority') priority += 1;
        else stillToCheck += 1;
      }
      return {
        subject,
        totalSkills: subjSkills.length,
        mastered,
        strong,
        developing,
        priority,
        stillToCheck,
      };
    });

    res.json({
      firstAttemptAccuracy: {
        correct: firstCorrect,
        total: firstAttempts.length,
        label:
          firstAttempts.length > 0
            ? `${firstCorrect} of ${firstAttempts.length} correct (${Math.round((firstCorrect / firstAttempts.length) * 100)}%)`
            : 'No independent attempts recorded yet',
      },
      recurringMistakes,
      recalledLater,
      uncoveredByStudent,
      skillStates: userSkillStates.map((s) => ({
        ...s,
        skill: allSkills.find((k) => k.id === s.skillId) || null,
      })),
      utmeEstimate,
      wassceBySubject,
      last14DaysActivity,
      subjectMasteryBars,
      completedMocksCount: userMocks.filter((m) => m.submittedAt !== null).length,
    });
  } catch (error) {
    console.error('Progress error:', error);
    res.status(500).json({ error: 'Could not compute progress report.' });
  }
});

// ==================== SHAREABLE PARENT WEEKLY PROGRESS REPORT LINKS ====================

app.get('/api/progress/share-links', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const now = new Date();
    const rows = await db
      .select()
      .from(parentReportShares)
      .where(
        and(
          eq(parentReportShares.userId, userId),
          isNull(parentReportShares.revokedAt),
          gt(parentReportShares.expiresAt, now)
        )
      )
      .orderBy(desc(parentReportShares.createdAt))
      .limit(10);

    res.json({
      links: rows.map((r) => ({
        id: r.id,
        token: r.token,
        label: r.label,
        expiresAt: r.expiresAt.toISOString(),
        lastViewedAt: r.lastViewedAt ? r.lastViewedAt.toISOString() : null,
        viewCount: r.viewCount,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('List parent share links error:', error);
    res.status(500).json({ error: 'Could not load parent report links.' });
  }
});

app.post('/api/progress/share-links', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const now = new Date();

    const activeLinks = await db
      .select({ id: parentReportShares.id })
      .from(parentReportShares)
      .where(
        and(
          eq(parentReportShares.userId, userId),
          isNull(parentReportShares.revokedAt),
          gt(parentReportShares.expiresAt, now)
        )
      );

    if (activeLinks.length >= 5) {
      return res.status(400).json({
        error: 'You already have 5 active parent report links. Revoke an older link before creating a new one.',
      });
    }

    const rawDays = Number(req.body?.expiresInDays);
    const expiresInDays = [7, 30, 90].includes(rawDays) ? rawDays : 30;
    const rawLabel = typeof req.body?.label === 'string' ? req.body.label.trim() : '';
    const label = rawLabel.length > 0 ? rawLabel.slice(0, 60) : 'Weekly Parent Report';

    const token = crypto.randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

    const [created] = await db
      .insert(parentReportShares)
      .values({
        userId,
        token,
        label,
        expiresAt,
      })
      .returning();

    res.status(201).json({
      link: {
        id: created.id,
        token: created.token,
        label: created.label,
        expiresAt: created.expiresAt.toISOString(),
        lastViewedAt: null,
        viewCount: 0,
        createdAt: created.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Create parent share link error:', error);
    res.status(500).json({ error: 'Could not create parent report link.' });
  }
});

app.delete('/api/progress/share-links/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const linkId = Number(req.params.id);
    if (!Number.isInteger(linkId) || linkId <= 0) {
      return res.status(400).json({ error: 'Invalid link ID.' });
    }

    const [existing] = await db
      .select()
      .from(parentReportShares)
      .where(eq(parentReportShares.id, linkId))
      .limit(1);

    if (!existing) {
      return res.status(404).json({ error: 'Share link not found.' });
    }
    if (existing.userId !== req.authUser!.id) {
      return res.status(403).json({ error: 'You can only revoke your own parent report links.' });
    }

    await db
      .update(parentReportShares)
      .set({ revokedAt: new Date() })
      .where(eq(parentReportShares.id, linkId));

    res.json({ revoked: true, id: linkId });
  } catch (error) {
    console.error('Revoke parent share link error:', error);
    res.status(500).json({ error: 'Could not revoke parent report link.' });
  }
});

app.get('/api/public/parent-report/:token', async (req, res) => {
  try {
    await ensureSeeded();
    const token = String(req.params.token || '').trim();
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) {
      return res.status(404).json({ error: 'This parent progress report link is invalid or has expired.' });
    }

    const now = new Date();
    const [share] = await db
      .select()
      .from(parentReportShares)
      .where(
        and(
          eq(parentReportShares.token, token),
          isNull(parentReportShares.revokedAt),
          gt(parentReportShares.expiresAt, now)
        )
      )
      .limit(1);

    if (!share) {
      return res.status(404).json({
        error: 'This parent progress report link has expired or been revoked by the student.',
      });
    }

    // Increment view analytics cleanly
    await db
      .update(parentReportShares)
      .set({
        viewCount: (share.viewCount || 0) + 1,
        lastViewedAt: now,
      })
      .where(eq(parentReportShares.id, share.id));

    const [student] = await db
      .select({ id: users.id, firstName: users.firstName })
      .from(users)
      .where(eq(users.id, share.userId))
      .limit(1);

    if (!student) {
      return res.status(404).json({ error: 'Student report unavailable.' });
    }

    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, student.id))
      .limit(1);

    const allAttempts = await db
      .select()
      .from(attempts)
      .where(eq(attempts.userId, student.id))
      .orderBy(desc(attempts.attemptedAt));

    const userSkillStates = await db
      .select()
      .from(skillState)
      .where(eq(skillState.userId, student.id));

    const userMocks = await getUserMocks(student.id);
    const allSkills = await db.select().from(skills);
    const published = await listPublishedQuestions();

    const firstAttempts = allAttempts.filter((a) => a.isNewQuestion && a.outcome !== 'skipped');
    const firstCorrect = firstAttempts.filter((a) => a.outcome === 'correct').length;

    const misconceptionCounts: Record<string, { count: number; skillId: string; questionId: string }> = {};
    for (const a of allAttempts) {
      if (a.outcome === 'incorrect' && a.misconceptionId) {
        if (!misconceptionCounts[a.misconceptionId]) {
          misconceptionCounts[a.misconceptionId] = {
            count: 0,
            skillId: a.skillId,
            questionId: a.questionId,
          };
        }
        misconceptionCounts[a.misconceptionId].count += 1;
      }
    }

    const topFocusAreas = Object.entries(misconceptionCounts)
      .map(([id, info]) => {
        const q = published.find((item) => item.id === info.questionId);
        const skill = allSkills.find((s) => s.id === info.skillId);
        const opt = q
          ? Object.values(q.optionExplanations).find((o) => o.misconceptionId === id)
          : null;
        return {
          label: opt?.misconceptionLabel || id.replace(/_/g, ' '),
          count: info.count,
          subject: skill?.subject || '',
          skillName: skill?.name || info.skillId,
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    const recalledLaterCount = userSkillStates.filter(
      (s) => (s.unaidedCorrectDays?.length || 0) >= 2
    ).length;

    const utmeEstimate = calculateUtmeScoreRange(
      userMocks.map((m) => ({
        exam: m.exam,
        subjects: m.subjects,
        submittedAt: m.submittedAt?.toISOString() || null,
        scoreBreakdown: m.scoreBreakdown,
      })),
      profile?.utmeTarget || 300
    );

    const tz = profile?.timezone || 'Africa/Lagos';
    const dayCounts = new Map<string, { total: number; correct: number }>();
    for (const a of allAttempts) {
      if (!a.attemptedAt) continue;
      const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(a.attemptedAt));
      const cur = dayCounts.get(dayKey) || { total: 0, correct: 0 };
      cur.total += 1;
      if (a.outcome === 'correct') cur.correct += 1;
      dayCounts.set(dayKey, cur);
    }

    const last14DaysActivity = [];
    const nowMs = Date.now();
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(nowMs - offset * 24 * 60 * 60 * 1000);
      const dateIso = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d);
      const dayShort = new Intl.DateTimeFormat('en-NG', { weekday: 'short', timeZone: tz }).format(d);
      const dateShort = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', timeZone: tz }).format(d);
      const stats = dayCounts.get(dateIso) || { total: 0, correct: 0 };
      last14DaysActivity.push({
        dateIso,
        dayShort,
        dateShort,
        attempts: stats.total,
        correct: stats.correct,
        isToday: offset === 0,
      });
    }

    const stateBySkillId = new Map(userSkillStates.map((s) => [s.skillId, s.status]));
    const studentSubjectsList =
      Array.isArray(profile?.subjects) && profile.subjects.length > 0
        ? profile.subjects
        : Array.from(new Set(allSkills.map((s) => s.subject))).slice(0, 4);

    const subjectMasteryBars = studentSubjectsList.map((subject) => {
      const subjSkills = allSkills.filter((sk) => sk.subject === subject);
      let mastered = 0;
      let strong = 0;
      let developing = 0;
      let priority = 0;
      let stillToCheck = 0;
      for (const sk of subjSkills) {
        const st = stateBySkillId.get(sk.id) || 'still_to_check';
        if (st === 'mastered') mastered += 1;
        else if (st === 'strong') strong += 1;
        else if (st === 'developing') developing += 1;
        else if (st === 'priority') priority += 1;
        else stillToCheck += 1;
      }
      return {
        subject,
        totalSkills: subjSkills.length,
        mastered,
        strong,
        developing,
        priority,
        stillToCheck,
      };
    });

    const activeDays14d = last14DaysActivity.filter((d) => d.attempts > 0).length;
    const questionsLast7d = last14DaysActivity
      .slice(-7)
      .reduce((sum, d) => sum + d.attempts, 0);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      reportLabel: share.label,
      generatedAt: now.toISOString(),
      expiresAt: share.expiresAt.toISOString(),
      student: {
        firstName: student.firstName,
        exams: profile?.exams || ['UTME'],
        subjects: studentSubjectsList,
        utmeTarget: profile?.utmeTarget || 300,
        dailyMinutesGoal: profile?.dailyMinutes || 20,
      },
      summary: {
        firstAttemptAccuracyLabel:
          firstAttempts.length > 0
            ? `${firstCorrect} of ${firstAttempts.length} correct (${Math.round((firstCorrect / firstAttempts.length) * 100)}%)`
            : 'Just getting started',
        firstAttemptPct:
          firstAttempts.length > 0 ? Math.round((firstCorrect / firstAttempts.length) * 100) : null,
        activeDays14d,
        questionsLast7d,
        recalledLaterCount,
        completedMocksCount: userMocks.filter((m) => m.submittedAt !== null).length,
      },
      utmeEstimate,
      last14DaysActivity,
      subjectMasteryBars,
      topFocusAreas,
    });
  } catch (error) {
    console.error('Public parent report error:', error);
    res.status(500).json({ error: 'Could not load parent progress report.' });
  }
});

// ==================== ADMIN CONTENT INTEGRITY & TEACHER MARKING QUEUE ====================

app.get('/api/admin/content', requireAuth, requireTeacherOrAdmin, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const allItems = await listAllQuestionsAdmin();
    const statsRows = await db.select().from(itemStats);
    const statsMap = new Map(statsRows.map((s) => [s.questionId, s]));
    const questionMap = new Map(allItems.map((q) => [q.id, q]));

    const subjectCounts: Record<string, number> = {};
    const statusCounts: Record<string, number> = { draft: 0, verified: 0, published: 0 };
    for (const q of allItems) {
      if (q.status === 'published') {
        subjectCounts[q.subject] = (subjectCounts[q.subject] || 0) + 1;
      }
      statusCounts[q.status] = (statusCounts[q.status] || 0) + 1;
    }

    // Prioritize drafts/verified + flagship items first, capped at 80 rows for instant UI rendering
    const filterSubj = typeof req.query.subject === 'string' && req.query.subject !== 'all' ? req.query.subject : null;
    const filterStatus = typeof req.query.status === 'string' && req.query.status !== 'all' ? req.query.status : null;
    let displayPool = allItems;
    if (filterSubj) displayPool = displayPool.filter((q) => q.subject === filterSubj);
    if (filterStatus) displayPool = displayPool.filter((q) => q.status === filterStatus);

    const prioritized = [...displayPool].sort((a, b) => {
      const aPending = a.status !== 'published' ? 0 : 1;
      const bPending = b.status !== 'published' ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      const aGen = a.id.startsWith('q_gen_') ? 1 : 0;
      const bGen = b.id.startsWith('q_gen_') ? 1 : 0;
      return aGen - bGen;
    });

    const itemsWithCalibration = prioritized.slice(0, 80).map((q) => {
      const st = statsMap.get(q.id);
      const calibration = evaluateItemCalibration({
        questionId: q.id,
        attemptsCount: st?.attemptsCount || 0,
        correctCount: st?.correctCount || 0,
        optionDistribution: st?.optionDistribution || {},
        medianTimeMs: st?.medianTimeMs || 0,
        correctOption: q.correctOption,
      });
      return { ...q, calibration };
    });

    // Fetch flagged WASSCE theory scripts (and recently reviewed ones) joined with student & question metadata
    const allUsers = await db.select().from(users);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const allSkills = await db.select().from(skills);
    const skillMap = new Map(allSkills.map((s) => [s.id, s]));

    const allAttemptsRows = await db
      .select()
      .from(attempts)
      .orderBy(desc(attempts.attemptedAt))
      .limit(400);

    const flaggedTheoryScripts = allAttemptsRows
      .filter((a) => a.teacherReviewFlag || a.teacherReviewedAt !== null)
      .slice(0, 25)
      .map((a) => {
        const student = userMap.get(a.userId);
        const q = questionMap.get(a.questionId);
        return {
          attemptId: a.id,
          userId: a.userId,
          studentName: student?.firstName || 'Student',
          studentEmail: student?.email || '',
          questionId: a.questionId,
          subject: q?.subject || '',
          topic: q?.topic || '',
          stem: q?.stem || '',
          markingScheme: q?.markingScheme || [],
          workedSolution: q?.workedSolution || '',
          writtenWork: a.writtenWork || '',
          marksEarned: a.marksEarned ?? 0,
          marksTotal: a.marksTotal ?? 3,
          teacherReviewFlag: a.teacherReviewFlag,
          teacherFeedback: a.teacherFeedback || '',
          teacherReviewedBy: a.teacherReviewedBy || null,
          teacherReviewedAt: a.teacherReviewedAt?.toISOString() || null,
          attemptedAt: a.attemptedAt.toISOString(),
        };
      });

    // Aggregate class-wide misconceptions heatmap across all student attempts
    const misconceptionCounts = new Map<
      string,
      { misconceptionId: string; label: string; subject: string; skillName: string; count: number; uniqueStudents: Set<number> }
    >();
    for (const a of allAttemptsRows) {
      if (a.outcome !== 'incorrect' || !a.misconceptionId) continue;
      const q = questionMap.get(a.questionId);
      const sk = skillMap.get(a.skillId);
      const exp = a.selectedOption && q?.optionExplanations ? q.optionExplanations[a.selectedOption] : null;
      const key = a.misconceptionId;
      const existing = misconceptionCounts.get(key) || {
        misconceptionId: key,
        label: exp?.misconceptionLabel || key.replace(/_/g, ' '),
        subject: q?.subject || sk?.subject || 'General',
        skillName: sk?.name || a.skillId,
        count: 0,
        uniqueStudents: new Set<number>(),
      };
      existing.count += 1;
      existing.uniqueStudents.add(a.userId);
      misconceptionCounts.set(key, existing);
    }

    const classMisconceptions = Array.from(misconceptionCounts.values())
      .map((m) => ({
        misconceptionId: m.misconceptionId,
        label: m.label,
        subject: m.subject,
        skillName: m.skillName,
        occurrences: m.count,
        affectedStudents: m.uniqueStudents.size,
      }))
      .sort((a, b) => b.occurrences - a.occurrences)
      .slice(0, 10);

    const pendingFlaggedCount = flaggedTheoryScripts.filter((s) => s.teacherReviewFlag).length;

    res.json({
      questions: itemsWithCalibration,
      totalQuestionsCount: allItems.length,
      subjectCounts,
      statusCounts,
      flaggedTheoryCount: pendingFlaggedCount,
      flaggedTheoryScripts,
      classMisconceptions,
    });
  } catch (error) {
    console.error('Admin content error:', error);
    res.status(500).json({ error: 'Could not load content governance dashboard.' });
  }
});

app.patch(
  '/api/admin/theory-reviews/:attemptId',
  requireAuth,
  requireTeacherOrAdmin,
  async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const attemptId = Number(req.params.attemptId);
      if (!Number.isInteger(attemptId) || attemptId <= 0) {
        return res.status(400).json({ error: 'Invalid attemptId.' });
      }
      const { marksEarned, teacherFeedback, resolveFlag = true } = req.body || {};

      const [existing] = await db
        .select()
        .from(attempts)
        .where(eq(attempts.id, attemptId))
        .limit(1);
      if (!existing) {
        return res.status(404).json({ error: 'Theory attempt not found.' });
      }

      const maxMarks = existing.marksTotal ?? 3;
      const numericMarks = Math.max(0, Math.min(maxMarks, Number(marksEarned)));
      if (Number.isNaN(numericMarks)) {
        return res.status(400).json({ error: 'marksEarned must be a valid number.' });
      }

      const nextOutcome: AttemptOutcome = numericMarks >= maxMarks ? 'correct' : 'incorrect';

      const [updated] = await db
        .update(attempts)
        .set({
          marksEarned: numericMarks,
          outcome: nextOutcome,
          teacherFeedback: typeof teacherFeedback === 'string' ? teacherFeedback.trim() : null,
          teacherReviewedBy: req.authUser!.firstName,
          teacherReviewedAt: new Date(),
          teacherReviewFlag: resolveFlag ? false : existing.teacherReviewFlag,
        })
        .where(eq(attempts.id, attemptId))
        .returning();

      const [profile] = await db
        .select()
        .from(studentProfiles)
        .where(eq(studentProfiles.userId, existing.userId))
        .limit(1);

      await recomputeUserSkillState(
        existing.userId,
        existing.skillId,
        profile?.timezone || 'Africa/Lagos'
      );

      res.json({ attempt: updated });
    } catch (error) {
      console.error('Teacher theory review error:', error);
      res.status(500).json({ error: 'Could not save teacher marking update.' });
    }
  }
);

app.post('/api/admin/import-past-question', requireAuth, requireTeacherOrAdmin, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const {
      subject,
      topic,
      skillId,
      exam,
      year,
      paper,
      questionNo,
      rightsStatus,
      stem,
      options,
      correctOption,
      workedSolution,
      plainEnglish,
      cue,
      analogy,
      syllabusRef,
    } = req.body || {};

    if (!subject || !skillId || !stem || !correctOption || !year || !paper) {
      return res.status(400).json({
        error: 'Past questions require subject, skillId, exam year, paper, stem, and verified answer key.',
      });
    }

    const id = `past_${exam.toLowerCase()}_${year}_${Date.now()}`;
    const optExps: Record<string, any> = {};
    for (const key of Object.keys(options || {})) {
      optExps[key] = {
        option: key,
        label: options[key],
        represents:
          key === correctOption
            ? 'Verified correct answer key.'
            : `Distractor option ${key} awaiting detailed misconception tagging.`,
        whatRight: key === correctOption ? 'Correct final value.' : 'Attempted the question.',
        whereBroke: key === correctOption ? 'None.' : 'Review the worked solution step carefully.',
        misconceptionId: key === correctOption ? null : `past_${id}_${key.toLowerCase()}`,
        misconceptionLabel: key === correctOption ? null : `Distractor ${key} selected`,
      };
    }

    // Past questions ALWAYS enter as 'draft'; without rightsStatus they CANNOT be published!
    const [created] = await db
      .insert(questions)
      .values({
        id,
        subject,
        topic: topic || 'General',
        skillId,
        exam: exam || 'UTME',
        format: exam === 'WASSCE' ? 'wassce_objective' : 'utme_objective',
        difficulty: 2,
        stem,
        options,
        correctOption,
        optionExplanations: optExps,
        workedSolution: workedSolution || 'Verified answer key supplied during import.',
        plainEnglish: plainEnglish || 'Follow the syllabus steps carefully.',
        cue: cue || 'Check units and question wording.',
        analogy: analogy || 'Relate the quantities to everyday Nigerian measurements.',
        diagramNote: '',
        sourceType: 'licensed_past_question',
        year: Number(year),
        paper: String(paper),
        questionNo: questionNo ? Number(questionNo) : null,
        rightsStatus: rightsStatus ? String(rightsStatus).trim() : null,
        verifiedBy: req.authUser!.firstName,
        secondReviewer: null,
        verifiedAt: null,
        syllabusRef: syllabusRef || 'SYLLABUS-PENDING',
        status: 'draft',
      })
      .returning();

    invalidateQuestionsCache();
    res.status(201).json({
      question: mapQuestionRow(created),
      rightsGateMessage: created.rightsStatus
        ? 'Saved as draft. Needs second-person verification before publishing.'
        : 'Saved as UNPUBLISHED draft. Rights status is empty — publishing is blocked until rights clearance is entered.',
    });
  } catch (error) {
    console.error('Import past question error:', error);
    res.status(500).json({ error: 'Failed to import past question.' });
  }
});

async function importLicensedPastPaperItems(params: {
  rawItems: RawPastPaperImportItem[];
  defaultRightsStatus: string;
  secondReviewer: string;
  publishNow: boolean;
  verifierFirstName: string;
}) {
  const { rawItems, defaultRightsStatus, secondReviewer, publishNow, verifierFirstName } = params;
  const dbSkills = await db.select().from(skills);
  const allSkillsSource = dbSkills.length > 0 ? dbSkills : SEED_SKILLS;
  const skillById = new Map(allSkillsSource.map((s) => [s.id, s]));
  const skillsBySubject = new Map<string, typeof allSkillsSource>();
  for (const sk of allSkillsSource) {
    const list = skillsBySubject.get(sk.subject.toLowerCase()) || [];
    list.push(sk);
    skillsBySubject.set(sk.subject.toLowerCase(), list);
  }

  const toInsert: Array<typeof questions.$inferInsert> = [];
  const skipped: Array<{ index: number; reason: string }> = [];
  const batchStamp = Date.now();

  for (let i = 0; i < rawItems.length; i += 1) {
    const item = rawItems[i] || {};
    const exam = String(item.exam || 'UTME').toUpperCase() === 'WASSCE' ? 'WASSCE' : 'UTME';
    const subjectRaw = String(item.subject || '').trim();
    const yearNum = Number(item.year);
    const stem = String(item.stem || '').trim();
    const opts = item.options;
    const correctOption = String(item.correctOption || '').trim().toUpperCase();

    if (!subjectRaw || !stem || !Number.isInteger(yearNum) || yearNum < 1978 || yearNum > 2030) {
      skipped.push({ index: i, reason: 'Missing valid subject, year (1978–2030), or stem.' });
      continue;
    }
    if (!opts || typeof opts !== 'object' || !opts[correctOption]) {
      skipped.push({ index: i, reason: 'Missing options object or matching correctOption key (A–D).' });
      continue;
    }

    let matchedSkill = item.skillId ? skillById.get(String(item.skillId)) : undefined;
    if (!matchedSkill) {
      const subjectSkills = skillsBySubject.get(subjectRaw.toLowerCase()) || [];
      const topicLower = String(item.topic || '').toLowerCase();
      matchedSkill =
        subjectSkills.find((sk) => topicLower && sk.topic.toLowerCase().includes(topicLower)) ||
        subjectSkills[0];
    }
    if (!matchedSkill) {
      skipped.push({ index: i, reason: `Unsupported subject "${subjectRaw}".` });
      continue;
    }

    const itemRights = String(item.rightsStatus || defaultRightsStatus).trim();
    const canPublish = publishNow && Boolean(itemRights) && Boolean(secondReviewer);
    const id = `past_${exam.toLowerCase()}_${yearNum}_${batchStamp}_${i}`;

    const optExps: Record<string, any> = {};
    for (const key of Object.keys(opts)) {
      optExps[key] = {
        option: key,
        label: String(opts[key]),
        represents:
          key === correctOption
            ? 'Verified official answer key.'
            : `Distractor ${key} from ${exam} ${yearNum}.`,
        whatRight: key === correctOption ? 'Correct final answer.' : 'Attempted the question.',
        whereBroke:
          key === correctOption ? 'None.' : 'Review the worked solution and syllabus rule.',
        misconceptionId: key === correctOption ? null : `past_${id}_${key.toLowerCase()}`,
        misconceptionLabel: key === correctOption ? null : `Missed ${matchedSkill.topic} (${exam} ${yearNum})`,
      };
    }

    toInsert.push({
      id,
      subject: matchedSkill.subject,
      topic: String(item.topic || matchedSkill.topic),
      skillId: matchedSkill.id,
      exam,
      format: exam === 'WASSCE' ? 'wassce_objective' : 'utme_objective',
      difficulty: Number(item.difficulty) >= 1 && Number(item.difficulty) <= 3 ? Number(item.difficulty) : 2,
      stem,
      options: opts,
      correctOption,
      optionExplanations: optExps,
      workedSolution: String(item.workedSolution || 'Verified answer key supplied during licensed archive import.'),
      plainEnglish: String(item.plainEnglish || `Applies ${matchedSkill.name}.`),
      cue: String(item.cue || `Check ${matchedSkill.topic} key definitions and units carefully.`),
      analogy: String(item.analogy || 'Connect the rule to everyday Nigerian exam examples.'),
      diagramNote: '',
      sourceType: 'licensed_past_question',
      year: yearNum,
      paper: String(item.paper || `${exam} ${matchedSkill.subject} ${yearNum} Paper I`),
      questionNo: item.questionNo ? Number(item.questionNo) : i + 1,
      rightsStatus: itemRights || null,
      verifiedBy: verifierFirstName,
      secondReviewer: canPublish ? secondReviewer : null,
      verifiedAt: canPublish ? new Date() : null,
      syllabusRef: matchedSkill.syllabusRef,
      status: canPublish ? 'published' : 'draft',
    });
  }

  if (toInsert.length > 0) {
    await db.insert(questions).values(toInsert).onConflictDoNothing({ target: questions.id });
    invalidateQuestionsCache();
  }

  const publishedCount = toInsert.filter((q) => q.status === 'published').length;
  const draftCount = toInsert.length - publishedCount;
  return {
    importedCount: toInsert.length,
    publishedCount,
    draftCount,
    skippedCount: skipped.length,
    skipped: skipped.slice(0, 10),
    importedIds: toInsert.map((q) => q.id),
    message:
      publishedCount > 0
        ? `Imported and published ${publishedCount} licensed past question(s) (second-reviewed by ${secondReviewer}).`
        : `Imported ${draftCount} past question(s) as UNPUBLISHED drafts. Supply both Rights Clearance and Second Reviewer to publish.`,
  };
}

app.post(
  '/api/admin/import-past-papers-bulk',
  requireAuth,
  requireTeacherOrAdmin,
  async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const csvText = typeof req.body?.csvText === 'string' ? req.body.csvText.trim() : '';
      let rawItems: RawPastPaperImportItem[] = [];
      let sourceFormat: 'json' | 'csv' = 'json';

      if (csvText) {
        sourceFormat = 'csv';
        const parsedCsv = parsePastPaperCsv(csvText);
        if (parsedCsv.error || parsedCsv.items.length === 0) {
          return res.status(400).json({
            error: parsedCsv.error || 'No valid rows found in the uploaded CSV spreadsheet.',
          });
        }
        rawItems = parsedCsv.items;
      } else if (Array.isArray(req.body?.items)) {
        rawItems = req.body.items;
      }

      const defaultRightsStatus = String(req.body?.rightsStatus || '').trim();
      const secondReviewer = String(req.body?.secondReviewer || '').trim();
      const publishNow = Boolean(req.body?.publishIfCleared);

      if (rawItems.length === 0) {
        return res.status(400).json({
          error: 'Provide a non-empty JSON array in "items" or spreadsheet rows in "csvText".',
        });
      }
      if (rawItems.length > 500) {
        return res.status(400).json({
          error: 'Import at most 500 licensed past questions per batch.',
        });
      }

      const result = await importLicensedPastPaperItems({
        rawItems,
        defaultRightsStatus,
        secondReviewer,
        publishNow,
        verifierFirstName: req.authUser!.firstName,
      });

      res.status(201).json({ ...result, sourceFormat });
    } catch (error) {
      console.error('Bulk import past papers error:', error);
      res.status(500).json({ error: 'Failed to import bulk past questions.' });
    }
  }
);

app.get(
  '/api/admin/licensed-api-status',
  requireAuth,
  requireTeacherOrAdmin,
  (_req: AuthRequest, res) => {
    res.json({
      alocConfigured: Boolean(
        (process.env.ALOC_ACCESS_TOKEN && process.env.ALOC_ACCESS_TOKEN.trim()) ||
          (process.env.ALOC_API_KEY && process.env.ALOC_API_KEY.trim())
      ),
      sdashConfigured: Boolean(process.env.SDASH_API_KEY && process.env.SDASH_API_KEY.trim()),
    });
  }
);

app.post(
  '/api/admin/sync-licensed-api',
  requireAuth,
  requireTeacherOrAdmin,
  async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const provider = req.body?.provider === 'sdash' ? 'sdash' : 'aloc';
      const exam: 'UTME' | 'WASSCE' =
        String(req.body?.exam || 'UTME').toUpperCase() === 'WASSCE' ? 'WASSCE' : 'UTME';
      const subject = String(req.body?.subject || 'Physics').trim();
      const year = Number(req.body?.year) || 2024;
      const rightsStatus = String(req.body?.rightsStatus || '').trim();
      const secondReviewer = String(req.body?.secondReviewer || '').trim();
      const publishIfCleared = Boolean(req.body?.publishIfCleared);

      if (!Number.isInteger(year) || year < 2000 || year > 2026) {
        return res.status(400).json({ error: 'Year must be between 2000 and 2026.' });
      }

      if (provider === 'aloc') {
        const token = (process.env.ALOC_ACCESS_TOKEN || process.env.ALOC_API_KEY || '').trim();
        if (!token) {
          return res.status(400).json({
            error:
              'ALOC Station API key is not configured on the server. Set ALOC_ACCESS_TOKEN in server environment variables (get a key at https://aloc.com.ng/dashboard/keys) to enable direct ALOC sync.',
          });
        }
        const slug = mapSubjectToAlocSlug(subject);
        const isStationKey = token.toLowerCase().startsWith('aloc_');
        const alocBase = (process.env.ALOC_BASE_URL || 'https://dev.aloc.com.ng/api/v1').replace(/\/+$/, '');
        const stationUrl = `${alocBase}/questions?subject=${encodeURIComponent(slug)}&examType=${exam === 'WASSCE' ? 'waec' : 'jamb'}&year=${year}&limit=50`;
        const legacyUrl = `https://questions.aloc.com.ng/api/v2/m?subject=${encodeURIComponent(slug)}&year=${year}&type=${exam === 'WASSCE' ? 'wassce' : 'utme'}`;

        const attemptsToTry: Array<{ url: string; headers: Record<string, string> }> = isStationKey
          ? [
              { url: stationUrl, headers: { Accept: 'application/json', 'X-API-Key': token } },
              { url: legacyUrl, headers: { Accept: 'application/json', AccessToken: token } },
            ]
          : [
              { url: legacyUrl, headers: { Accept: 'application/json', AccessToken: token } },
              { url: stationUrl, headers: { Accept: 'application/json', 'X-API-Key': token } },
            ];

        let upstream: Response | null = null;
        for (const candidate of attemptsToTry) {
          const resp = await fetch(candidate.url, {
            headers: candidate.headers,
            signal: AbortSignal.timeout(12000),
          });
          upstream = resp;
          if (resp.ok) break;
        }

        if (!upstream || !upstream.ok) {
          return res.status(502).json({
            error: `ALOC Station API returned HTTP ${upstream?.status ?? 502}. Confirm your ALOC_ACCESS_TOKEN at https://aloc.com.ng/dashboard/keys and check quota/year availability.`,
          });
        }
        const payload = await upstream.json();
        const normalized = normalizeLicensedApiItems('aloc', payload, { exam, subject, year });
        if (normalized.length === 0) {
          return res.status(404).json({
            error: `ALOC returned 0 parseable questions for ${exam} ${subject} ${year}.`,
          });
        }
        const result = await importLicensedPastPaperItems({
          rawItems: normalized.slice(0, 500),
          defaultRightsStatus: rightsStatus || `ALOC Commercial API Sync (${exam} ${year})`,
          secondReviewer,
          publishNow: publishIfCleared,
          verifierFirstName: req.authUser!.firstName,
        });
        return res.status(201).json({ ...result, provider: 'aloc', fetchedCount: normalized.length });
      } else {
        const apiKey = process.env.SDASH_API_KEY?.trim();
        if (!apiKey) {
          return res.status(400).json({
            error:
              'SdashAPI key is not configured on the server. Set SDASH_API_KEY in server environment variables (get a key at https://sdashapi.com) to enable direct SdashAPI sync.',
          });
        }
        const slug = mapSubjectToAlocSlug(subject);
        const sdashType = exam === 'WASSCE' ? 'wassce' : 'utme';
        const url = `https://www.sdashapi.com/api/v4/q?subject=${encodeURIComponent(slug)}&type=${sdashType}&year=${year}&limit=50`;
        const upstream = await fetch(url, {
          headers: {
            Accept: 'application/json',
            AccessToken: apiKey,
            Authorization: `Bearer ${apiKey}`,
          },
          signal: AbortSignal.timeout(12000),
        });
        if (!upstream.ok) {
          return res.status(502).json({
            error: `SdashAPI v4 returned HTTP ${upstream.status}. Confirm your SDASH_API_KEY at https://sdashapi.com and check subscription/year availability.`,
          });
        }
        const payload = await upstream.json();
        const normalized = normalizeLicensedApiItems('sdash', payload, { exam, subject, year });
        if (normalized.length === 0) {
          return res.status(404).json({
            error: `SdashAPI returned 0 parseable questions for ${exam} ${subject} ${year}.`,
          });
        }
        const result = await importLicensedPastPaperItems({
          rawItems: normalized.slice(0, 500),
          defaultRightsStatus: rightsStatus || `SdashAPI Licensed Sync (${exam} ${year})`,
          secondReviewer,
          publishNow: publishIfCleared,
          verifierFirstName: req.authUser!.firstName,
        });
        return res.status(201).json({ ...result, provider: 'sdash', fetchedCount: normalized.length });
      }
    } catch (error: any) {
      console.error('Licensed API sync error:', error);
      res.status(502).json({
        error: error?.message || 'Could not reach the licensed past-question API provider.',
      });
    }
  }
);

app.post('/api/admin/generate-math-variant', requireAuth, requireTeacherOrAdmin, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const { kind } = req.body || {};
    let variant;
    if (kind === 'quadratic') {
      variant = generateQuadraticVariant({
        a: Number(req.body.a) || 2,
        root1: Number(req.body.root1) || 4,
        root2Numerator: Number(req.body.root2Numerator) || -3,
      });
    } else if (kind === 'kinematics') {
      variant = generateKinematicsVariant({
        accel: Number(req.body.accel) || 4,
        timeSec: Number(req.body.timeSec) || 6,
      });
    } else if (kind === 'ohms_law') {
      variant = generateOhmsLawVariant({
        voltage: Number(req.body.voltage) || 12,
        r1: Number(req.body.r1) || 6,
        r2: Number(req.body.r2) || 3,
        mode: req.body.mode === 'series' ? 'series' : 'parallel',
      });
    } else if (kind === 'mole') {
      const allowedCompounds = ['Na2CO3', 'CaCO3', 'NaOH', 'H2SO4'] as const;
      const compound = (allowedCompounds.includes(req.body.compound)
        ? req.body.compound
        : 'Na2CO3') as (typeof allowedCompounds)[number];
      variant = generateMoleVariant({
        compound,
        moles: Number(req.body.moles) || 0.25,
      });
    } else {
      const basePrime = ([2, 3, 5, 7].includes(Number(req.body.basePrime))
        ? Number(req.body.basePrime)
        : 5) as 2 | 3 | 5 | 7;
      const exponent = (Number(req.body.exponent) === 2 ? 2 : 3) as 2 | 3;
      const powerOfTen = ([2, 3, 4].includes(Number(req.body.powerOfTen))
        ? Number(req.body.powerOfTen)
        : 3) as 2 | 3 | 4;
      variant = generateLogarithmVariant({ basePrime, exponent, powerOfTen });
    }

    await db
      .insert(questions)
      .values({
        id: variant.id,
        subject: variant.subject,
        topic: variant.topic,
        skillId: variant.skillId,
        exam: variant.exam,
        format: variant.format,
        difficulty: variant.difficulty,
        stem: variant.stem,
        options: variant.options,
        correctOption: variant.correctOption,
        optionExplanations: variant.optionExplanations,
        workedSolution: variant.workedSolution,
        alternativeMethods: variant.alternativeMethods || [],
        plainEnglish: variant.plainEnglish,
        cue: variant.cue,
        analogy: variant.analogy,
        diagramNote: variant.diagramNote,
        markingScheme: variant.markingScheme,
        twinQuestionId: variant.twinQuestionId,
        sourceType: variant.sourceType,
        year: null,
        paper: null,
        questionNo: null,
        rightsStatus: variant.rightsStatus,
        verifiedBy: variant.verifiedBy,
        secondReviewer: null,
        verifiedAt: null,
        syllabusRef: variant.syllabusRef,
        status: 'draft',
      })
      .onConflictDoNothing({ target: questions.id });

    invalidateQuestionsCache();
    res.status(201).json({
      variant,
      note: 'Computed deterministically by code (zero LLM math) and saved as draft pending second-person review.',
    });
  } catch (error) {
    console.error('Generate variant error:', error);
    res.status(500).json({ error: 'Could not generate deterministic maths variant.' });
  }
});

app.patch('/api/admin/questions/:id/review', requireAuth, requireTeacherOrAdmin, async (req: AuthRequest, res) => {
  try {
    const id = req.params.id;
    const { action, rightsStatus, secondReviewer } = req.body || {};

    const [row] = await db.select().from(questions).where(eq(questions.id, id)).limit(1);
    if (!row) {
      return res.status(404).json({ error: 'Question not found.' });
    }

    const effectiveRights =
      rightsStatus !== undefined ? String(rightsStatus).trim() : row.rightsStatus;
    const effectiveReviewer =
      secondReviewer !== undefined ? String(secondReviewer).trim() : row.secondReviewer;

    if (action === 'publish') {
      if (row.sourceType === 'licensed_past_question' && !effectiveRights) {
        return res.status(400).json({
          error:
            'Publishing blocked: licensed past questions MUST have a non-empty rights_status field.',
        });
      }
      if (!effectiveReviewer || effectiveReviewer === row.verifiedBy) {
        return res.status(400).json({
          error:
            'Publishing blocked: every question requires a distinct second-person reviewer before publishing.',
        });
      }
      const [updated] = await db
        .update(questions)
        .set({
          rightsStatus: effectiveRights,
          secondReviewer: effectiveReviewer,
          verifiedAt: new Date(),
          status: 'published',
        })
        .where(eq(questions.id, id))
        .returning();
      invalidateQuestionsCache();
      return res.json({ question: mapQuestionRow(updated) });
    }

    // Verify step (draft -> verified)
    const [updated] = await db
      .update(questions)
      .set({
        rightsStatus: effectiveRights,
        secondReviewer: effectiveReviewer,
        status: action === 'verify' ? 'verified' : row.status,
      })
      .where(eq(questions.id, id))
      .returning();
    invalidateQuestionsCache();

    res.json({ question: mapQuestionRow(updated) });
  } catch (error) {
    console.error('Review question error:', error);
    res.status(500).json({ error: 'Could not update question review status.' });
  }
});

// ==================== PROOF & PERSONALISATION DEMO API ====================

app.get('/api/proof/amina-vs-chidi', async (_req, res) => {
  try {
    await ensureSeeded();
    const published = await listPublishedQuestions();
    const allSkills = await db.select().from(skills);

    const buildStudentSnapshot = async (email: string) => {
      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (!user) return null;
      const [profile] = await db
        .select()
        .from(studentProfiles)
        .where(eq(studentProfiles.userId, user.id))
        .limit(1);
      const userAttempts = await db
        .select()
        .from(attempts)
        .where(eq(attempts.userId, user.id))
        .orderBy(desc(attempts.attemptedAt));
      const userStates = await db
        .select()
        .from(skillState)
        .where(eq(skillState.userId, user.id));
      const userCards = await db
        .select()
        .from(flashcards)
        .where(eq(flashcards.userId, user.id));

      const mappedAttempts: AttemptRecord[] = userAttempts.map((a) => ({
        id: a.id,
        userId: a.userId,
        questionId: a.questionId,
        skillId: a.skillId,
        selectedOption: a.selectedOption,
        writtenWork: a.writtenWork,
        misconceptionId: a.misconceptionId,
        outcome: a.outcome as AttemptOutcome,
        marksEarned: a.marksEarned,
        marksTotal: a.marksTotal,
        teacherReviewFlag: a.teacherReviewFlag,
        selfExplanation: a.selfExplanation,
        hintsUsed: a.hintsUsed,
        helpType: a.helpType as HelpType,
        isNewQuestion: a.isNewQuestion,
        attemptMode: a.attemptMode as AttemptMode,
        sessionType: a.sessionType as AttemptRecord['sessionType'],
        timeSpentMs: a.timeSpentMs,
        idempotencyKey: a.idempotencyKey,
        attemptedAt: a.attemptedAt.toISOString(),
      }));

      const briefing = generateReturningBriefing({
        firstName: user.firstName,
        timezone: profile?.timezone || 'Africa/Lagos',
        dailyMinutes: profile?.dailyMinutes || 20,
        nowIso: new Date().toISOString(),
        diagnosticStatus: 'completed',
        diagnosticState: null,
        attempts: mappedAttempts,
        skillStates: userStates.map((s) => ({
          skillId: s.skillId,
          status: s.status as SkillStateRecord['status'],
          priorityReason: s.priorityReason,
          errorPatternCounts: s.errorPatternCounts,
          unaidedCorrectQuestionIds: s.unaidedCorrectQuestionIds,
          unaidedCorrectDays: s.unaidedCorrectDays,
          firstUnaidedCorrectAt: s.firstUnaidedCorrectAt?.toISOString() || null,
          masteredAt: s.masteredAt?.toISOString() || null,
          recommendedHelpType: s.recommendedHelpType as HelpType,
          prerequisiteNeeded: s.prerequisiteNeeded,
        })),
        skills: allSkills,
        questions: published,
        flashcards: userCards.map((c) => ({
          id: c.id,
          userId: c.userId,
          misconceptionId: c.misconceptionId,
          subject: c.subject,
          skillId: c.skillId,
          front: c.front,
          back: c.back,
          example: c.example,
          source: c.source as 'mistake' | 'curated',
          intervalDays: c.intervalDays,
          repetitions: c.repetitions,
          dueAt: c.dueAt.toISOString(),
          lastReviewedAt: c.lastReviewedAt?.toISOString() || null,
        })),
        subjects: profile?.subjects || ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
      });

      const physicsAttempts = mappedAttempts.filter((a) => a.skillId === 'phy_kinematics_distance');
      const kin1 = published.find((q) => q.id === 'q_phy_kin_1');

      return {
        firstName: user.firstName,
        email: user.email,
        physicsScore: `${physicsAttempts.filter((a) => a.outcome === 'correct').length} of ${physicsAttempts.length}`,
        savedAttempts: physicsAttempts.map((a) => ({
          id: a.id,
          questionId: a.questionId,
          selectedOption: a.selectedOption,
          misconceptionId: a.misconceptionId,
          attemptedAt: a.attemptedAt,
        })),
        optionExplanationShown:
          physicsAttempts[0]?.selectedOption && kin1
            ? kin1.optionExplanations[physicsAttempts[0].selectedOption]
            : null,
        flashcard: userCards.find((c) => c.skillId === 'phy_kinematics_distance') || null,
        briefing,
      };
    };

    const amina = await buildStudentSnapshot('amina@smartyou.ng');
    const chidi = await buildStudentSnapshot('chidi@smartyou.ng');

    res.json({ amina, chidi, pilotStudy: PILOT_STUDY_DATA });
  } catch (error) {
    console.error('Proof endpoint error:', error);
    res.status(500).json({ error: 'Could not load personalisation proof comparison.' });
  }
});

// ==================== OPTIONAL SERVER-SIDE GEMINI REPHRASER ====================

app.post('/api/ai/rephrase', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { questionId, style = 'simpler_steps' } = req.body || {};
    const [row] = await db
      .select()
      .from(questions)
      .where(eq(questions.id, String(questionId)))
      .limit(1);

    if (!row || row.status !== 'published') {
      return res.status(404).json({ error: 'Only verified published questions can be rephrased.' });
    }

    const rephrased = await rephraseVerifiedExplanation({
      stem: row.stem,
      verifiedCorrectOption: row.correctOption,
      verifiedWorkedSolution: row.workedSolution,
      style,
    });

    res.json({
      rephrased,
      verifiedCorrectOption: row.correctOption,
      notice: 'Explanation rephrased by AI; answer key remains locked to human-verified record.',
    });
  } catch (error: any) {
    console.error('AI rephrase error:', error);
    res.status(503).json({
      error: error.message || 'Explanation rephraser is temporarily unavailable.',
    });
  }
});

app.post('/api/ai/ask', requireAuth, async (req: AuthRequest, res) => {
  try {
    const subject = String(req.body?.subject || 'General').trim().slice(0, 80);
    const exam = String(req.body?.exam || 'JAMB UTME / WASSCE').trim().slice(0, 40);
    const questionText = String(req.body?.questionText || '').trim();
    const rawImageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const rawImageMime = typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType.trim().toLowerCase() : '';

    const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const hasPhoto = rawImageBase64.length > 0;

    if (hasPhoto) {
      if (!ALLOWED_MIMES.has(rawImageMime)) {
        return res.status(400).json({
          error: 'Unsupported image type. Please upload a JPEG, PNG, or WebP photo.',
        });
      }
      if (rawImageBase64.length > 5_600_000) {
        return res.status(400).json({
          error: 'Image is too large (max 4 MB). Please snap a closer photo or reduce resolution.',
        });
      }
      if (!/^[A-Za-z0-9+/=]+$/.test(rawImageBase64.slice(0, 200))) {
        return res.status(400).json({
          error: 'Invalid base64 image payload.',
        });
      }
    }

    if (!hasPhoto && questionText.length < 10) {
      return res.status(400).json({
        error: 'Please enter a full question (at least 10 characters) or upload a clear photo of the question.',
      });
    }
    if (questionText.length > 1500) {
      return res.status(400).json({
        error: 'Please keep your question under 1,500 characters.',
      });
    }

    const solution = await solveStudentQuestion({
      subject,
      exam,
      questionText,
      imageBase64: hasPhoto ? rawImageBase64 : undefined,
      imageMimeType: hasPhoto
        ? (rawImageMime as 'image/jpeg' | 'image/png' | 'image/webp')
        : undefined,
    });

    res.json({
      solution,
      usedPhoto: hasPhoto,
      notice: hasPhoto
        ? 'Guided AI photo walkthrough — verify copied numbers carefully. Separate from SmartYou’s human-verified exam question bank.'
        : 'Guided AI study walkthrough — separate from SmartYou’s human-verified exam question bank.',
    });
  } catch (error: any) {
    console.error('AI guided solver error:', error);
    res.status(503).json({
      error: error.message || 'Guided question solver is temporarily unavailable.',
    });
  }
});

app.post('/api/ai/hint', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const questionId = typeof req.body?.questionId === 'string' ? req.body.questionId.trim() : '';
    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required.' });
    }
    const [row] = await db
      .select()
      .from(questions)
      .where(and(eq(questions.id, questionId), eq(questions.status, 'published')))
      .limit(1);
    if (!row) {
      return res.status(404).json({ error: 'Question not found.' });
    }
    const q = mapQuestionRow(row);
    const hint = await generateQuestionHint({
      exam: q.exam,
      subject: q.subject,
      topic: q.topic,
      stem: q.stem,
      cue: q.cue,
    });
    res.json({ hint });
  } catch (error: any) {
    console.error('AI hint error:', error);
    res.status(503).json({
      error: error.message || 'Hint service is temporarily unavailable.',
    });
  }
});

app.post('/api/ai/followup', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const questionId = typeof req.body?.questionId === 'string' ? req.body.questionId.trim() : '';
    const studentQuestion =
      typeof req.body?.studentQuestion === 'string' ? req.body.studentQuestion.trim() : '';
    const selectedOption =
      typeof req.body?.selectedOption === 'string' ? req.body.selectedOption.trim().slice(0, 4) : null;

    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required.' });
    }
    if (studentQuestion.length < 3 || studentQuestion.length > 400) {
      return res.status(400).json({ error: 'Ask a follow-up question between 3 and 400 characters.' });
    }

    const [row] = await db
      .select()
      .from(questions)
      .where(and(eq(questions.id, questionId), eq(questions.status, 'published')))
      .limit(1);
    if (!row) {
      return res.status(404).json({ error: 'Question not found.' });
    }
    const q = mapQuestionRow(row);
    const verifiedCorrectText = q.options?.[q.correctOption] || '';
    const reply = await answerExplanationFollowUp({
      subject: q.subject,
      topic: q.topic,
      stem: q.stem,
      verifiedCorrectOption: q.correctOption,
      verifiedCorrectText,
      verifiedWorkedSolution: q.workedSolution,
      verifiedPlainEnglish: q.plainEnglish,
      selectedOption,
      studentQuestion,
    });
    res.json({ reply });
  } catch (error: any) {
    console.error('AI follow-up error:', error);
    res.status(503).json({
      error: error.message || 'Tutor follow-up is temporarily unavailable.',
    });
  }
});

// ==================== SCHOOL CLASSROOMS & HOMEWORK DRILLS ====================

function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

app.get('/api/classrooms', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const user = req.authUser!;
    const allSkills = await db.select().from(skills);
    const skillMap = new Map(allSkills.map((s) => [s.id, s]));

    if (user.role === 'teacher' || user.role === 'admin') {
      const owned =
        user.role === 'admin'
          ? await db.select().from(classrooms).orderBy(desc(classrooms.createdAt))
          : await db
              .select()
              .from(classrooms)
              .where(eq(classrooms.teacherId, user.id))
              .orderBy(desc(classrooms.createdAt));

      const classIds = owned.map((c) => c.id);
      const members =
        classIds.length > 0
          ? await db
              .select()
              .from(classroomMembers)
              .where(inArray(classroomMembers.classroomId, classIds))
          : [];
      const classAssignments =
        classIds.length > 0
          ? await db
              .select()
              .from(assignments)
              .where(inArray(assignments.classroomId, classIds))
              .orderBy(desc(assignments.createdAt))
          : [];

      const studentIds = Array.from(new Set(members.map((m) => m.studentId)));
      const studentUsers =
        studentIds.length > 0
          ? await db.select().from(users).where(inArray(users.id, studentIds))
          : [];
      const studentMap = new Map(studentUsers.map((u) => [u.id, u]));

      const studentStates =
        studentIds.length > 0
          ? await db.select().from(skillState).where(inArray(skillState.userId, studentIds))
          : [];
      const studentAttempts =
        studentIds.length > 0
          ? await db
              .select()
              .from(attempts)
              .where(inArray(attempts.userId, studentIds))
              .orderBy(desc(attempts.attemptedAt))
              .limit(500)
          : [];

      const enriched = owned.map((c) => {
        const cMembers = members.filter((m) => m.classroomId === c.id);
        const cStudentIds = new Set(cMembers.map((m) => m.studentId));
        const cStudents = cMembers.map((m) => {
          const u = studentMap.get(m.studentId);
          const uStates = studentStates.filter((s) => s.userId === m.studentId);
          const uAttempts = studentAttempts.filter((a) => a.userId === m.studentId);
          return {
            id: m.studentId,
            firstName: u?.firstName || 'Student',
            email: u?.email || '',
            joinedAt: m.joinedAt.toISOString(),
            attemptsCount: uAttempts.length,
            masteredSkills: uStates.filter((s) => s.status === 'mastered' || s.status === 'strong').length,
            prioritySkills: uStates.filter((s) => s.status === 'priority').length,
          };
        });

        const cAssignments = classAssignments
          .filter((a) => a.classroomId === c.id)
          .map((a) => {
            const sk = skillMap.get(a.skillId);
            const completedStudents = Array.from(cStudentIds).filter((sid) => {
              const count = studentAttempts.filter(
                (att) => att.userId === sid && att.skillId === a.skillId
              ).length;
              return count >= a.targetQuestions;
            }).length;
            return {
              ...a,
              skillName: sk?.name || a.skillId,
              topic: sk?.topic || '',
              completedStudents,
              totalStudents: cStudents.length,
              createdAt: a.createdAt.toISOString(),
            };
          });

        return {
          ...c,
          createdAt: c.createdAt.toISOString(),
          students: cStudents,
          assignments: cAssignments,
        };
      });

      return res.json({ role: user.role, classrooms: enriched, skills: allSkills });
    }

    // Student view: joined classrooms & active assignments with progress
    const memberships = await db
      .select()
      .from(classroomMembers)
      .where(eq(classroomMembers.studentId, user.id));
    const classIds = memberships.map((m) => m.classroomId);
    if (classIds.length === 0) {
      return res.json({ role: 'student', classrooms: [], assignments: [] });
    }

    const joinedClasses = await db
      .select()
      .from(classrooms)
      .where(inArray(classrooms.id, classIds));
    const teacherIds = Array.from(new Set(joinedClasses.map((c) => c.teacherId)));
    const teacherUsers =
      teacherIds.length > 0
        ? await db.select().from(users).where(inArray(users.id, teacherIds))
        : [];
    const teacherMap = new Map(teacherUsers.map((t) => [t.id, t]));

    const myAssignments = await db
      .select()
      .from(assignments)
      .where(inArray(assignments.classroomId, classIds))
      .orderBy(desc(assignments.createdAt));

    const myAttempts = await db
      .select()
      .from(attempts)
      .where(eq(attempts.userId, user.id));

    const classMap = new Map(joinedClasses.map((c) => [c.id, c]));

    res.json({
      role: 'student',
      classrooms: joinedClasses.map((c) => ({
        id: c.id,
        name: c.name,
        subject: c.subject,
        joinCode: c.joinCode,
        teacherName: teacherMap.get(c.teacherId)?.firstName || 'Teacher',
      })),
      assignments: myAssignments.map((a) => {
        const cls = classMap.get(a.classroomId);
        const sk = skillMap.get(a.skillId);
        const doneCount = myAttempts.filter((att) => att.skillId === a.skillId).length;
        return {
          id: a.id,
          classroomId: a.classroomId,
          classroomName: cls?.name || 'Class',
          teacherName: cls ? teacherMap.get(cls.teacherId)?.firstName || 'Teacher' : 'Teacher',
          title: a.title,
          subject: a.subject,
          skillId: a.skillId,
          skillName: sk?.name || a.skillId,
          targetQuestions: a.targetQuestions,
          completedQuestions: Math.min(a.targetQuestions, doneCount),
          isComplete: doneCount >= a.targetQuestions,
          dueDate: a.dueDate,
        };
      }),
    });
  } catch (error) {
    console.error('Get classrooms error:', error);
    res.status(500).json({ error: 'Could not load classrooms.' });
  }
});

app.post('/api/classrooms', requireAuth, requireTeacherOrAdmin, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const name = String(req.body?.name || '').trim();
    const subject = String(req.body?.subject || '').trim();
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ error: 'Classroom name must be between 2 and 80 characters.' });
    }
    if (!subject) {
      return res.status(400).json({ error: 'Please select a subject for this classroom.' });
    }

    let joinCode = generateJoinCode();
    for (let tries = 0; tries < 5; tries++) {
      const clash = await db
        .select({ id: classrooms.id })
        .from(classrooms)
        .where(eq(classrooms.joinCode, joinCode))
        .limit(1);
      if (clash.length === 0) break;
      joinCode = generateJoinCode();
    }

    const [created] = await db
      .insert(classrooms)
      .values({
        teacherId: req.authUser!.id,
        name,
        subject,
        joinCode,
      })
      .returning();

    res.status(201).json({ classroom: created });
  } catch (error) {
    console.error('Create classroom error:', error);
    res.status(500).json({ error: 'Could not create classroom.' });
  }
});

app.post('/api/classrooms/join', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const code = String(req.body?.joinCode || '').trim().toUpperCase();
    if (code.length < 4 || code.length > 12) {
      return res.status(400).json({ error: 'Enter a valid 6-character classroom join code (e.g. SS3SCI).' });
    }

    const [cls] = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.joinCode, code))
      .limit(1);

    if (!cls) {
      return res.status(404).json({ error: `No classroom found with join code "${code}". Check with your teacher.` });
    }

    await db
      .insert(classroomMembers)
      .values({
        classroomId: cls.id,
        studentId: req.authUser!.id,
      })
      .onConflictDoNothing({
        target: [classroomMembers.classroomId, classroomMembers.studentId],
      });

    res.json({
      joined: true,
      classroom: {
        id: cls.id,
        name: cls.name,
        subject: cls.subject,
        joinCode: cls.joinCode,
      },
    });
  } catch (error) {
    console.error('Join classroom error:', error);
    res.status(500).json({ error: 'Could not join classroom.' });
  }
});

app.post(
  '/api/classrooms/:id/assignments',
  requireAuth,
  requireTeacherOrAdmin,
  async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const classroomId = Number(req.params.id);
      if (!Number.isInteger(classroomId) || classroomId <= 0) {
        return res.status(400).json({ error: 'Invalid classroom ID.' });
      }

      const [cls] = await db
        .select()
        .from(classrooms)
        .where(eq(classrooms.id, classroomId))
        .limit(1);
      if (!cls) {
        return res.status(404).json({ error: 'Classroom not found.' });
      }
      if (req.authUser!.role !== 'admin' && cls.teacherId !== req.authUser!.id) {
        return res.status(403).json({ error: 'You can only assign homework to your own classrooms.' });
      }

      const title = String(req.body?.title || '').trim();
      const skillId = String(req.body?.skillId || '').trim();
      const targetQuestions = Math.min(30, Math.max(2, Number(req.body?.targetQuestions) || 5));
      const dueDate = req.body?.dueDate ? String(req.body.dueDate).trim().slice(0, 20) : null;

      if (title.length < 3 || title.length > 120) {
        return res.status(400).json({ error: 'Assignment title must be between 3 and 120 characters.' });
      }

      const [sk] = await db.select().from(skills).where(eq(skills.id, skillId)).limit(1);
      if (!sk) {
        return res.status(400).json({ error: 'Please select a valid syllabus skill.' });
      }

      const [created] = await db
        .insert(assignments)
        .values({
          classroomId: cls.id,
          teacherId: req.authUser!.id,
          title,
          subject: sk.subject,
          skillId: sk.id,
          targetQuestions,
          dueDate,
        })
        .returning();

      res.status(201).json({ assignment: created });
    } catch (error) {
      console.error('Create assignment error:', error);
      res.status(500).json({ error: 'Could not create assignment.' });
    }
  }
);

app.delete(
  '/api/classrooms/:id/assignments/:assignmentId',
  requireAuth,
  requireTeacherOrAdmin,
  async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const classroomId = Number(req.params.id);
      const assignmentId = Number(req.params.assignmentId);
      if (!Number.isInteger(classroomId) || classroomId <= 0 || !Number.isInteger(assignmentId) || assignmentId <= 0) {
        return res.status(400).json({ error: 'Invalid classroom or assignment ID.' });
      }

      const [cls] = await db
        .select()
        .from(classrooms)
        .where(eq(classrooms.id, classroomId))
        .limit(1);
      if (!cls) {
        return res.status(404).json({ error: 'Classroom not found.' });
      }
      if (req.authUser!.role !== 'admin' && cls.teacherId !== req.authUser!.id) {
        return res.status(403).json({ error: 'You can only manage assignments in your own classrooms.' });
      }

      const deleted = await db
        .delete(assignments)
        .where(and(eq(assignments.id, assignmentId), eq(assignments.classroomId, classroomId)))
        .returning({ id: assignments.id });

      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Assignment not found in this classroom.' });
      }

      res.json({ deleted: true, assignmentId });
    } catch (error) {
      console.error('Delete assignment error:', error);
      res.status(500).json({ error: 'Could not delete assignment.' });
    }
  }
);

app.get(
  '/api/classrooms/:id/heatmap',
  requireAuth,
  requireTeacherOrAdmin,
  async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const classroomId = Number(req.params.id);
      if (!Number.isInteger(classroomId) || classroomId <= 0) {
        return res.status(400).json({ error: 'Invalid classroom ID.' });
      }

      const [cls] = await db
        .select()
        .from(classrooms)
        .where(eq(classrooms.id, classroomId))
        .limit(1);
      if (!cls) {
        return res.status(404).json({ error: 'Classroom not found.' });
      }
      if (req.authUser!.role !== 'admin' && cls.teacherId !== req.authUser!.id) {
        return res.status(403).json({ error: 'You can only view heatmaps for your own classrooms.' });
      }

      const members = await db
        .select()
        .from(classroomMembers)
        .where(eq(classroomMembers.classroomId, classroomId));
      const classAssignments = await db
        .select()
        .from(assignments)
        .where(eq(assignments.classroomId, classroomId))
        .orderBy(desc(assignments.createdAt));

      const allSkills = await db.select().from(skills);
      const assignedSkillIds = new Set(classAssignments.map((a) => a.skillId));
      const subjectSkills = allSkills.filter(
        (sk) => sk.subject === cls.subject || assignedSkillIds.has(sk.id)
      );
      const heatmapSkills = subjectSkills.length > 0 ? subjectSkills : allSkills.slice(0, 8);
      const heatmapSkillIds = heatmapSkills.map((sk) => sk.id);

      const studentIds = members.map((m) => m.studentId);
      const studentUsers =
        studentIds.length > 0
          ? await db
              .select({ id: users.id, firstName: users.firstName, email: users.email })
              .from(users)
              .where(inArray(users.id, studentIds))
          : [];
      const userMap = new Map(studentUsers.map((u) => [u.id, u]));

      const studentSkillRows =
        studentIds.length > 0 && heatmapSkillIds.length > 0
          ? await db
              .select()
              .from(skillState)
              .where(
                and(
                  inArray(skillState.userId, studentIds),
                  inArray(skillState.skillId, heatmapSkillIds)
                )
              )
          : [];

      const studentAttemptRows =
        studentIds.length > 0 && heatmapSkillIds.length > 0
          ? await db
              .select({
                userId: attempts.userId,
                skillId: attempts.skillId,
                outcome: attempts.outcome,
                isNewQuestion: attempts.isNewQuestion,
              })
              .from(attempts)
              .where(
                and(
                  inArray(attempts.userId, studentIds),
                  inArray(attempts.skillId, heatmapSkillIds)
                )
              )
          : [];

      const stateLookup = new Map<string, string>();
      for (const row of studentSkillRows) {
        stateLookup.set(`${row.userId}:${row.skillId}`, row.status);
      }

      const attemptStats = new Map<string, { total: number; correct: number }>();
      for (const att of studentAttemptRows) {
        const key = `${att.userId}:${att.skillId}`;
        const cur = attemptStats.get(key) || { total: 0, correct: 0 };
        cur.total += 1;
        if (att.outcome === 'correct') cur.correct += 1;
        attemptStats.set(key, cur);
      }

      const studentRows = studentIds
        .map((sid) => {
          const u = userMap.get(sid);
          const cells = heatmapSkills.map((sk) => {
            const key = `${sid}:${sk.id}`;
            const status = stateLookup.get(key) || 'still_to_check';
            const stats = attemptStats.get(key) || { total: 0, correct: 0 };
            const accuracyPct =
              stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : null;
            return {
              skillId: sk.id,
              status,
              attempts: stats.total,
              correct: stats.correct,
              accuracyPct,
            };
          });

          const totalAttempts = cells.reduce((s, c) => s + c.attempts, 0);
          const totalCorrect = cells.reduce((s, c) => s + c.correct, 0);
          const priorityCount = cells.filter((c) => c.status === 'priority').length;
          const strongCount = cells.filter(
            (c) => c.status === 'mastered' || c.status === 'strong'
          ).length;

          return {
            studentId: sid,
            firstName: u?.firstName || 'Student',
            email: u?.email || '',
            totalAttempts,
            overallAccuracyPct:
              totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
            priorityCount,
            strongCount,
            cells,
          };
        })
        .sort((a, b) => b.priorityCount - a.priorityCount || a.firstName.localeCompare(b.firstName));

      const skillColumns = heatmapSkills.map((sk) => {
        let strongOrMastered = 0;
        let priority = 0;
        let developing = 0;
        let unchecked = 0;
        for (const st of studentRows) {
          const cell = st.cells.find((c) => c.skillId === sk.id);
          const status = cell?.status || 'still_to_check';
          if (status === 'mastered' || status === 'strong') strongOrMastered += 1;
          else if (status === 'priority') priority += 1;
          else if (status === 'developing') developing += 1;
          else unchecked += 1;
        }
        const total = Math.max(1, studentRows.length);
        return {
          skillId: sk.id,
          subject: sk.subject,
          topic: sk.topic,
          name: sk.name,
          syllabusRef: sk.syllabusRef,
          strongOrMastered,
          priority,
          developing,
          unchecked,
          readinessPct: studentRows.length > 0 ? Math.round((strongOrMastered / total) * 100) : 0,
        };
      });

      const assignmentBreakdown = classAssignments.map((a) => {
        const sk = allSkills.find((s) => s.id === a.skillId);
        const perStudent = studentIds.map((sid) => {
          const u = userMap.get(sid);
          const stats = attemptStats.get(`${sid}:${a.skillId}`) || { total: 0, correct: 0 };
          return {
            studentId: sid,
            firstName: u?.firstName || 'Student',
            completedQuestions: Math.min(a.targetQuestions, stats.total),
            targetQuestions: a.targetQuestions,
            isComplete: stats.total >= a.targetQuestions,
          };
        });
        return {
          id: a.id,
          title: a.title,
          subject: a.subject,
          skillId: a.skillId,
          skillName: sk?.name || a.skillId,
          targetQuestions: a.targetQuestions,
          dueDate: a.dueDate,
          completedCount: perStudent.filter((p) => p.isComplete).length,
          totalStudents: perStudent.length,
          perStudent,
        };
      });

      res.json({
        classroom: {
          id: cls.id,
          name: cls.name,
          subject: cls.subject,
          joinCode: cls.joinCode,
        },
        skills: skillColumns,
        students: studentRows,
        assignments: assignmentBreakdown,
      });
    } catch (error) {
      console.error('Classroom heatmap error:', error);
      res.status(500).json({ error: 'Could not load classroom mastery heatmap.' });
    }
  }
);

// ==================== OPT-IN CLASSROOM CONSISTENCY LEADERBOARD ====================

app.get('/api/classrooms/:id/leaderboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const classroomId = Number(req.params.id);
    if (!Number.isInteger(classroomId) || classroomId <= 0) {
      return res.status(400).json({ error: 'Invalid classroom ID.' });
    }

    const [cls] = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.id, classroomId))
      .limit(1);
    if (!cls) {
      return res.status(404).json({ error: 'Classroom not found.' });
    }

    const members = await db
      .select()
      .from(classroomMembers)
      .where(eq(classroomMembers.classroomId, classroomId));

    const userId = req.authUser!.id;
    const isMember = members.some((m) => m.studentId === userId);
    const isTeacherOrAdmin =
      req.authUser!.role === 'admin' || (req.authUser!.role === 'teacher' && cls.teacherId === userId);

    if (!isMember && !isTeacherOrAdmin) {
      return res.status(403).json({ error: 'Join this classroom to view its consistency board.' });
    }

    const studentIds = members.map((m) => m.studentId);
    if (studentIds.length === 0) {
      return res.json({ classroom: { id: cls.id, name: cls.name, subject: cls.subject }, entries: [] });
    }

    const [memberUsers, memberProfiles, memberAttempts, memberStates] = await Promise.all([
      db.select().from(users).where(inArray(users.id, studentIds)),
      db.select().from(studentProfiles).where(inArray(studentProfiles.userId, studentIds)),
      db.select().from(attempts).where(inArray(attempts.userId, studentIds)),
      db.select().from(skillState).where(inArray(skillState.userId, studentIds)),
    ]);

    const userMap = new Map(memberUsers.map((u) => [u.id, u]));
    const profileMap = new Map(memberProfiles.map((p) => [p.userId, p]));
    const fourteenDaysAgoMs = Date.now() - 14 * 86400000;

    const rawEntries = studentIds
      .filter((sid) => {
        const prof = profileMap.get(sid);
        return prof ? prof.leaderboardOptIn !== false : true;
      })
      .map((sid) => {
        const u = userMap.get(sid);
        const sAttempts = memberAttempts.filter((a) => a.userId === sid);
        // Strictly independent first attempts — immediate retries after explanation NEVER inflate accuracy!
        const independent = sAttempts.filter(
          (a) => a.attemptMode === 'independent' && (a.outcome === 'correct' || a.outcome === 'incorrect')
        );
        const independentCorrect = independent.filter((a) => a.outcome === 'correct').length;
        const firstAttemptAccuracyPct =
          independent.length > 0 ? Math.round((independentCorrect / independent.length) * 100) : null;

        const recentDayKeys = new Set(
          sAttempts
            .filter((a) => a.attemptedAt.getTime() >= fourteenDaysAgoMs)
            .map((a) => a.attemptedAt.toISOString().slice(0, 10))
        );
        const masteredSkills = memberStates.filter(
          (st) => st.userId === sid && (st.status === 'mastered' || st.status === 'strong')
        ).length;

        return {
          userId: sid,
          firstName: u?.firstName || 'Student',
          isCurrentUser: sid === userId,
          activeDays14d: recentDayKeys.size,
          independentCorrect,
          independentTotal: independent.length,
          firstAttemptAccuracyPct,
          masteredSkills,
        };
      })
      .sort((a, b) => {
        // Rank by consistency (active days in last 14d), then honest first-attempt accuracy, then volume
        if (b.activeDays14d !== a.activeDays14d) return b.activeDays14d - a.activeDays14d;
        const accA = a.firstAttemptAccuracyPct ?? -1;
        const accB = b.firstAttemptAccuracyPct ?? -1;
        if (accB !== accA) return accB - accA;
        return b.independentCorrect - a.independentCorrect;
      })
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

    res.json({
      classroom: { id: cls.id, name: cls.name, subject: cls.subject },
      entries: rawEntries,
      methodology:
        'Ranked by active study days (14d) and independent first-attempt accuracy. Retries after explanations are excluded.',
    });
  } catch (error) {
    console.error('Classroom leaderboard error:', error);
    res.status(500).json({ error: 'Could not load classroom consistency board.' });
  }
});

// ==================== 1v1 TIMED SUBJECT DUELS ====================

function describeDuelSummary(d: typeof duels.$inferSelect) {
  let winnerLabel = 'Waiting for challenger to join';
  const bothDone =
    d.creatorScore !== null &&
    d.creatorScore !== undefined &&
    d.challengerScore !== null &&
    d.challengerScore !== undefined;

  if (bothDone) {
    if (d.creatorScore! > d.challengerScore!) {
      winnerLabel = `${d.creatorName} wins (${d.creatorScore} vs ${d.challengerScore})`;
    } else if (d.challengerScore! > d.creatorScore!) {
      winnerLabel = `${d.challengerName} wins (${d.challengerScore} vs ${d.creatorScore})`;
    } else if ((d.creatorTimeMs || 0) < (d.challengerTimeMs || 0)) {
      winnerLabel = `${d.creatorName} wins on speed tiebreak`;
    } else if ((d.challengerTimeMs || 0) < (d.creatorTimeMs || 0)) {
      winnerLabel = `${d.challengerName} wins on speed tiebreak`;
    } else {
      winnerLabel = `Exact draw (${d.creatorScore}–${d.challengerScore})`;
    }
  } else if (d.creatorScore !== null && d.challengerId) {
    winnerLabel = `Waiting for ${d.challengerName} to finish`;
  } else if (d.creatorScore !== null) {
    winnerLabel = `Share code ${d.code} with a friend to beat ${d.creatorScore}/${d.questionIds.length}`;
  } else {
    winnerLabel = `In progress — ${d.creatorName} is playing`;
  }

  return {
    id: d.id,
    code: d.code,
    subject: d.subject,
    exam: d.exam,
    year: d.year,
    questionCount: d.questionIds.length,
    creatorId: d.creatorId,
    creatorName: d.creatorName,
    creatorScore: d.creatorScore,
    creatorTimeMs: d.creatorTimeMs,
    challengerId: d.challengerId,
    challengerName: d.challengerName,
    challengerScore: d.challengerScore,
    challengerTimeMs: d.challengerTimeMs,
    winnerLabel,
    createdAt: d.createdAt.toISOString(),
  };
}

app.get('/api/duels', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.authUser!.id;
    const rows = await db
      .select()
      .from(duels)
      .where(or(eq(duels.creatorId, userId), eq(duels.challengerId, userId)))
      .orderBy(desc(duels.createdAt))
      .limit(20);

    res.json({ duels: rows.map(describeDuelSummary) });
  } catch (error) {
    console.error('List duels error:', error);
    res.status(500).json({ error: 'Could not load 1v1 duels.' });
  }
});

app.post('/api/duels', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const subject = String(req.body?.subject || 'Physics').trim();
    const exam: 'UTME' | 'WASSCE' =
      String(req.body?.exam || 'UTME').toUpperCase() === 'WASSCE' ? 'WASSCE' : 'UTME';
    const year = Math.min(PAPER_END_YEAR, Math.max(PAPER_START_YEAR, Number(req.body?.year) || 2026));

    const published = await listPublishedQuestions();
    const assembled = assembleAnnualPaperQuestions({
      publishedQuestions: published,
      subject,
      exam,
      year,
      paperPart: 'paper1_objective',
    });

    const sprintQuestions = assembled.questions.filter((q) => Boolean(q.options)).slice(0, 10);
    if (sprintQuestions.length === 0) {
      return res.status(404).json({ error: `No objective questions available for ${subject}.` });
    }

    let code = generateJoinCode();
    for (let tries = 0; tries < 6; tries++) {
      const clash = await db.select({ id: duels.id }).from(duels).where(eq(duels.code, code)).limit(1);
      if (clash.length === 0) break;
      code = generateJoinCode();
    }

    const [created] = await db
      .insert(duels)
      .values({
        code,
        subject,
        exam,
        year,
        questionIds: sprintQuestions.map((q) => q.id),
        creatorId: req.authUser!.id,
        creatorName: req.authUser!.firstName,
      })
      .returning();

    res.status(201).json({
      duel: describeDuelSummary(created),
      questions: sanitizeMockQuestionsForClient(sprintQuestions, false),
    });
  } catch (error) {
    console.error('Create duel error:', error);
    res.status(500).json({ error: 'Could not create 1v1 duel.' });
  }
});

app.post('/api/duels/join', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (code.length < 4 || code.length > 12) {
      return res.status(400).json({ error: 'Enter a valid 6-character duel code.' });
    }

    const [duelRow] = await db.select().from(duels).where(eq(duels.code, code)).limit(1);
    if (!duelRow) {
      return res.status(404).json({ error: `No 1v1 duel found with code "${code}".` });
    }

    const userId = req.authUser!.id;
    let current = duelRow;

    if (duelRow.creatorId !== userId) {
      if (duelRow.challengerId && duelRow.challengerId !== userId) {
        return res.status(409).json({
          error: `Duel ${code} already has two players (${duelRow.creatorName} vs ${duelRow.challengerName}).`,
        });
      }
      if (!duelRow.challengerId) {
        const [updated] = await db
          .update(duels)
          .set({ challengerId: userId, challengerName: req.authUser!.firstName })
          .where(eq(duels.id, duelRow.id))
          .returning();
        current = updated;
        broadcastDuelServerEvent(
          current,
          'player_joined',
          req.authUser!.firstName,
          describeDuelSummary(current)
        );
      }
    }

    const published = await listPublishedQuestions();
    const qMap = new Map(published.map((q) => [q.id, q]));
    const orderedQs = current.questionIds
      .map((id) => qMap.get(id))
      .filter((q): q is QuestionRecord => Boolean(q));

    const isCreator = current.creatorId === userId;
    const alreadySubmitted = isCreator ? current.creatorScore !== null : current.challengerScore !== null;
    const myAnswers = (isCreator ? current.creatorAnswers : current.challengerAnswers) || {};

    if (alreadySubmitted) {
      return res.json({
        alreadySubmitted: true,
        duel: describeDuelSummary(current),
        liveState: buildLiveRoomSnapshot(current),
        reviewItems: orderedQs.map((q) => ({
          questionId: q.id,
          stem: q.stem,
          selectedOption: myAnswers[q.id] || null,
          correctOption: q.correctOption,
          isCorrect: myAnswers[q.id] === q.correctOption,
          workedSolution: q.workedSolution,
        })),
      });
    }

    res.json({
      alreadySubmitted: false,
      duel: describeDuelSummary(current),
      liveState: buildLiveRoomSnapshot(current),
      questions: sanitizeMockQuestionsForClient(orderedQs, false),
    });
  } catch (error) {
    console.error('Join duel error:', error);
    res.status(500).json({ error: 'Could not join 1v1 duel.' });
  }
});

app.get('/api/duels/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const duelId = Number(req.params.id);
    if (!Number.isInteger(duelId) || duelId <= 0) {
      return res.status(400).json({ error: 'Invalid duel ID.' });
    }
    const [current] = await db.select().from(duels).where(eq(duels.id, duelId)).limit(1);
    if (!current) {
      return res.status(404).json({ error: 'Duel not found.' });
    }
    const userId = req.authUser!.id;
    if (current.creatorId !== userId && current.challengerId !== userId) {
      return res.status(403).json({ error: 'You are not a participant in this duel.' });
    }

    const published = await listPublishedQuestions();
    const qMap = new Map(published.map((q) => [q.id, q]));
    const orderedQs = current.questionIds
      .map((id) => qMap.get(id))
      .filter((q): q is QuestionRecord => Boolean(q));

    const isCreator = current.creatorId === userId;
    const alreadySubmitted = isCreator ? current.creatorScore !== null : current.challengerScore !== null;
    const myAnswers = (isCreator ? current.creatorAnswers : current.challengerAnswers) || {};

    if (alreadySubmitted) {
      return res.json({
        alreadySubmitted: true,
        duel: describeDuelSummary(current),
        liveState: buildLiveRoomSnapshot(current),
        reviewItems: orderedQs.map((q) => ({
          questionId: q.id,
          stem: q.stem,
          selectedOption: myAnswers[q.id] || null,
          correctOption: q.correctOption,
          isCorrect: myAnswers[q.id] === q.correctOption,
          workedSolution: q.workedSolution,
        })),
      });
    }

    res.json({
      alreadySubmitted: false,
      duel: describeDuelSummary(current),
      liveState: buildLiveRoomSnapshot(current),
      questions: sanitizeMockQuestionsForClient(orderedQs, false),
    });
  } catch (error) {
    console.error('Get duel error:', error);
    res.status(500).json({ error: 'Could not open duel.' });
  }
});

app.post('/api/duels/:id/submit', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const duelId = Number(req.params.id);
    if (!Number.isInteger(duelId) || duelId <= 0) {
      return res.status(400).json({ error: 'Invalid duel ID.' });
    }
    const [current] = await db.select().from(duels).where(eq(duels.id, duelId)).limit(1);
    if (!current) {
      return res.status(404).json({ error: 'Duel not found.' });
    }

    const userId = req.authUser!.id;
    const isCreator = current.creatorId === userId;
    const isChallenger = current.challengerId === userId;
    if (!isCreator && !isChallenger) {
      return res.status(403).json({ error: 'Join this duel before submitting answers.' });
    }

    const submittedAnswers: Record<string, string> =
      req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const totalTimeMs = Math.max(1000, Math.min(3600000, Number(req.body?.totalTimeMs) || 60000));

    const published = await listPublishedQuestions();
    const qMap = new Map(published.map((q) => [q.id, q]));
    const orderedQs = current.questionIds
      .map((id) => qMap.get(id))
      .filter((q): q is QuestionRecord => Boolean(q));

    let score = 0;
    const touchedSkills = new Set<string>();
    const perQuestionMs = Math.round(totalTimeMs / Math.max(1, orderedQs.length));

    const reviewItems = [];
    for (const q of orderedQs) {
      const picked = submittedAnswers[q.id] ? String(submittedAnswers[q.id]).toUpperCase() : null;
      const isCorrect = picked === q.correctOption;
      if (isCorrect) score += 1;

      const outcome: AttemptOutcome = !picked ? 'skipped' : isCorrect ? 'correct' : 'incorrect';
      const misconceptionId =
        outcome === 'incorrect' && picked ? q.optionExplanations[picked]?.misconceptionId || null : null;

      await db
        .insert(attempts)
        .values({
          userId,
          questionId: q.id,
          skillId: q.skillId,
          selectedOption: picked,
          misconceptionId,
          outcome,
          hintsUsed: 0,
          helpType: 'worked_steps',
          isNewQuestion: true,
          attemptMode: picked ? 'independent' : 'skip',
          sessionType: 'mock',
          timeSpentMs: perQuestionMs,
          idempotencyKey: `duel-${current.id}-${userId}-${q.id}`,
        })
        .onConflictDoNothing({ target: attempts.idempotencyKey });

      touchedSkills.add(q.skillId);
      reviewItems.push({
        questionId: q.id,
        stem: q.stem,
        selectedOption: picked,
        correctOption: q.correctOption,
        isCorrect,
        workedSolution: q.workedSolution,
      });
    }

    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    for (const skillId of touchedSkills) {
      await recomputeUserSkillState(userId, skillId, profile?.timezone || 'Africa/Lagos');
    }

    const updateFields = isCreator
      ? {
          creatorScore: score,
          creatorTimeMs: totalTimeMs,
          creatorAnswers: submittedAnswers,
          creatorSubmittedAt: new Date(),
        }
      : {
          challengerScore: score,
          challengerTimeMs: totalTimeMs,
          challengerAnswers: submittedAnswers,
          challengerSubmittedAt: new Date(),
        };

    const [updated] = await db
      .update(duels)
      .set(updateFields)
      .where(eq(duels.id, current.id))
      .returning();

    const summary = describeDuelSummary(updated);
    broadcastDuelServerEvent(
      updated,
      'player_submitted',
      req.authUser!.firstName,
      summary
    );

    res.json({
      score,
      total: orderedQs.length,
      totalTimeMs,
      duel: summary,
      liveState: buildLiveRoomSnapshot(updated),
      reviewItems,
    });
  } catch (error) {
    console.error('Submit duel error:', error);
    res.status(500).json({ error: 'Could not grade 1v1 duel.' });
  }
});

// ==================== VITE / STATIC SERVING ====================

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);
  attachDuelRealtimeServer(httpServer);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // In AI Studio dev preview, HMR/WebSockets are disabled; Vite 8's default /@vite/client
    // still attempts a WS connection and throws "Cannot read properties of undefined (reading 'send')"
    // when ws: false. Serve a clean, zero-WebSocket ESM shim with all required Vite client exports.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript; charset=utf-8').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '30d',
        immutable: true,
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`SmartYou server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
