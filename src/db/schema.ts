import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  firstName: text('first_name').notNull(),
  role: text('role').notNull().default('student'), // 'student' | 'teacher' | 'admin'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studentProfiles = pgTable('student_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  exams: jsonb('exams').$type<string[]>().notNull().default(['UTME']),
  subjects: jsonb('subjects')
    .$type<string[]>()
    .notNull()
    .default(['Use of English', 'Mathematics', 'Physics', 'Chemistry']),
  utmeTarget: integer('utme_target').notNull().default(300),
  wassceTargets: jsonb('wassce_targets')
    .$type<Record<string, string>>()
    .notNull()
    .default({
      'Use of English': 'C6',
      Mathematics: 'C6',
      Physics: 'C6',
      Chemistry: 'C6',
      Biology: 'C6',
    }),
  examDates: jsonb('exam_dates')
    .$type<{ utme?: string; wassce?: string }>()
    .notNull()
    .default({}),
  timezone: text('timezone').notNull().default('Africa/Lagos'),
  dailyMinutes: integer('daily_minutes').notNull().default(20),
  leaderboardOptIn: boolean('leaderboard_opt_in').notNull().default(true),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  diagnosticStatus: text('diagnostic_status').notNull().default('not_started'), // 'not_started' | 'in_progress' | 'completed'
  diagnosticConfig: jsonb('diagnostic_config')
    .$type<{ questionCount: number }>()
    .notNull()
    .default({ questionCount: 10 }),
  diagnosticState: jsonb('diagnostic_state')
    .$type<{
      questionIds: string[];
      currentIndex: number;
      responses: Array<{
        questionId: string;
        skillId: string;
        subject: string;
        selectedOption: string | null;
        outcome: 'correct' | 'incorrect' | 'skipped';
        isGuess: boolean;
        misconceptionId: string | null;
        timeSpentMs: number;
        difficulty: number;
      }>;
      pausedAt?: string | null;
      completedAt?: string | null;
    } | null>()
    .default(null),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const skills = pgTable('skills', {
  id: text('id').primaryKey(),
  subject: text('subject').notNull(),
  topic: text('topic').notNull(),
  name: text('name').notNull(),
  prerequisiteSkillId: text('prerequisite_skill_id'),
  syllabusRef: text('syllabus_ref').notNull(),
  description: text('description').notNull(),
});

export interface OptionExplanation {
  option: string;
  label: string;
  represents: string;
  whatRight: string;
  whereBroke: string;
  misconceptionId: string | null;
  misconceptionLabel: string | null;
}

export interface MarkingCriterion {
  code: string; // e.g. 'M1', 'A1'
  description: string;
  marks: number;
  acceptedPatterns: string[];
}

