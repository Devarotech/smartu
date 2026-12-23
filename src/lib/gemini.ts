import { GoogleGenAI } from '@google/genai';

function createClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

type SupportedTextModel = 'gemini-helium' | 'gemini-3.5-flash-lite' | 'gemini-4-neon';

export interface AiHealthMetrics {
  totalRequests: number;
  liveSuccessCount: number;
  failoverSuccessCount: number;
  preVerifiedFallbackCount: number;
  failureCount: number;
  avgLatencyMs: number;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastErrorSummary: string | null;
}

const aiTelemetry = {
  totalRequests: 0,
  liveSuccessCount: 0,
  failoverSuccessCount: 0,
  preVerifiedFallbackCount: 0,
  failureCount: 0,
  totalLatencyMs: 0,
  completedRequests: 0,
  lastSuccessAt: null as string | null,
  lastErrorAt: null as string | null,
  lastErrorSummary: null as string | null,
};

export function recordPreVerifiedFallback(reason?: string): void {
  aiTelemetry.preVerifiedFallbackCount += 1;
  aiTelemetry.lastErrorAt = new Date().toISOString();
  if (reason) aiTelemetry.lastErrorSummary = reason.slice(0, 140);
}

export function getAiHealthMetrics(): AiHealthMetrics {
  return {
    totalRequests: aiTelemetry.totalRequests,
    liveSuccessCount: aiTelemetry.liveSuccessCount,
    failoverSuccessCount: aiTelemetry.failoverSuccessCount,
    preVerifiedFallbackCount: aiTelemetry.preVerifiedFallbackCount,
    failureCount: aiTelemetry.failureCount,
    avgLatencyMs:
      aiTelemetry.completedRequests > 0
        ? Math.round(aiTelemetry.totalLatencyMs / aiTelemetry.completedRequests)
        : 0,
    lastSuccessAt: aiTelemetry.lastSuccessAt,
    lastErrorAt: aiTelemetry.lastErrorAt,
    lastErrorSummary: aiTelemetry.lastErrorSummary,
  };
}

interface TimedCacheEntry {
  value: string;
  expiresAt: number;
}

const FAST_TUTOR_CACHE = new Map<string, TimedCacheEntry>();
const FAST_TUTOR_CACHE_TTL_MS = 15 * 60 * 1000;
const FAST_TUTOR_CACHE_MAX = 250;

