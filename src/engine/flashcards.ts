import type { FlashcardRating, FlashcardRecord } from './types';

export const FLASHCARD_INTERVALS = [1, 3, 7, 14] as const;

export interface FlashcardScheduleUpdate {
  intervalDays: number;
  repetitions: number;
  dueAt: string;
  requeueInSession: boolean;
}

/**
 * Spaced-repetition scheduler starting at 1, 3, 7, and 14 days.
 * - 'again': resets repetitions to 0, flags requeueInSession=true, due within same session (10 min) or next day.
 * - 'hard': keeps current step (1 day if new) or shortens growth.
 * - 'good': advances cleanly through 1 -> 3 -> 7 -> 14 -> 28 days.
 * - 'easy': jumps one step ahead (starts at 3 days if new, then 7 -> 14 -> 30).
 */
export function scheduleFlashcardReview(
  current: Pick<FlashcardRecord, 'intervalDays' | 'repetitions'>,
  rating: FlashcardRating,
  nowIso: string
): FlashcardScheduleUpdate {
  const nowMs = new Date(nowIso).getTime();

  if (rating === 'again') {
    return {
      intervalDays: 1,
      repetitions: 0,
      dueAt: new Date(nowMs + 10 * 60 * 1000).toISOString(), // returns within same session
      requeueInSession: true,
    };
  }

  let nextReps = current.repetitions;
  let nextInterval: number;

  if (rating === 'hard') {
    nextReps = Math.max(1, current.repetitions);
    nextInterval =
      current.repetitions === 0
        ? FLASHCARD_INTERVALS[0]
        : Math.max(1, Math.round(current.intervalDays * 1.2));
  } else if (rating === 'good') {
    nextReps = current.repetitions + 1;
    if (nextReps - 1 < FLASHCARD_INTERVALS.length) {
      nextInterval = FLASHCARD_INTERVALS[nextReps - 1];
    } else {
      nextInterval = Math.round(current.intervalDays * 2);
    }
  } else {
    // easy
    nextReps = current.repetitions + 2;
    if (nextReps - 1 < FLASHCARD_INTERVALS.length) {
      nextInterval = FLASHCARD_INTERVALS[nextReps - 1];
    } else {
      nextInterval = Math.round(Math.max(14, current.intervalDays) * 2.1);
    }
  }

  return {
    intervalDays: nextInterval,
    repetitions: nextReps,
    dueAt: new Date(nowMs + nextInterval * 24 * 3600 * 1000).toISOString(),
    requeueInSession: false,
  };
}

export function getDueFlashcards(cards: FlashcardRecord[], nowIso: string): FlashcardRecord[] {
  const nowMs = new Date(nowIso).getTime();
  return cards
    .filter((card) => new Date(card.dueAt).getTime() <= nowMs)
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
}

/**
 * Ensures one flashcard per misconception per user (prevents duplicate cards).
 */
export function hasExistingMisconceptionCard(
  existingCards: FlashcardRecord[],
  userId: number,
  misconceptionId: string
): boolean {
  return existingCards.some(
    (c) => c.userId === userId && c.misconceptionId === misconceptionId
  );
}
