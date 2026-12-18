export interface RawPastPaperImportItem {
  exam?: string;
  subject?: string;
  year?: number | string;
  paper?: string;
  questionNo?: number | string;
  topic?: string;
  skillId?: string;
  stem?: string;
  options?: Record<string, string>;
  correctOption?: string;
  workedSolution?: string;
  plainEnglish?: string;
  cue?: string;
  analogy?: string;
  rightsStatus?: string;
  difficulty?: number | string;
}

export const PAST_PAPER_CSV_TEMPLATE = `exam,subject,year,paper,questionNo,topic,stem,optionA,optionB,optionC,optionD,correctOption,workedSolution
UTME,Physics,2024,"UTME Physics 2024 Paper I",1,Kinematics,"A car accelerates uniformly from rest at 3 m/s² for 4 s. What distance does it cover?",12 m,24 m,36 m,48 m,B,"Using s = ut + ½at² with u = 0, s = ½ × 3 × 4² = 24 m."
WASSCE,Mathematics,2023,"WASSCE Mathematics 2023 Paper 1",2,Logarithms,"If log₁₀2 = 0.3010, evaluate log₁₀8.",0.6020,0.9030,1.2040,2.4080,B,"log₁₀8 = log₁₀(2³) = 3 × 0.3010 = 0.9030."`;

/**
 * RFC-4180 compliant CSV parser (handles quoted fields, embedded commas,
 * escaped double quotes "", CRLF/LF newlines, and UTF-8 BOM).
 */
export function parseCsvRows(csvText: string): string[][] {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function parsePastPaperCsv(csvText: string): {
  items: RawPastPaperImportItem[];
  headers: string[];
  error?: string;
} {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      items: [],
      headers: rows[0] || [],
      error: 'CSV must include a header row and at least one question row.',
    };
  }

  const headers = rows[0];
  const indexMap = new Map<string, number>();
  headers.forEach((h, idx) => indexMap.set(normalizeHeader(h), idx));

  const pick = (cells: string[], aliases: string[]): string => {
    for (const alias of aliases) {
      const idx = indexMap.get(normalizeHeader(alias));
      if (idx !== undefined && cells[idx] !== undefined) {
        return cells[idx].trim();
      }
    }
    return '';
  };

  const items: RawPastPaperImportItem[] = [];
  for (let r = 1; r < rows.length; r += 1) {
    const cells = rows[r];
    if (cells.every((c) => !c)) continue;

    const optionA = pick(cells, ['optionA', 'option_a', 'a', 'optA']);
    const optionB = pick(cells, ['optionB', 'option_b', 'b', 'optB']);
    const optionC = pick(cells, ['optionC', 'option_c', 'c', 'optC']);
    const optionD = pick(cells, ['optionD', 'option_d', 'd', 'optD']);
    const options: Record<string, string> = {};
    if (optionA) options.A = optionA;
    if (optionB) options.B = optionB;
    if (optionC) options.C = optionC;
    if (optionD) options.D = optionD;

    items.push({
      exam: pick(cells, ['exam', 'examBody', 'type']) || 'UTME',
      subject: pick(cells, ['subject', 'course']),
      year: pick(cells, ['year', 'examYear']),
      paper: pick(cells, ['paper', 'paperTitle']) || undefined,
      questionNo: pick(cells, ['questionNo', 'question_no', 'qno', 'number']) || undefined,
      topic: pick(cells, ['topic', 'syllabusTopic']) || undefined,
      skillId: pick(cells, ['skillId', 'skill_id']) || undefined,
      stem: pick(cells, ['stem', 'question', 'prompt']),
      options,
      correctOption: pick(cells, ['correctOption', 'correct_option', 'answer', 'key']).toUpperCase(),
      workedSolution: pick(cells, ['workedSolution', 'worked_solution', 'solution', 'explanation']) || undefined,
      plainEnglish: pick(cells, ['plainEnglish', 'plain_english']) || undefined,
      cue: pick(cells, ['cue', 'hint']) || undefined,
      rightsStatus: pick(cells, ['rightsStatus', 'rights_status', 'license']) || undefined,
      difficulty: pick(cells, ['difficulty']) || undefined,
    });
  }

  return { items, headers };
}