function getCachedTutorReply(key: string): string | null {
  const entry = FAST_TUTOR_CACHE.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    FAST_TUTOR_CACHE.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedTutorReply(key: string, value: string): void {
  if (!value) return;
  if (FAST_TUTOR_CACHE.size >= FAST_TUTOR_CACHE_MAX) {
    const oldestKey = FAST_TUTOR_CACHE.keys().next().value;
    if (oldestKey) FAST_TUTOR_CACHE.delete(oldestKey);
  }
  FAST_TUTOR_CACHE.set(key, { value, expiresAt: Date.now() + FAST_TUTOR_CACHE_TTL_MS });
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const timeoutErr = new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`);
      (timeoutErr as any).status = 504;
      reject(timeoutErr);
    }, timeoutMs);
    promise.then(
      (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isRetryableGeminiError(err: any): boolean {
  const msg = String(err?.message || '').toLowerCase();
  const status = Number(err?.status || err?.code || 0);
  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('429') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable') ||
    msg.includes('timed out') ||
    msg.includes('timeout') ||
    msg.includes('resource_exhausted') ||
    msg.includes('deadline')
  );
}

export function formatFriendlyGeminiError(err: any, fallbackMessage: string): { status: number; message: string } {
  const raw = String(err?.message || '');
  const lower = raw.toLowerCase();
  const code = Number(err?.status || err?.code || 0);

  if (lower.includes('not configured on the server')) {
    return {
      status: 503,
      message: 'Live AI tutor is not configured on this server yet. Your verified 9-part notes remain ready.',
    };
  }
  if (code === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      status: 503,
      message: 'The AI tutor API key needs attention in Settings > Secrets. Your verified 9-part notes remain available.',
    };
  }
  if (code === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Live AI tutor hit a brief rate limit. Please wait a few seconds and tap Retry.',
    };
  }
  if (isRetryableGeminiError(err)) {
    return {
      status: 503,
      message: 'Our live AI tutor is experiencing a short traffic spike. Please tap Retry in a few seconds.',
    };
  }
  return {
    status: 503,
    message: raw && raw.length < 180 && !/^\d{3}\s/.test(raw) ? raw : fallbackMessage,
  };
}

async function createInteractionWithFallback(
  ai: GoogleGenAI,
  models: SupportedTextModel[],
  request: Record<string, any>,
  timeoutMs = 12000
): Promise<{ output_text?: string }> {
  aiTelemetry.totalRequests += 1;
  const startedAt = Date.now();
  let lastError: any = null;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    // Adjust thinking_level safely per model: "minimal" is supported on gemini-helium and
    // gemini-3.5-flash-lite, while gemini-4-neon requires at least "low".
    const reqCopy: Record<string, any> = { ...request, model };
    if (reqCopy.generation_config?.thinking_level === 'minimal' && model === 'gemini-4-neon') {
      reqCopy.generation_config = { ...reqCopy.generation_config, thinking_level: 'low' };
    } else if (model === 'gemini-3.5-flash-lite' && reqCopy.generation_config?.thinking_level) {
      reqCopy.generation_config = { ...reqCopy.generation_config, thinking_level: 'minimal' };
    }

    // Up to 2 attempts on the primary model for quick transient 503 spikes, 1 attempt on failover models
    const maxAttempts = i === 0 ? 2 : 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = (await withTimeout(
          ai.interactions.create(reqCopy as any),
          timeoutMs,
          model
        )) as { output_text?: string };
        if (result && typeof result.output_text === 'string' && result.output_text.trim().length > 0) {
          aiTelemetry.liveSuccessCount += 1;
          if (i > 0) aiTelemetry.failoverSuccessCount += 1;
          aiTelemetry.totalLatencyMs += Date.now() - startedAt;
          aiTelemetry.completedRequests += 1;
          aiTelemetry.lastSuccessAt = new Date().toISOString();
          return result;
        }
        lastError = new Error(`${model} returned an empty response.`);
      } catch (err: any) {
        lastError = err;
        const retryable = isRetryableGeminiError(err);
        if (attempt < maxAttempts && retryable && !String(err?.message || '').toLowerCase().includes('timed out')) {
          await new Promise((r) => setTimeout(r, 350 * attempt));
          continue;
        }
        const hasNext = i < models.length - 1;
        if (!hasNext || !retryable) {
          const status = Number(err?.status || err?.code || 0);
          const msg = String(err?.message || '').toLowerCase();
          const isPaidOrModelFallback =
            hasNext && (status === 403 || status === 404 || msg.includes('not found') || msg.includes('billing'));
          if (!isPaidOrModelFallback) {
            aiTelemetry.failureCount += 1;
            aiTelemetry.lastErrorAt = new Date().toISOString();
            aiTelemetry.lastErrorSummary = String(err?.message || 'AI request failed').slice(0, 140);
            throw err;
          }
        }
        break;
      }
    }

    // Short jitter before failing over to next independent model pool
    if (i < models.length - 1) {
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  aiTelemetry.failureCount += 1;
  aiTelemetry.lastErrorAt = new Date().toISOString();
  aiTelemetry.lastErrorSummary = String(lastError?.message || 'All AI tutor models busy').slice(0, 140);
  throw lastError || new Error('All AI tutor models are temporarily busy.');
}

/**
 * Deterministic pre-verified academic fallbacks built exclusively from human-verified
 * question metadata when live AI services experience temporary 503/timeout outages.
 */
export function buildPreVerifiedHint(params: {
  topic: string;
  cue: string;
  plainEnglish?: string;
}): string {
  const cue = params.cue?.trim() || `Focus on the core rule for ${params.topic}.`;
  return `Exam-hall cue (${params.topic}): ${cue} Check your units and condition words carefully before locking in your answer.`;
}

export function buildPreVerifiedRephrase(params: {
  verifiedCorrectOption: string;
  verifiedWorkedSolution: string;
  plainEnglish: string;
  analogy: string;
  cue: string;
  style: 'simpler_steps' | 'fresh_nigerian_analogy' | 'visual_mental_model';
}): string {
  if (params.style === 'fresh_nigerian_analogy') {
    return [
      `Everyday analogy: ${params.analogy || params.plainEnglish}`,
      `Why it matches verified answer (${params.verifiedCorrectOption}): ${params.plainEnglish}`,
      `Exam cue: ${params.cue}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }
  if (params.style === 'visual_mental_model') {
    return [
      `Mental check: ${params.cue}`,
      `Rule in plain English: ${params.plainEnglish}`,
      `Verified steps (${params.verifiedCorrectOption}): ${params.verifiedWorkedSolution}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }
  return [
    `1. Core rule: ${params.plainEnglish}`,
    `2. Worked step: ${params.verifiedWorkedSolution}`,
    `3. Verified answer: ${params.verifiedCorrectOption} — Cue: ${params.cue}`,
  ].join('\n');
}

export function buildPreVerifiedFollowUp(params: {
  topic: string;
  verifiedCorrectOption: string;
  verifiedCorrectText: string;
  verifiedWorkedSolution: string;
  verifiedPlainEnglish: string;
  cue: string;
  selectedOption: string | null;
  selectedWhereBroke?: string | null;
  studentQuestion: string;
}): string {
  const parts: string[] = [
    `Grounded verified walkthrough (${params.topic}):`,
    `• Verified rule: ${params.verifiedPlainEnglish}`,
    `• Exact step: ${params.verifiedWorkedSolution}`,
  ];
  if (params.selectedOption && params.selectedWhereBroke) {
    parts.push(`• Why Option ${params.selectedOption} broke down: ${params.selectedWhereBroke}`);
  }
  parts.push(
    `• Verified answer: ${params.verifiedCorrectOption}${params.verifiedCorrectText ? ` (${params.verifiedCorrectText})` : ''}. Exam cue: ${params.cue}`
  );
  return parts.join('\n');
}

export interface GuidedQuestionSolution {
  verdictOnStudentAttempt: string;
  examinerFocus: string;
  directAnswer: string;
  workedSteps: string[];
  plainEnglish: string;
  optionBreakdown: Array<{ option: string; verdict: 'correct' | 'wrong'; reason: string }>;
  examCue: string;
  commonTrap: string;
  watchOutAction: string;
  nigerianAnalogy: string;
  analogyBoundary: string;
  memoryTrick: string;
  keyTakeaway: string;
  checkUnderstanding: {
    label: string;
    prompt: string;
    answer: string;
  };
}

/**
 * Rephrases an already human-verified explanation into simpler Nigerian student-friendly language
 * or a fresh everyday analogy. NEVER generates or modifies answer keys.
 */
export async function rephraseVerifiedExplanation(params: {
  stem: string;
  verifiedCorrectOption: string;
  verifiedWorkedSolution: string;
  style: 'simpler_steps' | 'fresh_nigerian_analogy' | 'visual_mental_model';
}): Promise<string> {
  const cacheKey = `rephrase:${params.style}:${params.verifiedCorrectOption}:${params.stem.slice(0, 120)}`;
  const cached = getCachedTutorReply(cacheKey);
  if (cached) return cached;

  const ai = createClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const stylePrompt: Record<typeof params.style, string> = {
    simpler_steps:
      'Break down the verified worked solution into 3 short, crystal-clear bullet steps for an SS3 student in Nigeria. Keep the exact verified answer unchanged.',
    fresh_nigerian_analogy:
      'Explain the exact same concept using a fresh, accurate everyday Nigerian analogy (market pricing, Lagos/Abuja transport, football, generator/NEPA, or mobile data) and explicitly map it back to the verified answer.',
    visual_mental_model:
      'Describe a simple 3-line text diagram or mental picture that makes the verified method unforgettable in an exam hall.',
  };

  const interaction = await createInteractionWithFallback(
    ai,
    ['gemini-3.5-flash-lite', 'gemini-helium'],
    {
      store: false,
      generation_config: { thinking_level: 'minimal' },
      system_instruction:
        'You are SmartYou, a calm, accurate Nigerian WAEC & JAMB tutor. NEVER change the verified answer key or invent new numerical values. Keep your response under 110 words and plain, readable prose.',
      input: `Question: ${params.stem}\nVerified Correct Answer: ${params.verifiedCorrectOption}\nVerified Worked Solution: ${params.verifiedWorkedSolution}\n\nTask: ${stylePrompt[params.style]}`,
    },
    15000
  );

  const text = (interaction.output_text || '').trim();
  if (!text) {
    throw new Error('Alternative wording service returned an empty response. Please retry.');
  }
  setCachedTutorReply(cacheKey, text);
  return text;
}

export type AllowedQuestionImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

/**
 * Guided 9-part Master Prompt study walkthrough for a student's own pasted or photographed
 * homework/exam question. Strictly separated from SmartYou's human-verified exam question bank.
 */
export async function solveStudentQuestion(params: {
  subject: string;
  exam: string;
  questionText: string;
  studentAttempt?: string;
  imageBase64?: string;
  imageMimeType?: AllowedQuestionImageMime;
}): Promise<GuidedQuestionSolution> {
  const ai = createClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const textPrompt = [
    `Exam target: ${params.exam}`,
    `Subject: ${params.subject}`,
    params.imageBase64
      ? 'The student uploaded a photo of a homework or past-paper question. Carefully read every number, diagram, equation, and option in the image before solving. Never invent unreadable measurements—flag them if unclear.'
      : null,
    params.questionText
      ? `Student question / note:\n${params.questionText}`
      : 'Student question: Read and solve the question shown in the attached photo.',
    params.studentAttempt
      ? `Student's own chosen answer / working: ${params.studentAttempt}\nGive direct, encouraging feedback on this attempt first before explaining every option.`
      : 'Student did not provide an attempt yet — note this gently and walk through the full lesson.',
  ]
    .filter(Boolean)
    .join('\n');

  const inputPayload =
    params.imageBase64 && params.imageMimeType
      ? [
          {
            type: 'image' as const,
            mime_type: params.imageMimeType,
            data: params.imageBase64,
          },
          {
            type: 'text' as const,
            text: textPrompt,
          },
        ]
      : textPrompt;

  const interaction = await createInteractionWithFallback(
    ai,
    ['gemini-3.5-flash-lite', 'gemini-helium'],
    {
      store: false,
      generation_config: { thinking_level: 'low' },
      system_instruction:
        'You are SmartYou, an expert Nigerian WAEC WASSCE and JAMB UTME tutor. Solve the student’s question independently, double-check all arithmetic, units, and wording, and respond strictly in the requested 9-part JSON structure. Use clear, encouraging English suitable for a Nigerian secondary school student. Never assign an invented past-paper year to original practice questions.',
      input: inputPayload,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          verdictOnStudentAttempt: {
            type: 'string',
            description: 'Direct, encouraging verdict on the student’s chosen option or working (or friendly intro if none supplied).',
          },
          examinerFocus: {
            type: 'string',
            description: 'What syllabus principle the examiner is testing and any condition words ("except", "least", "at rest", etc.) to spot.',
          },
          directAnswer: {
            type: 'string',
            description: 'Concise final answer with exact units or chosen option letter.',
          },
          workedSteps: {
            type: 'array',
            items: { type: 'string' },
            description: '3 to 5 clear numbered step-by-step working lines plus a quick verification check.',
          },
          plainEnglish: {
            type: 'string',
            description: '1 to 2 sentences explaining why the rule works in plain everyday English.',
          },
          optionBreakdown: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                option: { type: 'string', description: 'Option label such as A, B, C, D or common wrong method.' },
                verdict: { type: 'string', enum: ['correct', 'wrong'] },
                reason: { type: 'string', description: 'Why this option works or exactly why it fails.' },
              },
              required: ['option', 'verdict', 'reason'],
            },
            description: 'Explain EVERY option present in the question (or 2-3 common wrong answers if open-ended theory).',
          },
          examCue: {
            type: 'string',
            description: 'Short WAEC/JAMB exam-hall cue to recognise this question pattern fast.',
          },
          commonTrap: {
            type: 'string',
            description: 'The #1 trap Nigerian students fall into on this question.',
          },
          watchOutAction: {
            type: 'string',
            description: 'One concrete check the student should do BEFORE locking in an answer next time.',
          },
          nigerianAnalogy: {
            type: 'string',
            description: 'A grounded, accurate everyday Nigerian analogy (market, danfo/bus, football, home, school).',
          },
          analogyBoundary: {
            type: 'string',
            description: 'One short sentence noting where the analogy stops so it does not mislead.',
          },
          memoryTrick: {
            type: 'string',
            description: 'A short, catchy mnemonic or memory hook for the exam hall.',
          },
          keyTakeaway: {
            type: 'string',
            description: 'Exactly ONE crisp takeaway sentence summarising the core rule.',
          },
          checkUnderstanding: {
            type: 'object',
            properties: {
              prompt: { type: 'string', description: 'One brand-new Original Practice follow-up question testing the same rule with fresh values.' },
              answer: { type: 'string', description: 'Short worked answer to the Original Practice check question.' },
            },
            required: ['prompt', 'answer'],
          },
        },
        required: [
          'verdictOnStudentAttempt',
          'examinerFocus',
          'directAnswer',
          'workedSteps',
          'plainEnglish',
          'optionBreakdown',
          'examCue',
          'commonTrap',
          'watchOutAction',
          'nigerianAnalogy',
          'analogyBoundary',
          'memoryTrick',
          'keyTakeaway',
          'checkUnderstanding',
        ],
      },
    },
    },
    22000
  );

  const rawText = (interaction.output_text || '').trim();
  if (!rawText) {
    throw new Error('Guided solver returned an empty response. Please try again.');
  }

  const parsed = JSON.parse(rawText) as Partial<GuidedQuestionSolution>;
  return {
    verdictOnStudentAttempt: String(parsed.verdictOnStudentAttempt || '').trim(),
    examinerFocus: String(parsed.examinerFocus || '').trim(),
    directAnswer: String(parsed.directAnswer || '').trim(),
    workedSteps: Array.isArray(parsed.workedSteps)
      ? parsed.workedSteps.map((s) => String(s).trim()).filter(Boolean)
      : [],
    plainEnglish: String(parsed.plainEnglish || '').trim(),
    optionBreakdown: Array.isArray(parsed.optionBreakdown)
      ? parsed.optionBreakdown
          .filter((o) => o && typeof o.option === 'string')
          .map((o) => ({
            option: String(o.option).trim(),
            verdict: o.verdict === 'correct' ? 'correct' : 'wrong',
            reason: String(o.reason || '').trim(),
          }))
      : [],
    examCue: String(parsed.examCue || '').trim(),
    commonTrap: String(parsed.commonTrap || '').trim(),
    watchOutAction: String(parsed.watchOutAction || '').trim(),
    nigerianAnalogy: String(parsed.nigerianAnalogy || '').trim(),
    analogyBoundary: String(parsed.analogyBoundary || '').trim(),
    memoryTrick: String(parsed.memoryTrick || '').trim(),
    keyTakeaway: String(parsed.keyTakeaway || '').trim(),
    checkUnderstanding: {
      label: 'Original practice',
      prompt: String(parsed.checkUnderstanding?.prompt || '').trim(),
      answer: String(parsed.checkUnderstanding?.answer || '').trim(),
    },
  };
}

