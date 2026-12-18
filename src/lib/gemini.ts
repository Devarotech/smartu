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

export interface GuidedQuestionSolution {
  directAnswer: string;
  workedSteps: string[];
  plainEnglish: string;
  examCue: string;
  nigerianAnalogy: string;
  commonTrap: string;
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

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    store: false,
    generation_config: { thinking_level: 'low' },
    system_instruction:
      'You are SmartYou, a calm, accurate Nigerian WAEC & JAMB tutor. NEVER change the verified answer key or invent new numerical values. Keep your response under 110 words and plain, readable prose.',
    input: `Question: ${params.stem}\nVerified Correct Answer: ${params.verifiedCorrectOption}\nVerified Worked Solution: ${params.verifiedWorkedSolution}\n\nTask: ${stylePrompt[params.style]}`,
  });

  return (interaction.output_text || '').trim();
}

export type AllowedQuestionImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

/**
 * Guided 5-part study walkthrough for a student's own pasted or photographed homework/exam question.
 * Strictly separated from SmartYou's human-verified exam question bank.
 */
export async function solveStudentQuestion(params: {
  subject: string;
  exam: string;
  questionText: string;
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
      ? 'The student uploaded a photo of a homework or past-paper question. Carefully read every number, diagram, equation, and option in the image before solving.'
      : null,
    params.questionText
      ? `Student question / note:\n${params.questionText}`
      : 'Student question: Read and solve the question shown in the attached photo.',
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

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    store: false,
    generation_config: { thinking_level: 'low' },
    system_instruction:
      'You are SmartYou, an expert Nigerian WAEC WASSCE and JAMB UTME tutor. Solve the student’s question clearly, double-check all arithmetic and units, and respond strictly in the requested JSON structure. Use clear Nigerian secondary-school English.',
    input: inputPayload,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          directAnswer: {
            type: 'string',
            description: 'Concise final answer with exact units or chosen option.',
          },
          workedSteps: {
            type: 'array',
            items: { type: 'string' },
            description: '3 to 5 clear numbered step-by-step working lines.',
          },
          plainEnglish: {
            type: 'string',
            description: '1 to 2 sentences explaining why the rule works in plain everyday English.',
          },
          examCue: {
            type: 'string',
            description: 'Short WAEC/JAMB exam-hall cue to recognise this question pattern fast.',
          },
          nigerianAnalogy: {
            type: 'string',
            description: 'A grounded, accurate everyday Nigerian analogy that reinforces the concept.',
          },
          commonTrap: {
            type: 'string',
            description: 'The #1 mistake Nigerian students make on this question and how to avoid it.',
          },
        },
        required: [
          'directAnswer',
          'workedSteps',
          'plainEnglish',
          'examCue',
          'nigerianAnalogy',
          'commonTrap',
        ],
      },
    },
  });

  const rawText = (interaction.output_text || '').trim();
  if (!rawText) {
    throw new Error('Guided solver returned an empty response. Please try again.');
  }

  const parsed = JSON.parse(rawText) as Partial<GuidedQuestionSolution>;
  return {
    directAnswer: String(parsed.directAnswer || '').trim(),
    workedSteps: Array.isArray(parsed.workedSteps)
      ? parsed.workedSteps.map((s) => String(s).trim()).filter(Boolean)
      : [],
    plainEnglish: String(parsed.plainEnglish || '').trim(),
    examCue: String(parsed.examCue || '').trim(),
    nigerianAnalogy: String(parsed.nigerianAnalogy || '').trim(),
    commonTrap: String(parsed.commonTrap || '').trim(),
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
  const ai = createClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    store: false,
    generation_config: { thinking_level: 'low' },
    system_instruction:
      'You are SmartYou, a supportive Nigerian WAEC & JAMB tutor. Give ONE gentle 2-sentence nudge (which rule, formula, or first step to check) so the student can solve the question themselves. NEVER state the final answer, final number, or option letter (A/B/C/D). Keep it under 45 words.',
    input: `Exam: ${params.exam}\nSubject: ${params.subject}\nTopic: ${params.topic}\nQuestion: ${params.stem}\nConcept cue: ${params.cue}\n\nProvide a short first-step hint without giving away the answer.`,
  });

  const hint = (interaction.output_text || '').trim();
  if (!hint) {
    throw new Error('Hint service returned an empty response. Please try again.');
  }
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
  const ai = createClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    store: false,
    generation_config: { thinking_level: 'low' },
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
  });

  const answer = (interaction.output_text || '').trim();
  if (!answer) {
    throw new Error('Tutor follow-up returned an empty response. Please try again.');
  }
  return answer;
}

