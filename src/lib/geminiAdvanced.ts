import zlib from 'node:zlib';
import { GoogleGenAI } from '@google/genai';

function getApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return apiKey;
}

/**
 * Shared standard client (`@google/genai >= 3.x`) with required AI Studio telemetry header.
 */
function createStandardClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Dedicated Decisions API client: `gemini-decision-2` requires `apiVersion: "v1beta"`
 * on `@google/genai >= 3.2.0` (3.x defaults to `v1`, where POST /v1/decisions returns 404).
 */
function createDecisionsClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ==================== 1. DECISIONS API (gemini-decision-2) ====================

export type SmartDecisionMode = 'rubric_score' | 'subject_route' | 'readiness_gate';

export interface SmartDecisionResponse {
  mode: SmartDecisionMode;
  model: 'gemini-decision-2';
  totalOutputTokens: number;
  summaryVerdict: string;
  primaryConfidence: number;
  primaryScore: number;
  noulChecks: Array<{
    key: string;
    label: string;
    probabilityYes: number;
    confidence: number;
    verdict: 'Yes' | 'No';
  }>;
  choiceResults: Array<{
    key: string;
    label: string;
    choice: string;
    confidence: number;
    probabilities: Array<{ option: string; probability: number }>;
  }>;
  scoreResult?: {
    label: string;
    score: number;
    maxIndex: number;
    normalized: number;
    confidence: number;
    topLevelIndex: string;
    topLevelLabel: string;
    levels: Array<{ index: string; label: string; probability: number }>;
  };
}

const RUBRIC_LEVELS = [
  'Level 0 — Off-topic, blank, or fundamentally incorrect concept with no valid method.',
  'Level 1 — Weak attempt: identifies the topic loosely but uses the wrong formula or contradicts key facts.',
  'Level 2 — Partial understanding: right general idea, but missing critical steps, units, or key syllabus terms.',
  'Level 3 — Credit standard: sound method and accurate core reasoning with only minor omissions or polish needed.',
  'Level 4 — A1 Distinction: complete, well-structured, accurate WAEC/JAMB answer with exact terminology and units.',
];

const SUBJECT_CRITERIA: Record<string, string> = {
  mathematics: 'Algebra, logarithms, calculus, geometry, trigonometry, probability, or statistics.',
  physics: 'Mechanics, waves, optics, electricity, magnetism, heat, or nuclear physics.',
  chemistry: 'Stoichiometry, electrolysis, organic chemistry, acids/bases, bonding, or gas laws.',
  biology: 'Cells, genetics, ecology, human anatomy, plant physiology, or evolution.',
  use_of_english: 'Grammar, concord, comprehension, lexis, idioms, essay writing, or oral English stress.',
  economics: 'Demand/supply, elasticity, national income, inflation, money, trade, or market structures.',
  government: 'Constitutions, federalism, Nigerian political history, organs of government, or democracy.',
  literature: 'Prose, poetry, drama, literary devices, set books, or character analysis.',
  other: 'Agriculture, Accounting, Commerce, Civic Education, Geography, Computer Studies, or CRS/IRS.',
};

const COGNITIVE_CRITERIA: Record<string, string> = {
  recall: 'Direct factual definition, formula statement, or basic memory recognition.',
  application: 'Applying a formula, grammar rule, or standard procedure to solve a concrete problem.',
  analysis: 'Multi-step reasoning, comparing concepts, diagnosing traps, or interpreting data/diagrams.',
  other: 'Administrative, conversational, or non-academic prompt.',
};

function formatSubjectLabel(key: string): string {
  const map: Record<string, string> = {
    mathematics: 'Mathematics',
    physics: 'Physics',
    chemistry: 'Chemistry',
    biology: 'Biology',
    use_of_english: 'Use of English',
    economics: 'Economics',
    government: 'Government',
    literature: 'Literature-in-English',
    other: 'Other WAEC/JAMB Subject',
  };
  return map[key] || key.replace(/_/g, ' ');
}

/**
 * Runs calibrated zero-output-token evaluations via `ai.decisions.create` using `gemini-decision-2`.
 * Never fabricates heuristic or simulated fallbacks on missing keys or upstream API errors.
 */