/**
 * Generates a short Socratic exam-hall hint BEFORE the student submits their answer.
 * Strictly forbidden from revealing the final option letter or final numeric answer.
 */
export async function generateQuestionHint(params: {
  exam: string;
  subject: string;
  topic: string;
  stem: string;
  cue: string;
}): Promise<string> {
  const cacheKey = `hint:${params.subject}:${params.stem.slice(0, 120)}`;
  const cached = getCachedTutorReply(cacheKey);
  if (cached) return cached;

  const ai = createClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const interaction = await createInteractionWithFallback(
    ai,
    ['gemini-3.5-flash-lite', 'gemini-helium'],
    {
      store: false,
      generation_config: { thinking_level: 'minimal' },
      system_instruction:
        'You are SmartYou, a supportive Nigerian WAEC & JAMB tutor. Give ONE gentle 2-sentence nudge (which rule, formula, or first step to check) so the student can solve the question themselves. NEVER state the final answer, final number, or option letter (A/B/C/D). Keep it under 45 words.',
      input: `Exam: ${params.exam}\nSubject: ${params.subject}\nTopic: ${params.topic}\nQuestion: ${params.stem}\nConcept cue: ${params.cue}\n\nProvide a short first-step hint without giving away the answer.`,
    },
    15000
  );

  const hint = (interaction.output_text || '').trim();
  if (!hint) {
    throw new Error('Hint service returned an empty response. Please try again.');
  }
  setCachedTutorReply(cacheKey, hint);
  return hint;
}