export const questions = pgTable('questions', {
  id: text('id').primaryKey(),
  subject: text('subject').notNull(),
  topic: text('topic').notNull(),
  skillId: text('skill_id')
    .references(() => skills.id)
    .notNull(),
  exam: text('exam').notNull(), // 'UTME' | 'WASSCE'
  format: text('format').notNull(), // 'utme_objective' | 'wassce_objective' | 'wassce_theory' | 'practical_style'
  difficulty: integer('difficulty').notNull().default(2), // 1 (foundation) | 2 (moderate) | 3 (challenging)
  stem: text('stem').notNull(),
  options: jsonb('options').$type<Record<string, string> | null>().default(null),
  correctOption: text('correct_option').notNull(),
  optionExplanations: jsonb('option_explanations')
    .$type<Record<string, OptionExplanation>>()
    .notNull(),
  workedSolution: text('worked_solution').notNull(),
  alternativeMethods: jsonb('alternative_methods').$type<string[]>().default([]),
  plainEnglish: text('plain_english').notNull(),
  cue: text('cue').notNull(),
  analogy: text('analogy').notNull(),
  diagramNote: text('diagram_note').notNull().default(''),
  markingScheme: jsonb('marking_scheme').$type<MarkingCriterion[] | null>().default(null),
  twinQuestionId: text('twin_question_id'),
  // Provenance & Honesty fields (Master Prompt Section 3 & 8)
  sourceType: text('source_type').notNull(), // 'original_exam_style' | 'licensed_past_question' | 'teacher_authored'
  completenessStatus: text('completeness_status').notNull().default('original_practice'), // 'complete_paper' | 'partial_paper' | 'year_collection' | 'original_practice'
  keyAuthority: text('key_authority').notNull().default('smartyou_verified_solution'), // 'official_marking_scheme' | 'publisher_key' | 'smartyou_verified_solution'
  sourceReference: text('source_reference'),
  candidateType: text('candidate_type').notNull().default('all'), // 'school' | 'private' | 'all'
  examSession: text('exam_session'), // 'May/June' | 'Nov/Dec' | 'UTME'
  conflictStatus: text('conflict_status').notNull().default('verified'), // 'verified' | 'disputed' | 'unresolved'
  conflictNote: text('conflict_note'),
  memoryTrick: text('memory_trick'),
  keyTakeaway: text('key_takeaway'),
  watchOutAction: text('watch_out_action'),
  year: integer('year'), // past questions ONLY
  paper: text('paper'), // past questions ONLY
  questionNo: integer('question_no'), // past questions ONLY
  rightsStatus: text('rights_status'), // required for past questions before publishing
  verifiedBy: text('verified_by'),
  secondReviewer: text('second_reviewer'),
  verifiedAt: timestamp('verified_at'),
  syllabusRef: text('syllabus_ref').notNull(),
  status: text('status').notNull().default('draft'), // 'draft' | 'verified' | 'published'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const attempts = pgTable('attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  questionId: text('question_id')
    .references(() => questions.id)
    .notNull(),
  skillId: text('skill_id')
    .references(() => skills.id)
    .notNull(),
  selectedOption: text('selected_option'),
  writtenWork: text('written_work'),
  misconceptionId: text('misconception_id'),
  outcome: text('outcome').notNull(), // 'correct' | 'incorrect' | 'skipped'
  marksEarned: real('marks_earned'),
  marksTotal: real('marks_total'),
  teacherReviewFlag: boolean('teacher_review_flag').notNull().default(false),
  teacherFeedback: text('teacher_feedback'),
  teacherReviewedBy: text('teacher_reviewed_by'),
  teacherReviewedAt: timestamp('teacher_reviewed_at'),
  selfExplanation: text('self_explanation'),
  hintsUsed: integer('hints_used').notNull().default(0),
  helpType: text('help_type').notNull().default('worked_steps'), // 'worked_steps' | 'diagram' | 'everyday_analogy' | 'plain_english'
  isNewQuestion: boolean('is_new_question').notNull().default(true),
  isRetry: boolean('is_retry').notNull().default(false),
  originalAttemptId: integer('original_attempt_id'),
  attemptMode: text('attempt_mode').notNull().default('independent'), // 'independent' | 'reported_guess' | 'skip' | 'retry_after_explanation'
  sessionType: text('session_type').notNull().default('guided'), // 'diagnostic' | 'guided' | 'mock' | 'mistake_retest'
  timeSpentMs: integer('time_spent_ms').notNull().default(0),
  idempotencyKey: text('idempotency_key').unique(),
  attemptedAt: timestamp('attempted_at').defaultNow().notNull(),
});

export const skillState = pgTable(
  'skill_state',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    skillId: text('skill_id')
      .references(() => skills.id)
      .notNull(),
    status: text('status').notNull().default('still_to_check'), // 'still_to_check' | 'priority' | 'developing' | 'strong' | 'mastered'
    priorityReason: text('priority_reason'),
    errorPatternCounts: jsonb('error_pattern_counts')
      .$type<Record<string, number>>()
      .notNull()
      .default({}),
    unaidedCorrectQuestionIds: jsonb('unaided_correct_question_ids')
      .$type<string[]>()
      .notNull()
      .default([]),
    unaidedCorrectDays: jsonb('unaided_correct_days')
      .$type<string[]>()
      .notNull()
      .default([]),
    firstUnaidedCorrectAt: timestamp('first_unaided_correct_at'),
    masteredAt: timestamp('mastered_at'),
    recommendedHelpType: text('recommended_help_type').notNull().default('worked_steps'),
    prerequisiteNeeded: boolean('prerequisite_needed').notNull().default(false),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('skill_state_user_skill_idx').on(table.userId, table.skillId)]
);