export async function runSmartDecision(params: {
  mode: SmartDecisionMode;
  text: string;
  contextPrompt?: string;
  subjectHint?: string;
}): Promise<SmartDecisionResponse> {
  const decisionsAi = createDecisionsClient();
  if (!decisionsAi) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as any).status = 503;
    throw err;
  }

  const inputPayload = params.contextPrompt?.trim()
    ? `Reference question / syllabus prompt:\n${params.contextPrompt.trim()}\n\nStudent text / submission:\n${params.text.trim()}`
    : params.text.trim();

  let questions: Record<string, any>;
  if (params.mode === 'rubric_score') {
    questions = {
      rubric_band: {
        type: 'score',
        instructions: `Rate the academic quality of this ${params.subjectHint || 'WAEC/JAMB'} student answer on the ordered 5-level examination marking rubric.`,
        criteria: RUBRIC_LEVELS,
      },
      accurate_core_rule: {
        type: 'noul',
        instructions: 'Does the submission apply the correct core academic principle, rule, or formula without major conceptual errors?',
        criteria: {
          true_description: 'The main concept, rule, or formula is fundamentally correct.',
          false_description: 'Contains a major conceptual error, wrong formula, or off-topic claim.',
        },
      },
      exam_ready_clarity: {
        type: 'noul',
        instructions: 'Is the answer structured clearly enough with proper units or evidence to earn full method credit in WAEC/JAMB?',
        criteria: {
          true_description: 'Clear reasoning steps, appropriate units/terms, and coherent structure.',
          false_description: 'Vague, incomplete, missing units/steps, or unclear explanation.',
        },
      },
      subject_match: {
        type: 'choice',
        instructions: 'Which Nigerian WAEC/JAMB subject does this submission belong to?',
        criteria: SUBJECT_CRITERIA,
      },
    };
  } else if (params.mode === 'subject_route') {
    questions = {
      subject_route: {
        type: 'choice',
        instructions: 'Which Nigerian WAEC/JAMB examination subject best matches this question or study excerpt?',
        criteria: SUBJECT_CRITERIA,
      },
      cognitive_level: {
        type: 'choice',
        instructions: 'What cognitive level does this question or excerpt primarily test?',
        criteria: COGNITIVE_CRITERIA,
      },
      is_syllabus_relevant: {
        type: 'noul',
        instructions: 'Is this text directly relevant to Nigerian senior secondary school (WAEC WASSCE / JAMB UTME) study?',
        criteria: {
          true_description: 'Academic question, concept, formula, or exam preparation material.',
          false_description: 'Casual chat, spam, or unrelated non-academic content.',
        },
      },
    };
  } else {
    questions = {
      concept_correct: {
        type: 'noul',
        instructions: 'Is the underlying scientific, mathematical, or grammatical concept in this text accurate?',
        criteria: {
          true_description: 'Factually and conceptually accurate.',
          false_description: 'Contains factual, formula, or rule inaccuracies.',
        },
      },
      units_and_precision: {
        type: 'noul',
        instructions: 'Are numbers, units, signs, or key terminology stated accurately without careless slips?',
        criteria: {
          true_description: 'Consistent units, signs, spelling, and precise terminology.',
          false_description: 'Sign errors, missing units, arithmetic slips, or imprecise terms.',
        },
      },
      complete_explanation: {
        type: 'noul',
        instructions: 'Does the explanation cover the essential reasoning steps needed for a complete exam answer?',
        criteria: {
          true_description: 'Complete reasoning chain from premise to conclusion.',
          false_description: 'Skips critical intermediate steps or stops prematurely.',
        },
      },
      free_of_exam_trap: {
        type: 'noul',
        instructions: 'Does the answer avoid common multiple-choice or theory traps (such as misreading condition words or partial answers)?',
        criteria: {
          true_description: 'Directly addresses the condition words and avoids distractor traps.',
          false_description: 'Falls for a common distractor trap or misses a key condition.',
        },
      },
    };
  }

  const result = await decisionsAi.decisions.create({
    model: 'gemini-decision-2',
    input: inputPayload,
    questions,
  });

  if (!result.answers) {
    const reason = (result as any)?.prompt_feedback?.block_reason || 'No calibrated decision answers returned.';
    const err = new Error(`Decisions API blocked or returned no answers: ${reason}`);
    (err as any).status = 400;
    throw err;
  }

  const noulLabels: Record<string, string> = {
    accurate_core_rule: 'Accurate core principle / formula',
    exam_ready_clarity: 'Exam-ready structure & units',
    is_syllabus_relevant: 'Aligned to WAEC/JAMB syllabus',
    concept_correct: 'Core concept accuracy',
    units_and_precision: 'Units, signs & precision',
    complete_explanation: 'Complete reasoning chain',
    free_of_exam_trap: 'Avoids common exam traps',
  };

  const choiceLabels: Record<string, string> = {
    subject_match: 'Detected Subject',
    subject_route: 'Primary Subject Routing',
    cognitive_level: 'Cognitive Demand Level',
  };

  const noulChecks: SmartDecisionResponse['noulChecks'] = [];
  const choiceResults: SmartDecisionResponse['choiceResults'] = [];
  let scoreResult: SmartDecisionResponse['scoreResult'] | undefined;

  for (const [key, ans] of Object.entries(result.answers)) {
    if (!ans) continue;
    if (ans.type === 'noul') {
      noulChecks.push({
        key,
        label: noulLabels[key] || key,
        probabilityYes: Number(ans.noul ?? 0),
        confidence: Number(ans.confidence ?? 0.5),
        verdict: Number(ans.noul ?? 0) >= 0.5 ? 'Yes' : 'No',
      });
    } else if (ans.type === 'choice') {
      const probs = Object.entries(ans.probabilities || {})
        .map(([option, probability]) => ({
          option: key.includes('subject') ? formatSubjectLabel(option) : option,
          probability: Number(probability) || 0,
        }))
        .sort((a, b) => b.probability - a.probability);
      choiceResults.push({
        key,
        label: choiceLabels[key] || key,
        choice: key.includes('subject') ? formatSubjectLabel(ans.choice) : ans.choice,
        confidence: Number(ans.confidence ?? 0),
        probabilities: probs,
      });
    } else if (ans.type === 'score') {
      const probsEntries = Object.entries(ans.probabilities || {});
      const topEntry = [...probsEntries].sort(([, a], [, b]) => Number(b) - Number(a))[0];
      const topIdx = topEntry ? topEntry[0] : '0';
      const maxIndex = Math.max(1, RUBRIC_LEVELS.length - 1);
      scoreResult = {
        label: 'WAEC/JAMB Marking Rubric (0–4)',
        score: Number(ans.score ?? 0),
        maxIndex,
        normalized: Math.max(0, Math.min(1, Number(ans.score ?? 0) / maxIndex)),
        confidence: Number(ans.confidence ?? 0),
        topLevelIndex: topIdx,
        topLevelLabel: ans.legend?.[topIdx] || RUBRIC_LEVELS[Number(topIdx)] || 'Evaluated',
        levels: RUBRIC_LEVELS.map((desc, i) => ({
          index: String(i),
          label: ans.legend?.[String(i)] || desc,
          probability: Number(ans.probabilities?.[String(i)] ?? 0),
        })),
      };
    }
  }

  let summaryVerdict = 'Evaluated';
  let primaryConfidence = 0.5;
  let primaryScore = 0.5;

  if (params.mode === 'rubric_score' && scoreResult) {
    summaryVerdict = `${scoreResult.score.toFixed(2)} / ${scoreResult.maxIndex} — ${scoreResult.topLevelLabel.split(':')[0].split('—')[0].trim()}`;
    primaryConfidence = scoreResult.confidence;
    primaryScore = scoreResult.normalized;
  } else if (params.mode === 'subject_route' && choiceResults[0]) {
    const topSubj = choiceResults[0];
    const topCog = choiceResults[1];
    summaryVerdict = topCog
      ? `${topSubj.choice} · ${topCog.choice} (${Math.round(topSubj.confidence * 100)}%)`
      : `${topSubj.choice} (${Math.round(topSubj.confidence * 100)}%)`;
    primaryConfidence = topSubj.confidence;
    primaryScore = topSubj.confidence;
  } else if (noulChecks.length > 0) {
    const passed = noulChecks.filter((c) => c.verdict === 'Yes').length;
    summaryVerdict = `${passed}/${noulChecks.length} mastery gates passed`;
    primaryConfidence =
      noulChecks.reduce((acc, c) => acc + c.confidence, 0) / noulChecks.length;
    primaryScore =
      noulChecks.reduce((acc, c) => acc + c.probabilityYes, 0) / noulChecks.length;
  }

  return {
    mode: params.mode,
    model: 'gemini-decision-2',
    totalOutputTokens: 0,
    summaryVerdict,
    primaryConfidence,
    primaryScore,
    noulChecks,
    choiceResults,
    scoreResult,
  };
}