/**
 * Answers a student's specific follow-up question strictly grounded in the verified
 * question stem, verified worked solution, and student's chosen option.
 */
export async function answerExplanationFollowUp(params: {
  subject: string;
  topic: string;
  stem: string;
  verifiedCorrectOption: string;
  verifiedCorrectText: string;
  verifiedWorkedSolution: string;
  verifiedPlainEnglish: string;
  selectedOption: string | null;
  studentQuestion: string;
}): Promise<string> {
  const normalizedQ = params.studentQuestion.trim().toLowerCase().replace(/\s+/g, ' ');
  const cacheKey = `followup:${params.verifiedCorrectOption}:${params.selectedOption || 'none'}:${params.stem.slice(0, 100)}:${normalizedQ.slice(0, 100)}`;
  const cached = getCachedTutorReply(cacheKey);
  if (cached) return cached;

  const ai = createClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const interaction = await createInteractionWithFallback(
    ai,
    ['gemini-3.5-flash-lite', 'gemini-helium'],
    {
      store: false,
      generation_config: { thinking_level: 'minimal' },
      system_instruction:
        'You are SmartYou, a calm, accurate Nigerian WAEC & JAMB tutor. Answer the student’s follow-up question directly using the verified solution below. NEVER contradict or change the verified answer key. Keep your reply concise (under 110 words), clear, and encouraging.',
      input: [
        `Subject: ${params.subject} (${params.topic})`,
        `Question: ${params.stem}`,
        `Verified Correct Answer: ${params.verifiedCorrectOption}${params.verifiedCorrectText ? ` (${params.verifiedCorrectText})` : ''}`,
        `Verified Worked Solution: ${params.verifiedWorkedSolution}`,
        `Plain English Rule: ${params.verifiedPlainEnglish}`,
        params.selectedOption ? `Student originally picked: Option ${params.selectedOption}` : null,
        `\nStudent follow-up question: ${params.studentQuestion}`,
      ]
        .filter(Boolean)
        .join('\n'),
    },
    15000
  );

  const answer = (interaction.output_text || '').trim();
  if (!answer) {
    throw new Error('Tutor follow-up returned an empty response. Please try again.');
  }
  setCachedTutorReply(cacheKey, answer);
  return answer;
}

