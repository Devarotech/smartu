export type ExamType = 'UTME' | 'WASSCE';
export type QuestionFormat =
  | 'utme_objective'
  | 'wassce_objective'
  | 'wassce_theory'
  | 'practical_style';
export type SourceType = 'original_exam_style' | 'licensed_past_question' | 'teacher_authored';
export type QuestionStatus = 'draft' | 'verified' | 'published';
export type AttemptOutcome = 'correct' | 'incorrect' | 'skipped';
export type AttemptMode =
  | 'independent'
  | 'reported_guess'
  | 'skip'
  | 'retry_after_explanation';
export type HelpType = 'worked_steps' | 'everyday_analogy' | 'diagram' | 'plain_english';
export type SkillReadinessStatus =
  | 'still_to_check'
  | 'priority'
  | 'developing'
  | 'strong'
  | 'mastered';
export type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';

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
  code: string;
  description: string;
  marks: number;
  acceptedPatterns: string[];
}

export interface SkillRecord {
  id: string;
  subject: string;
  topic: string;
  name: string;
  prerequisiteSkillId: string | null;
  syllabusRef: string;
  description: string;
}

export type CompletenessLabel =
  | 'complete_paper'
  | 'partial_paper'
  | 'year_collection'
  | 'original_practice';
export type KeyAuthority =
  | 'official_marking_scheme'
  | 'publisher_key'
  | 'smartyou_verified_solution';
export type ConflictStatus = 'verified' | 'disputed' | 'unresolved';

export interface QuestionRecord {
  id: string;
  subject: string;
  topic: string;
  skillId: string;
  exam: ExamType;
  format: QuestionFormat;
  difficulty: 1 | 2 | 3;
  stem: string;
  passageTitle?: string | null;
  passageText?: string | null;
  options: Record<string, string> | null;
  correctOption: string;
  optionExplanations: Record<string, OptionExplanation>;
  workedSolution: string;
  alternativeMethods?: string[];
  plainEnglish: string;
  cue: string;
  analogy: string;
  diagramNote: string;
  markingScheme: MarkingCriterion[] | null;
  twinQuestionId: string | null;
  sourceType: SourceType;
  completenessStatus?: CompletenessLabel;
  keyAuthority?: KeyAuthority;
  sourceReference?: string | null;
  candidateType?: 'school' | 'private' | 'all';
  examSession?: string | null;
  conflictStatus?: ConflictStatus;
  conflictNote?: string | null;
  memoryTrick?: string | null;
  keyTakeaway?: string | null;
  watchOutAction?: string | null;
  year: number | null;
  paper: string | null;
  questionNo: number | null;
  rightsStatus: string | null;
  verifiedBy: string | null;
  secondReviewer: string | null;
  verifiedAt: string | null;
  syllabusRef: string;
  status: QuestionStatus;
}

export interface AttemptRecord {
  id: number;
  userId: number;
  questionId: string;
  skillId: string;
  selectedOption: string | null;
  writtenWork: string | null;
  misconceptionId: string | null;
  outcome: AttemptOutcome;
  marksEarned: number | null;
  marksTotal: number | null;
  teacherReviewFlag: boolean;
  selfExplanation: string | null;
  hintsUsed: number;
  helpType: HelpType;
  isNewQuestion: boolean;
  isRetry?: boolean;
  originalAttemptId?: number | null;
  attemptMode: AttemptMode;
  sessionType: 'diagnostic' | 'guided' | 'mock' | 'mistake_retest';
  timeSpentMs: number;
  idempotencyKey: string | null;
  attemptedAt: string;
}

export interface SkillStateRecord {
  skillId: string;
  status: SkillReadinessStatus;
  priorityReason: string | null;
  errorPatternCounts: Record<string, number>;
  unaidedCorrectQuestionIds: string[];
  unaidedCorrectDays: string[];
  firstUnaidedCorrectAt: string | null;
  masteredAt: string | null;
  recommendedHelpType: HelpType;
  prerequisiteNeeded: boolean;
}

export interface HelpEffectivenessRecord {
  skillId: string;
  helpType: HelpType;
  usesCount: number;
  followedByIndependentSuccessCount: number;
}

export interface FlashcardRecord {
  id: number;
  userId: number;
  misconceptionId: string;
  subject: string;
  skillId: string | null;
  front: string;
  back: string;
  example: string;
  source: 'mistake' | 'curated';
  intervalDays: number;
  repetitions: number;
  dueAt: string;
  lastReviewedAt: string | null;
}

export interface DiagnosticResponse {
  questionId: string;
  skillId: string;
  subject: string;
  selectedOption: string | null;
  outcome: AttemptOutcome;
  isGuess: boolean;
  misconceptionId: string | null;
  timeSpentMs: number;
  difficulty: number;
}

export interface DiagnosticState {
  questionIds: string[];
  currentIndex: number;
  responses: DiagnosticResponse[];
  pausedAt?: string | null;
  completedAt?: string | null;
}

export interface ReturningBriefing {
  greeting: string;
  timePhrase: string | null;
  practisedSummary: string;
  gotRightSummary: string;
  errorPatternSummary: string | null;
  whyThisLesson: string;
  recommendedPlan: {
    dailyMinutes: number;
    prioritySkillId: string | null;
    prioritySkillName: string | null;
    prioritySubject: string | null;
    dueFlashcardsCount: number;
    breadthTopic: string | null;
    recommendedHelpType: HelpType;
    offerHarderApplication: boolean;
  };
  evidenceAttemptIds: number[];
  resumeDiagnostic: boolean;
  diagnosticProgress?: { answered: number; total: number };
}
