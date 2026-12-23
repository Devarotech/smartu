import type { QuestionRecord } from './types';

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'how',
  'in',
  'is',
  'it',
  'of',
  'on',
  'or',
  'that',
  'the',
  'to',
  'what',
  'when',
  'where',
  'which',
  'who',
  'why',
  'with',
]);

export function tokenizeSearchQuery(rawQuery: string): string[] {
  const cleaned = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^'+|'+$/g, ''))
    .filter((t) => t.length >= 2);

  const meaningful = cleaned.filter((t) => !STOP_WORDS.has(t));
  const tokens = meaningful.length > 0 ? meaningful : cleaned;
  return Array.from(new Set(tokens)).slice(0, 8);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWordMatch(haystack: string, token: string): boolean {
  if (!haystack.includes(token)) return false;
  const re = new RegExp(`\\b${escapeRegExp(token)}`, 'i');
  return re.test(haystack);
}

export interface SearchRankOptions {
  query: string;
  seenIds?: Set<string>;
  skillNameById?: Map<string, string>;
}

/**
 * Relevance-ranked multi-token search across published questions.
 * - All meaningful query tokens must match across topic, skill name, subject, syllabusRef, or stem
 *   (with workedSolution allowed as a lower-weight fallback match).
 * - Exact phrase & topic/skill matches always outrank incidental stem mentions.
 */
export function rankQuestionsBySearch<T extends Pick<
  QuestionRecord,
  'id' | 'subject' | 'topic' | 'skillId' | 'syllabusRef' | 'stem' | 'workedSolution'
>>(questions: T[], options: SearchRankOptions): T[] {
  const rawPhrase = options.query.trim().toLowerCase();
  if (!rawPhrase) return questions;

  const tokens = tokenizeSearchQuery(rawPhrase);
  if (tokens.length === 0) return questions;

  const seenIds = options.seenIds ?? new Set<string>();
  const skillNameById = options.skillNameById ?? new Map<string, string>();

  const scored: Array<{ item: T; score: number }> = [];

  for (const q of questions) {
    const topicLower = (q.topic || '').toLowerCase();
    const skillNameLower = (skillNameById.get(q.skillId) || q.skillId || '').toLowerCase();
    const subjectLower = (q.subject || '').toLowerCase();
    const syllabusLower = (q.syllabusRef || '').toLowerCase();
    const stemLower = (q.stem || '').toLowerCase();
    const solutionLower = (q.workedSolution || '').toLowerCase();

    const combinedPrimary = `${topicLower} ${skillNameLower} ${subjectLower} ${syllabusLower} ${stemLower}`;
    const combinedAll = `${combinedPrimary} ${solutionLower}`;

    // Every meaningful token must appear somewhere in the question record
    let allTokensPresent = true;
    for (const token of tokens) {
      if (!combinedAll.includes(token)) {
        allTokensPresent = false;
        break;
      }
    }
    if (!allTokensPresent) continue;

    let score = 0;

    // Exact phrase boosts
    if (topicLower === rawPhrase || skillNameLower === rawPhrase) {
      score += 220;
    } else if (topicLower.includes(rawPhrase)) {
      score += 140;
    }
    if (skillNameLower.includes(rawPhrase)) score += 120;
    if (syllabusLower.includes(rawPhrase)) score += 90;
    if (subjectLower === rawPhrase) score += 110;
    else if (subjectLower.includes(rawPhrase)) score += 60;
    if (stemLower.includes(rawPhrase)) score += 75;

    // Per-token weighted boosts
    for (const token of tokens) {
      if (hasWordMatch(topicLower, token)) score += 45;
      else if (topicLower.includes(token)) score += 30;

      if (hasWordMatch(skillNameLower, token)) score += 38;
      else if (skillNameLower.includes(token)) score += 22;

      if (hasWordMatch(subjectLower, token)) score += 28;
      if (hasWordMatch(syllabusLower, token)) score += 24;

      if (hasWordMatch(stemLower, token)) score += 20;
      else if (stemLower.includes(token)) score += 10;

      if (solutionLower.includes(token)) score += 4;
    }

    // Quality & study progression tie-breakers (kept smaller than relevance tiers)
    if (!q.id.startsWith('q_gen_')) score += 12;
    if (!seenIds.has(q.id)) score += 6;

    scored.push({ item: q, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.item);
}