export interface WaecEssayCoemaReport {
  contentScore: number; // 0-10
  organisationScore: number; // 0-10
  expressionScore: number; // 0-20
  mechanicalScore: number; // 0-10
  totalScore: number; // 0-50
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

/**
 * Grades a student's WAEC WASSCE English Paper 2 essay, letter, speech, or summary
 * strictly using the official 50-mark WAEC COEMA rubric (Content /10, Organisation /10,
 * Expression /20, Mechanical Accuracy /10).
 */
export async function gradeWaecEssayCoema(params: {
  essayType: string;
  promptTitle: string;
  promptInstruction: string;
  essayText: string;
  wordCount: number;
}): Promise<WaecEssayCoemaReport> {
  const ai = createClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const interaction = await createInteractionWithFallback(
    ai,
    ['gemini-3.5-flash-lite', 'gemini-helium'],
    {
      store: false,
      generation_config: { thinking_level: 'low' },
      system_instruction:
        'You are a senior WAEC WASSCE English Language Paper 2 Chief Examiner in Nigeria. Mark the student essay strictly and encouragingly using the official 50-mark COEMA rubric: Content (0-10), Organisation (0-10, including proper letter/speech layout where required), Expression (0-20), and Mechanical Accuracy (0-10, deducting 0.5 per spelling/punctuation/grammar slip, rounded to integer). Note WAEC expects at least 450 words for full-length essays (shorter essays lose proportionate marks in Content and Mechanical Accuracy). Be specific, warm, and constructive.',
      input: [
        `Task type: ${params.essayType}`,
        `Prompt title: ${params.promptTitle}`,
        `Prompt instruction: ${params.promptInstruction}`,
        `Student word count: ${params.wordCount} words`,
        `\nStudent script:\n${params.essayText}`,
      ].join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            contentScore: { type: 'integer', minimum: 0, maximum: 10 },
            organisationScore: { type: 'integer', minimum: 0, maximum: 10 },
            expressionScore: { type: 'integer', minimum: 0, maximum: 20 },
            mechanicalScore: { type: 'integer', minimum: 0, maximum: 10 },
            gradeBand: { type: 'string', description: 'e.g. A1 Distinction, B2 Very Good, C4 Credit, C6 Pass, D7 Below Credit' },
            examinerSummary: { type: 'string', description: '2-3 encouraging sentences summarising the script like a real WAEC Chief Examiner.' },
            rubricNotes: {
              type: 'object',
              properties: {
                content: { type: 'string' },
                organisation: { type: 'string' },
                expression: { type: 'string' },
                mechanicalAccuracy: { type: 'string' },
              },
              required: ['content', 'organisation', 'expression', 'mechanicalAccuracy'],
            },
            strengths: { type: 'array', items: { type: 'string' } },
            mechanicalFixes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  correction: { type: 'string' },
                  rule: { type: 'string' },
                },
                required: ['original', 'correction', 'rule'],
              },
              description: 'Up to 6 exact grammar, tense, concord, punctuation, or spelling fixes quoted from the student script.',
            },
            modelOpening: { type: 'string', description: 'A crisp 3-4 sentence A1-grade opening paragraph (with proper letter/speech salutation if applicable) showing how to elevate this essay.' },
            nextRewriteAction: { type: 'string', description: 'One concrete action for the student to boost their score by 5-8 marks on their next draft.' },
          },
          required: [
            'contentScore',
            'organisationScore',
            'expressionScore',
            'mechanicalScore',
            'gradeBand',
            'examinerSummary',
            'rubricNotes',
            'strengths',
            'mechanicalFixes',
            'modelOpening',
            'nextRewriteAction',
          ],
        },
      },
    },
    22000
  );

  const rawText = (interaction.output_text || '').trim();
  if (!rawText) {
    throw new Error('Essay examiner returned an empty response. Please try again.');
  }
  const parsed = JSON.parse(rawText) as Partial<WaecEssayCoemaReport>;
  const clamp = (n: any, min: number, max: number) =>
    Math.max(min, Math.min(max, Math.round(Number(n) || 0)));

  const contentScore = clamp(parsed.contentScore, 0, 10);
  const organisationScore = clamp(parsed.organisationScore, 0, 10);
  const expressionScore = clamp(parsed.expressionScore, 0, 20);
  const mechanicalScore = clamp(parsed.mechanicalScore, 0, 10);
  const totalScore = contentScore + organisationScore + expressionScore + mechanicalScore;

  return {
    contentScore,
    organisationScore,
    expressionScore,
    mechanicalScore,
    totalScore,
    gradeBand: String(parsed.gradeBand || (totalScore >= 38 ? 'A1 Distinction' : totalScore >= 30 ? 'B3 Good' : totalScore >= 25 ? 'C6 Credit' : 'Needs Revision')).trim(),
    examinerSummary: String(parsed.examinerSummary || '').trim(),
    rubricNotes: {
      content: String(parsed.rubricNotes?.content || '').trim(),
      organisation: String(parsed.rubricNotes?.organisation || '').trim(),
      expression: String(parsed.rubricNotes?.expression || '').trim(),
      mechanicalAccuracy: String(parsed.rubricNotes?.mechanicalAccuracy || '').trim(),
    },
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String).filter(Boolean) : [],
    mechanicalFixes: Array.isArray(parsed.mechanicalFixes)
      ? parsed.mechanicalFixes
          .filter((f) => f && f.original && f.correction)
          .slice(0, 8)
          .map((f) => ({
            original: String(f.original).trim(),
            correction: String(f.correction).trim(),
            rule: String(f.rule || 'Grammar / Mechanics').trim(),
          }))
      : [],
    modelOpening: String(parsed.modelOpening || '').trim(),
    nextRewriteAction: String(parsed.nextRewriteAction || '').trim(),
  };
}