const SUBJECT_TO_ALOC_SLUG: Record<string, string> = {
  'use of english': 'english',
  mathematics: 'mathematics',
  physics: 'physics',
  chemistry: 'chemistry',
  biology: 'biology',
  economics: 'economics',
  government: 'government',
  'literature-in-english': 'englishlit',
  'agricultural science': 'agric',
  'financial accounting': 'accounting',
  commerce: 'commerce',
  'civic education': 'civiledu',
  'further mathematics': 'mathematics',
  'christian religious studies': 'crk',
  geography: 'geography',
  'islamic religious studies': 'irk',
  'computer studies': 'computer',
};

export function mapSubjectToAlocSlug(subject: string): string {
  return SUBJECT_TO_ALOC_SLUG[subject.trim().toLowerCase()] || subject.trim().toLowerCase().replace(/\s+/g, '');
}

export function normalizeLicensedApiItems(
  provider: 'aloc' | 'sdash',
  rawPayload: any,
  fallback: { exam: 'UTME' | 'WASSCE'; subject: string; year: number }
): RawPastPaperImportItem[] {
  const list: any[] = Array.isArray(rawPayload)
    ? rawPayload
    : Array.isArray(rawPayload?.data)
      ? rawPayload.data
      : Array.isArray(rawPayload?.data?.questions)
        ? rawPayload.data.questions
        : Array.isArray(rawPayload?.questions)
          ? rawPayload.questions
          : rawPayload?.data && typeof rawPayload.data === 'object' && (rawPayload.data.question || rawPayload.data.stem)
            ? [rawPayload.data]
            : [];

  return list
    .map((entry, idx): RawPastPaperImportItem | null => {
      if (!entry || typeof entry !== 'object') return null;
      const stripHtml = (s: string) =>
        s
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .replace(/\s+([?.!,;:])/g, '$1')
          .trim();
      const stem = stripHtml(String(entry.text || entry.question || entry.stem || entry.prompt || ''));
      const rawOpts = entry.option || entry.options || {};
      const options: Record<string, string> = {};
      if (Array.isArray(rawOpts)) {
        const letters = ['A', 'B', 'C', 'D'];
        rawOpts.slice(0, 4).forEach((optItem, optIdx) => {
          if (typeof optItem === 'string' && optItem.trim()) {
            options[letters[optIdx]] = stripHtml(optItem);
          } else if (optItem && typeof optItem === 'object') {
            const key = String(optItem.key || optItem.label || letters[optIdx]).trim().toUpperCase();
            const text = optItem.text ?? optItem.value ?? optItem.content ?? '';
            if (letters.includes(key) && String(text).trim()) {
              options[key] = stripHtml(String(text));
            }
          }
        });
      } else {
        for (const k of ['A', 'B', 'C', 'D']) {
          const val = rawOpts[k] ?? rawOpts[k.toLowerCase()];
          if (val !== undefined && val !== null && String(val).trim()) {
            options[k] = stripHtml(String(val));
          }
        }
      }
      const correctOption = String(
        entry.answer || entry.correctAnswer || entry.correct_answer || entry.correctOption || entry.correct_option || ''
      )
        .trim()
        .toUpperCase();
      if (!stem || !options[correctOption]) return null;

      const yearVal = Number(entry.examyear || entry.examYear || entry.year || fallback.year);
      const rawExam = String(entry.examtype || entry.examType || entry.exam || fallback.exam).toUpperCase();
      const examVal =
        rawExam.includes('WAEC') || rawExam.includes('WASSCE')
          ? 'WASSCE'
          : 'UTME';

      return {
        exam: examVal,
        subject: fallback.subject,
        year: Number.isInteger(yearVal) && yearVal >= 1978 ? yearVal : fallback.year,
        paper: `${examVal} ${fallback.subject} ${Number.isInteger(yearVal) ? yearVal : fallback.year} (${provider === 'aloc' ? 'ALOC Licensed' : 'SdashAPI Licensed'})`,
        questionNo: Number(entry.questionNumber || entry.questionNo || entry.question_number || entry.number) || idx + 1,
        topic: String(entry.section || entry.topic || '').trim() || undefined,
        stem,
        options,
        correctOption,
        workedSolution:
          stripHtml(String(entry.solution || entry.explanation || entry.workedSolution || '')) || undefined,
      };
    })
    .filter((item): item is RawPastPaperImportItem => item !== null);
}