// ==================== 2. MULTIMODAL EMBEDDINGS SEARCH (gemini-embedding-2) ====================

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom > 0 ? dot / denom : 0;
}

export interface SemanticCorpusItem {
  id: string;
  kind: 'skill' | 'note' | 'question';
  skillId: string;
  subject: string;
  title: string;
  snippet: string;
  embedText: string;
}

export interface SemanticMatchResult {
  id: string;
  kind: 'skill' | 'note' | 'question';
  skillId: string;
  subject: string;
  title: string;
  snippet: string;
  similarity: number;
  matchPercent: number;
}

const CORPUS_EMBEDDING_CACHE = new Map<string, number[]>();

export type AllowedEmbedMediaMime =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'audio/mpeg'
  | 'audio/wav'
  | 'audio/webm'
  | 'audio/ogg'
  | 'audio/mp4';

/**
 * Embeds a text, image, or audio study query using `gemini-embedding-2` and ranks
 * SmartYou's syllabus skills and notes by cosine similarity.
 */
export async function semanticSearchCorpus(params: {
  queryText?: string;
  mediaBase64?: string;
  mediaMimeType?: AllowedEmbedMediaMime;
  corpus: SemanticCorpusItem[];
  topK?: number;
}): Promise<{ model: 'gemini-embedding-2'; matches: SemanticMatchResult[]; corpusSize: number }> {
  const ai = createStandardClient();
  if (!ai) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as any).status = 503;
    throw err;
  }

  // 1. Embed any uncached corpus items as distinct Content objects so every item gets its own vector
  const missing = params.corpus.filter((item) => !CORPUS_EMBEDDING_CACHE.has(item.id));
  const BATCH_SIZE = 20;
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const batch = missing.slice(i, i + BATCH_SIZE);
    const res = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: batch.map((b) => ({ parts: [{ text: b.embedText }] })),
    });
    const embeddings = res.embeddings || [];
    for (let j = 0; j < batch.length; j++) {
      const vec = embeddings[j]?.values;
      if (Array.isArray(vec) && vec.length > 0) {
        CORPUS_EMBEDDING_CACHE.set(batch[j].id, vec);
      }
    }
  }

  // 2. Embed the user's multimodal query (text, image, and/or audio)
  const queryParts: any[] = [];
  if (params.queryText?.trim()) {
    queryParts.push(params.queryText.trim());
  }
  if (params.mediaBase64 && params.mediaMimeType) {
    queryParts.push({
      inlineData: {
        data: params.mediaBase64,
        mimeType: params.mediaMimeType,
      },
    });
  }
  if (queryParts.length === 0) {
    const err = new Error('Provide a search query, image, or audio clip to match.');
    (err as any).status = 400;
    throw err;
  }

  const queryRes = await ai.models.embedContent({
    model: 'gemini-embedding-2',
    contents: queryParts.length === 1 ? queryParts : [{ role: 'user', parts: queryParts.map((p) => (typeof p === 'string' ? { text: p } : p)) }],
  });

  const queryVec = queryRes.embeddings?.[0]?.values;
  if (!Array.isArray(queryVec) || queryVec.length === 0) {
    const err = new Error('Embedding model returned an empty vector for this query.');
    (err as any).status = 502;
    throw err;
  }

  // 3. Score every cached corpus item by cosine similarity
  const scored: SemanticMatchResult[] = [];
  for (const item of params.corpus) {
    const vec = CORPUS_EMBEDDING_CACHE.get(item.id);
    if (!vec) continue;
    const sim = cosineSimilarity(queryVec, vec);
    scored.push({
      id: item.id,
      kind: item.kind,
      skillId: item.skillId,
      subject: item.subject,
      title: item.title,
      snippet: item.snippet,
      similarity: sim,
      matchPercent: Math.max(0, Math.min(100, Math.round(((sim + 1) / 2) * 100))),
    });
  }

  scored.sort((a, b) => b.similarity - a.similarity);
  return {
    model: 'gemini-embedding-2',
    matches: scored.slice(0, params.topK || 10),
    corpusSize: scored.length,
  };
}