export const helpEffectiveness = pgTable(
  'help_effectiveness',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    skillId: text('skill_id')
      .references(() => skills.id)
      .notNull(),
    helpType: text('help_type').notNull(),
    usesCount: integer('uses_count').notNull().default(0),
    followedByIndependentSuccessCount: integer('followed_by_independent_success_count')
      .notNull()
      .default(0),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('help_effectiveness_user_skill_type_idx').on(
      table.userId,
      table.skillId,
      table.helpType
    ),
  ]
);

export const flashcards = pgTable(
  'flashcards',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    misconceptionId: text('misconception_id').notNull(),
    subject: text('subject').notNull(),
    skillId: text('skill_id'),
    front: text('front').notNull(),
    back: text('back').notNull(),
    example: text('example').notNull(),
    source: text('source').notNull().default('mistake'), // 'mistake' | 'curated'
    intervalDays: integer('interval_days').notNull().default(1),
    repetitions: integer('repetitions').notNull().default(0),
    dueAt: timestamp('due_at').defaultNow().notNull(),
    lastReviewedAt: timestamp('last_reviewed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('flashcards_user_misconception_idx').on(table.userId, table.misconceptionId)]
);

export const studyPlans = pgTable('study_plans', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  planDate: text('plan_date').notNull(), // YYYY-MM-DD in student's timezone
  dailyMinutes: integer('daily_minutes').notNull().default(20),
  prioritySkillId: text('priority_skill_id'),
  dueFlashcardsCount: integer('due_flashcards_count').notNull().default(0),
  breadthTopic: text('breadth_topic'),
  whyThisLesson: text('why_this_lesson').notNull(),
  evidenceAttemptIds: jsonb('evidence_attempt_ids').$type<number[]>().notNull().default([]),
  completed: boolean('completed').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const itemStats = pgTable('item_stats', {
  questionId: text('question_id')
    .primaryKey()
    .references(() => questions.id, { onDelete: 'cascade' }),
  attemptsCount: integer('attempts_count').notNull().default(0),
  correctCount: integer('correct_count').notNull().default(0),
  optionDistribution: jsonb('option_distribution')
    .$type<Record<string, number>>()
    .notNull()
    .default({}),
  timesMs: jsonb('times_ms').$type<number[]>().notNull().default([]),
  medianTimeMs: integer('median_time_ms').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const syncLog = pgTable('sync_log', {
  idempotencyKey: text('idempotency_key').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  syncedAt: timestamp('synced_at').defaultNow().notNull(),
});

export const mockSessions = pgTable('mock_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  exam: text('exam').notNull().default('UTME'),
  subjects: jsonb('subjects').$type<string[]>().notNull(),
  questionIds: jsonb('question_ids').$type<string[]>().notNull(),
  answers: jsonb('answers').$type<Record<string, string>>().notNull().default({}),
  flaggedIds: jsonb('flagged_ids').$type<string[]>().notNull().default([]),
  timeByQuestionMs: jsonb('time_by_question_ms').$type<Record<string, number>>().notNull().default({}),
  durationSeconds: integer('duration_seconds').notNull().default(1800),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  submittedAt: timestamp('submitted_at'),
  scoreBreakdown: jsonb('score_breakdown')
    .$type<Record<string, { correct: number; total: number }> | null>()
    .default(null),
  estimatedRangeLow: integer('estimated_range_low'),
  estimatedRangeHigh: integer('estimated_range_high'),
});

export const classrooms = pgTable('classrooms', {
  id: serial('id').primaryKey(),
  teacherId: integer('teacher_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  subject: text('subject').notNull(),
  joinCode: text('join_code').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const classroomMembers = pgTable(
  'classroom_members',
  {
    id: serial('id').primaryKey(),
    classroomId: integer('classroom_id')
      .references(() => classrooms.id, { onDelete: 'cascade' })
      .notNull(),
    studentId: integer('student_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('classroom_members_class_student_idx').on(table.classroomId, table.studentId)]
);

export const assignments = pgTable('assignments', {
  id: serial('id').primaryKey(),
  classroomId: integer('classroom_id')
    .references(() => classrooms.id, { onDelete: 'cascade' })
    .notNull(),
  teacherId: integer('teacher_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  skillId: text('skill_id')
    .references(() => skills.id)
    .notNull(),
  targetQuestions: integer('target_questions').notNull().default(5),
  dueDate: text('due_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const duels = pgTable('duels', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  subject: text('subject').notNull(),
  exam: text('exam').notNull().default('UTME'),
  year: integer('year').notNull().default(2026),
  questionIds: jsonb('question_ids').$type<string[]>().notNull(),
  creatorId: integer('creator_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  creatorName: text('creator_name').notNull(),
  creatorScore: integer('creator_score'),
  creatorTimeMs: integer('creator_time_ms'),
  creatorAnswers: jsonb('creator_answers').$type<Record<string, string> | null>().default(null),
  creatorSubmittedAt: timestamp('creator_submitted_at'),
  challengerId: integer('challenger_id').references(() => users.id, { onDelete: 'set null' }),
  challengerName: text('challenger_name'),
  challengerScore: integer('challenger_score'),
  challengerTimeMs: integer('challenger_time_ms'),
  challengerAnswers: jsonb('challenger_answers').$type<Record<string, string> | null>().default(null),
  challengerSubmittedAt: timestamp('challenger_submitted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const parentReportShares = pgTable('parent_report_shares', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  token: text('token').notNull().unique(),
  label: text('label').notNull().default('Weekly Parent Report'),
  expiresAt: timestamp('expires_at').notNull(),
  revokedAt: timestamp('revoked_at'),
  lastViewedAt: timestamp('last_viewed_at'),
  viewCount: integer('view_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const savedQuestions = pgTable(
  'saved_questions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    questionId: text('question_id')
      .references(() => questions.id, { onDelete: 'cascade' })
      .notNull(),
    note: text('note').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_questions_user_question_idx').on(table.userId, table.questionId)]
);

export const questionReports = pgTable('question_reports', {
  id: serial('id').primaryKey(),
  questionId: text('question_id')
    .references(() => questions.id, { onDelete: 'cascade' })
    .notNull(),
  reportedByUserId: integer('reported_by_user_id')
    .references(() => users.id, { onDelete: 'set null' }),
  reporterName: text('reporter_name').notNull().default('Student'),
  issueType: text('issue_type').notNull(), // 'conflicting_key' | 'ambiguous_wording' | 'missing_diagram' | 'obsolete_convention' | 'other'
  details: text('details').notNull(),
  status: text('status').notNull().default('open'), // 'open' | 'resolved' | 'dismissed'
  resolutionNote: text('resolution_note'),
  resolvedBy: text('resolved_by'),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const essaySubmissions = pgTable('essay_submissions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  promptId: text('prompt_id').notNull(),
  essayType: text('essay_type').notNull(), // 'formal_letter' | 'informal_letter' | 'argumentative' | 'expository' | 'speech' | 'summary'
  title: text('title').notNull(),
  content: text('content').notNull(),
  wordCount: integer('word_count').notNull().default(0),
  contentScore: integer('content_score').notNull().default(0), // /10
  organisationScore: integer('organisation_score').notNull().default(0), // /10
  expressionScore: integer('expression_score').notNull().default(0), // /20
  mechanicalScore: integer('mechanical_score').notNull().default(0), // /10
  totalScore: integer('total_score').notNull().default(0), // /50
  feedbackJson: jsonb('feedback_json')
    .$type<{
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
    }>()
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const weeklyChallengeEntries = pgTable(
  'weekly_challenge_entries',
  {
    id: serial('id').primaryKey(),
    weekKey: text('week_key').notNull(), // e.g. '2026-W51'
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    firstName: text('first_name').notNull(),
    exam: text('exam').notNull().default('UTME'),
    score: integer('score').notNull().default(0),
    totalQuestions: integer('total_questions').notNull().default(12),
    accuracyPct: integer('accuracy_pct').notNull().default(0),
    durationSec: integer('duration_sec').notNull().default(0),
    submittedAt: timestamp('submitted_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('weekly_challenge_week_user_idx').on(table.weekKey, table.userId)]
);