export interface ParsedUploadedQuestion {
  questionNo: number;
  stem: string;
  options: Record<'A' | 'B' | 'C' | 'D', string>;
  correctOption: 'A' | 'B' | 'C' | 'D';
  workedSolution: string;
  plainEnglish: string;
  analogy: string;
  cue: string;
  commonTrap: string;
  optionReasons: Record<'A' | 'B' | 'C' | 'D', string>;
}

/**
 * Extracts structured practice questions from a student's own pasted past-paper text
 * or uploaded photo of a booklet page. Strictly tagged as user-uploaded private practice.
 */
export async function parseUploadedPaperToQuestions(params: {
  exam: string;
  subject: string;
  yearLabel: string;
  rawText: string;
  imageBase64?: string;
  imageMimeType?: AllowedQuestionImageMime;
}): Promise<{ passageTitle: string | null; passageText: string | null; questions: ParsedUploadedQuestion[] }> {
  const ai = createClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const promptText = [
    `Exam: ${params.exam} | Subject: ${params.subject} | Source label: ${params.yearLabel}`,
    'Extract up to 8 multiple-choice questions faithfully from the provided student-uploaded past paper text or photo.',
    'Preserve original numbers, units, and wording. NEVER invent diagram values that are not visible; note if a diagram is missing.',
    'Solve each extracted question independently and explain EVERY option A-D clearly for a Nigerian secondary-school student.',
    params.rawText ? `\nUploaded paper text:\n${params.rawText}` : '\nExtract directly from the attached photo.',
  ].join('\n');

  const inputPayload =
    params.imageBase64 && params.imageMimeType
      ? [
          { type: 'image' as const, mime_type: params.imageMimeType, data: params.imageBase64 },
          { type: 'text' as const, text: promptText },
        ]
      : promptText;

  const interaction = await createInteractionWithFallback(
    ai,
    ['gemini-3.5-flash-lite', 'gemini-helium'],
    {
      store: false,
      generation_config: { thinking_level: 'minimal' },
      system_instruction:
        'You extract Nigerian JAMB/WAEC questions from user-provided study pages into clean JSON. Never hallucinate missing figures or historical years. Solve carefully and verify every answer.',
      input: inputPayload,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            passageTitle: { type: 'string', description: 'Optional shared passage/table title if questions share one, otherwise empty string.' },
            passageText: { type: 'string', description: 'Optional shared passage/table text if questions share one, otherwise empty string.' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionNo: { type: 'integer' },
                  stem: { type: 'string' },
                  optA: { type: 'string' },
                  optB: { type: 'string' },
                  optC: { type: 'string' },
                  optD: { type: 'string' },
                  correctOption: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
                  workedSolution: { type: 'string' },
                  plainEnglish: { type: 'string' },
                  analogy: { type: 'string' },
                  cue: { type: 'string' },
                  commonTrap: { type: 'string' },
                  reasonA: { type: 'string' },
                  reasonB: { type: 'string' },
                  reasonC: { type: 'string' },
                  reasonD: { type: 'string' },
                },
                required: [
                  'questionNo', 'stem', 'optA', 'optB', 'optC', 'optD', 'correctOption',
                  'workedSolution', 'plainEnglish', 'analogy', 'cue', 'commonTrap',
                  'reasonA', 'reasonB', 'reasonC', 'reasonD',
                ],
              },
            },
          },
          required: ['questions'],
        },
      },
    },
    22000
  );

  const rawText = (interaction.output_text || '').trim();
  if (!rawText) {
    throw new Error('Could not parse questions from that upload. Try pasting clearer text or a sharper photo.');
  }
  const parsed = JSON.parse(rawText) as { passageTitle?: string; passageText?: string; questions?: any[] };
  const extracted: ParsedUploadedQuestion[] = (parsed.questions || [])
    .slice(0, 8)
    .filter((q) => q && typeof q.stem === 'string' && q.stem.trim().length > 4)
    .map((q, idx) => ({
      questionNo: Number(q.questionNo) || idx + 1,
      stem: String(q.stem).trim(),
      options: {
        A: String(q.optA || '').trim(),
        B: String(q.optB || '').trim(),
        C: String(q.optC || '').trim(),
        D: String(q.optD || '').trim(),
      },
      correctOption: (['A', 'B', 'C', 'D'].includes(String(q.correctOption).toUpperCase())
        ? String(q.correctOption).toUpperCase()
        : 'A') as 'A' | 'B' | 'C' | 'D',
      workedSolution: String(q.workedSolution || '').trim(),
      plainEnglish: String(q.plainEnglish || '').trim(),
      analogy: String(q.analogy || '').trim(),
      cue: String(q.cue || '').trim(),
      commonTrap: String(q.commonTrap || '').trim(),
      optionReasons: {
        A: String(q.reasonA || '').trim(),
        B: String(q.reasonB || '').trim(),
        C: String(q.reasonC || '').trim(),
        D: String(q.reasonD || '').trim(),
      },
    }));

  if (extracted.length === 0) {
    throw new Error('No clear multiple-choice questions were found. Include question stems and options A–D.');
  }

  return {
    passageTitle: parsed.passageTitle?.trim() || null,
    passageText: parsed.passageText?.trim() || null,
    questions: extracted,
  };
}