// ==================== 3. ANALYZE DOCS & FILES (gemini-helium) ====================

export type AllowedDocumentMime =
  | 'application/pdf'
  | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  | 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

export interface AnalyzedDocumentResult {
  model: 'gemini-helium';
  documentTitle: string;
  fileTypeLabel: string;
  summary: string;
  keyPoints: string[];
  extractedData: Array<{ field: string; value: string }>;
  directAnswer: string;
  examConnections: string[];
  practiceChecks: Array<{ question: string; answer: string }>;
}

const MIME_LABELS: Record<AllowedDocumentMime, string> = {
  'application/pdf': 'PDF Document',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word Document (.docx)',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel Spreadsheet (.xlsx)',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint Slides (.pptx)',
};

/**
 * Minimal pure-Node ZIP reader for Office OpenXML (.docx, .xlsx, .pptx) fallback extraction
 * when upstream document block rejects non-PDF Office MIME types.
 */
function extractZipXmlEntries(zipBuf: Buffer): Array<{ name: string; content: string }> {
  const entries: Array<{ name: string; content: string }> = [];
  // Find End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = zipBuf.length - 22; i >= Math.max(0, zipBuf.length - 65558); i--) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return entries;

  const centralDirOffset = zipBuf.readUInt32LE(eocdOffset + 16);
  const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
  let ptr = centralDirOffset;

  for (let i = 0; i < totalEntries && ptr + 46 <= zipBuf.length; i++) {
    if (zipBuf.readUInt32LE(ptr) !== 0x02014b50) break;
    const compressionMethod = zipBuf.readUInt16LE(ptr + 10);
    const compressedSize = zipBuf.readUInt32LE(ptr + 20);
    const nameLen = zipBuf.readUInt16LE(ptr + 28);
    const extraLen = zipBuf.readUInt16LE(ptr + 30);
    const commentLen = zipBuf.readUInt16LE(ptr + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(ptr + 42);
    const name = zipBuf.toString('utf8', ptr + 46, ptr + 46 + nameLen);
    ptr += 46 + nameLen + extraLen + commentLen;

    if (!name.endsWith('.xml')) continue;
    if (
      !name.startsWith('word/document') &&
      !name.startsWith('ppt/slides/slide') &&
      !name.startsWith('xl/sharedStrings') &&
      !name.startsWith('xl/worksheets/sheet')
    ) {
      continue;
    }
    if (localHeaderOffset + 30 > zipBuf.length) continue;
    const localNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const slice = zipBuf.subarray(dataStart, dataStart + compressedSize);
    try {
      const raw =
        compressionMethod === 0
          ? slice
          : compressionMethod === 8
            ? zlib.inflateRawSync(slice)
            : null;
      if (raw) {
        entries.push({ name, content: raw.toString('utf8') });
      }
    } catch {
      // skip malformed entry
    }
  }
  return entries;
}

function decodeXmlText(xml: string): string {
  return xml
    .replace(/<\/(w:p|a:p|row|si)>/g, '\n')
    .replace(/<\/(w:tc|c)>/g, ' | ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export function extractOfficeTextFallback(base64Data: string, mimeType: AllowedDocumentMime): string {
  const buf = Buffer.from(base64Data, 'base64');
  const xmlEntries = extractZipXmlEntries(buf);
  if (xmlEntries.length === 0) return '';

  if (mimeType.includes('spreadsheetml')) {
    const sharedEntry = xmlEntries.find((e) => e.name === 'xl/sharedStrings.xml');
    const sharedStrings: string[] = [];
    if (sharedEntry) {
      const matches = sharedEntry.content.matchAll(/<si[\s\S]*?<\/si>/g);
      for (const m of matches) {
        sharedStrings.push(decodeXmlText(m[0]).replace(/\n/g, ' ').trim());
      }
    }
    const sheets = xmlEntries
      .filter((e) => e.name.startsWith('xl/worksheets/sheet'))
      .sort((a, b) => a.name.localeCompare(b.name));
    const lines: string[] = [];
    for (const sheet of sheets.slice(0, 5)) {
      lines.push(`--- ${sheet.name} ---`);
      const rows = sheet.content.matchAll(/<row[\s\S]*?<\/row>/g);
      let rowCount = 0;
      for (const r of rows) {
        if (rowCount++ >= 120) break;
        const cells = Array.from(r[0].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)).map((c) => {
          const attrs = c[1] || '';
          const body = c[2] || '';
          const vMatch = body.match(/<v>([\s\S]*?)<\/v>/);
          const tMatch = body.match(/<t[^>]*>([\s\S]*?)<\/t>/);
          if (attrs.includes('t="s"') && vMatch) {
            const idx = Number(vMatch[1]);
            return sharedStrings[idx] ?? vMatch[1];
          }
          if (tMatch) return decodeXmlText(tMatch[1]);
          if (vMatch) return vMatch[1];
          return '';
        });
        const rowLine = cells.filter(Boolean).join(' | ');
        if (rowLine) lines.push(rowLine);
      }
    }
    return lines.join('\n').slice(0, 32000);
  }

  const ordered = [...xmlEntries].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  );
  return ordered
    .map((e) => `--- ${e.name} ---\n${decodeXmlText(e.content)}`)
    .join('\n\n')
    .slice(0, 32000);
}

const DOC_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    documentTitle: { type: 'string' },
    summary: { type: 'string' },
    keyPoints: { type: 'array', items: { type: 'string' } },
    extractedData: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          field: { type: 'string' },
          value: { type: 'string' },
        },
        required: ['field', 'value'],
      },
    },
    directAnswer: { type: 'string' },
    examConnections: { type: 'array', items: { type: 'string' } },
    practiceChecks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          answer: { type: 'string' },
        },
        required: ['question', 'answer'],
      },
    },
  },
  required: [
    'documentTitle',
    'summary',
    'keyPoints',
    'extractedData',
    'directAnswer',
    'examConnections',
    'practiceChecks',
  ],
};

/**
 * Analyzes uploaded PDF, Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) files
 * server-side using `gemini-helium`.
 */
export async function analyzeStudyDocument(params: {
  fileName: string;
  mimeType: AllowedDocumentMime;
  fileBase64: string;
  question: string;
  subjectHint?: string;
}): Promise<AnalyzedDocumentResult> {
  const ai = createStandardClient();
  if (!ai) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as any).status = 503;
    throw err;
  }

  const fileTypeLabel = MIME_LABELS[params.mimeType] || 'Study Document';
  const taskPrompt = [
    `Uploaded file: ${params.fileName} (${fileTypeLabel})`,
    params.subjectHint ? `Student subject focus: ${params.subjectHint}` : null,
    `Student question / goal: ${params.question.trim() || 'Summarize the key concepts, extract structured data/formulas, and connect them to WAEC/JAMB exam topics.'}`,
    'Ground EVERY fact, figure, table row, and answer strictly in the uploaded file. If a detail is not present in the document, state that clearly.',
  ]
    .filter(Boolean)
    .join('\n');

  const systemInstruction =
    'You are SmartYou Document Analyst for Nigerian WAEC WASSCE and JAMB UTME students. Summarize uploaded study documents, extract structured data (tables, formulas, dates, definitions, metrics), answer the student’s specific question grounded strictly in the file, list relevant WAEC/JAMB syllabus connections, and write 2 short self-check practice questions with worked answers.';

  let interaction: { output_text?: string };
  try {
    interaction = (await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      generation_config: { thinking_level: 'low' },
      system_instruction: systemInstruction,
      input: [
        {
          type: 'document',
          mime_type: params.mimeType,
          data: params.fileBase64,
        },
        {
          type: 'text',
          text: taskPrompt,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: DOC_ANALYSIS_SCHEMA,
      },
    } as any)) as { output_text?: string };
  } catch (err: any) {
    // If upstream rejects non-PDF Office OpenXML MIME types with 400, parse XML text server-side and send to gemini-helium
    const isOffice = params.mimeType !== 'application/pdf';
    const msg = String(err?.message || '').toLowerCase();
    const status = Number(err?.status || err?.code || 0);
    if (isOffice && (status === 400 || msg.includes('mime') || msg.includes('unsupported') || msg.includes('invalid'))) {
      const extractedText = extractOfficeTextFallback(params.fileBase64, params.mimeType);
      if (!extractedText || extractedText.length < 10) {
        throw new Error('Could not read text from this Office file. Please make sure it is a valid .docx, .xlsx, or .pptx file.');
      }
      interaction = (await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction: systemInstruction,
        input: `${taskPrompt}\n\nExtracted document contents:\n${extractedText}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DOC_ANALYSIS_SCHEMA,
        },
      } as any)) as { output_text?: string };
    } else {
      throw err;
    }
  }

  const raw = (interaction.output_text || '').trim();
  if (!raw) {
    throw new Error('Document analyzer returned an empty response. Please try again.');
  }

  const parsed = JSON.parse(raw) as Partial<AnalyzedDocumentResult>;
  return {
    model: 'gemini-helium',
    documentTitle: String(parsed.documentTitle || params.fileName).trim(),
    fileTypeLabel,
    summary: String(parsed.summary || '').trim(),
    keyPoints: Array.isArray(parsed.keyPoints)
      ? parsed.keyPoints.map((p) => String(p).trim()).filter(Boolean).slice(0, 12)
      : [],
    extractedData: Array.isArray(parsed.extractedData)
      ? parsed.extractedData
          .filter((row) => row && row.field)
          .slice(0, 16)
          .map((row) => ({
            field: String(row.field).trim(),
            value: String(row.value ?? '').trim(),
          }))
      : [],
    directAnswer: String(parsed.directAnswer || '').trim(),
    examConnections: Array.isArray(parsed.examConnections)
      ? parsed.examConnections.map((c) => String(c).trim()).filter(Boolean).slice(0, 8)
      : [],
    practiceChecks: Array.isArray(parsed.practiceChecks)
      ? parsed.practiceChecks
          .filter((p) => p && p.question)
          .slice(0, 4)
          .map((p) => ({
            question: String(p.question).trim(),
            answer: String(p.answer || '').trim(),
          }))
      : [],
  };
}

// ==================== 4. GROUNDED SYLLABUS RESEARCH (gemini-helium + google_search) ====================

export interface GroundedResearchResult {
  model: 'gemini-helium';
  reportMarkdown: string;
  sources: Array<{ title: string; url: string }>;
}

/**
 * Runs web-grounded research using `gemini-helium` + Google Search grounding (`url_citation` extraction).
 * Free-tier eligible (used cleanly without requiring paid Deep Research agent keys).
 */
export async function runGroundedSyllabusResearch(params: {
  topic: string;
  examFocus?: string;
}): Promise<GroundedResearchResult> {
  const ai = createStandardClient();
  if (!ai) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as any).status = 503;
    throw err;
  }

  const modelsToTry = ['gemini-helium', 'gemini-3.5-flash-lite'] as const;
  let interaction: any = null;
  let lastErr: any = null;
  for (const modelName of modelsToTry) {
    try {
      interaction = (await ai.interactions.create({
        model: modelName,
        store: false,
        tools: [{ type: 'google_search' }],
        generation_config: { thinking_level: modelName === 'gemini-helium' ? 'low' : 'minimal' },
        system_instruction:
          'You are SmartYou Research Assistant for Nigerian WAEC WASSCE and JAMB UTME students. Conduct accurate, grounded web research and structure the report cleanly into: (1) Executive Summary, (2) Verified Key Findings & Syllabus/Admission Facts, (3) Common Pitfalls or Misconceptions, and (4) Recommended Next Revision Steps. Cite verified facts accurately and avoid inventing unverified dates or cutoffs.',
        input: `Exam focus: ${params.examFocus || 'WAEC WASSCE & JAMB UTME'}\nResearch topic: ${params.topic.trim()}`,
      } as any)) as any;
      if (interaction) break;
    } catch (err: any) {
      lastErr = err;
      const status = Number(err?.status || err?.code || 0);
      const msg = String(err?.message || '').toLowerCase();
      if (!(status === 429 || status === 503 || msg.includes('429') || msg.includes('503') || msg.includes('quota'))) {
        throw err;
      }
    }
  }
  if (!interaction) {
    throw lastErr || new Error('Grounded research is temporarily unavailable.');
  }

  let fullText = '';
  const sourcesByUrl = new Map<string, { title: string; url: string }>();

  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          if (block.text) fullText += block.text;
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !sourcesByUrl.has(ann.url)) {
              sourcesByUrl.set(ann.url, {
                title: String(ann.title || ann.url).trim(),
                url: String(ann.url),
              });
            }
          }
        }
      }
    }
  }

  const reportMarkdown = (fullText || interaction.output_text || '').trim();
  if (!reportMarkdown) {
    throw new Error('Grounded research returned an empty report. Please try again.');
  }

  return {
    model: 'gemini-helium',
    reportMarkdown,
    sources: Array.from(sourcesByUrl.values()).slice(0, 12),
  };
}
