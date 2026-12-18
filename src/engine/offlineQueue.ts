import type { QuestionRecord } from './types';

export interface QueuedOfflineAttempt {
  idempotencyKey: string;
  userId: number;
  payload: {
    questionId: string;
    selectedOption: string | null;
    writtenWork?: string | null;
    selfExplanation?: string | null;
    hintsUsed: number;
    helpType: string;
    isNewQuestion: boolean;
    attemptMode: string;
    sessionType: string;
    timeSpentMs: number;
    attemptedAt: string;
  };
  queuedAt: string;
}

export interface OfflineStudyPack {
  packKey: string; // `${userId}:${subject}`
  userId: number;
  subject: string;
  downloadedAt: string;
  questionCount: number;
  flashcardCount: number;
  questions: QuestionRecord[];
  flashcards: any[];
}

const DB_NAME = 'smartyou_offline_v1';
const DB_VERSION = 2;
const ATTEMPT_STORE = 'attempt_queue';
const PACK_STORE = 'offline_packs';

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ATTEMPT_STORE)) {
        const store = db.createObjectStore(ATTEMPT_STORE, { keyPath: 'idempotencyKey' });
        store.createIndex('userId', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(PACK_STORE)) {
        const packStore = db.createObjectStore(PACK_STORE, { keyPath: 'packKey' });
        packStore.createIndex('userId', 'userId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineAttempt(item: QueuedOfflineAttempt): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ATTEMPT_STORE, 'readwrite');
    tx.objectStore(ATTEMPT_STORE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listQueuedAttemptsForUser(userId: number): Promise<QueuedOfflineAttempt[]> {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openQueueDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ATTEMPT_STORE, 'readonly');
    const index = tx.objectStore(ATTEMPT_STORE).index('userId');
    const req = index.getAll(userId);
    req.onsuccess = () => resolve((req.result || []) as QueuedOfflineAttempt[]);
    req.onerror = () => reject(req.error);
  });
}

export async function removeQueuedAttempts(keys: string[]): Promise<void> {
  if (typeof indexedDB === 'undefined' || keys.length === 0) return;
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ATTEMPT_STORE, 'readwrite');
    const store = tx.objectStore(ATTEMPT_STORE);
    for (const key of keys) {
      store.delete(key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ==================== OFFLINE STUDY PACKS ====================

export async function saveOfflineStudyPack(pack: OfflineStudyPack): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PACK_STORE, 'readwrite');
    tx.objectStore(PACK_STORE).put(pack);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listOfflineStudyPacksForUser(userId: number): Promise<OfflineStudyPack[]> {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openQueueDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PACK_STORE, 'readonly');
    const index = tx.objectStore(PACK_STORE).index('userId');
    const req = index.getAll(userId);
    req.onsuccess = () => resolve((req.result || []) as OfflineStudyPack[]);
    req.onerror = () => reject(req.error);
  });
}

export async function removeOfflineStudyPack(userId: number, subject: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PACK_STORE, 'readwrite');
    tx.objectStore(PACK_STORE).delete(`${userId}:${subject}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCachedQuestionsForUser(
  userId: number,
  filters?: {
    exam?: string;
    subject?: string;
    format?: string;
    difficulty?: string;
    skillId?: string;
  }
): Promise<QuestionRecord[]> {
  const packs = await listOfflineStudyPacksForUser(userId);
  const byId = new Map<string, QuestionRecord>();
  for (const p of packs) {
    for (const q of p.questions || []) {
      byId.set(q.id, q);
    }
  }
  let list = Array.from(byId.values());
  if (filters?.exam && filters.exam !== 'all') {
    list = list.filter((q) => q.exam === filters.exam);
  }
  if (filters?.subject && filters.subject !== 'all') {
    list = list.filter((q) => q.subject === filters.subject);
  }
  if (filters?.format && filters.format !== 'all') {
    list = list.filter((q) => q.format === filters.format);
  }
  if (filters?.difficulty && filters.difficulty !== 'all') {
    list = list.filter((q) => String(q.difficulty) === String(filters.difficulty));
  }
  if (filters?.skillId && filters.skillId !== 'all') {
    list = list.filter((q) => q.skillId === filters.skillId);
  }
  return list;
}

export async function getCachedFlashcardsForUser(userId: number): Promise<any[]> {
  const packs = await listOfflineStudyPacksForUser(userId);
  const byId = new Map<string, any>();
  for (const p of packs) {
    for (const c of p.flashcards || []) {
      byId.set(c.misconceptionId || String(c.id), c);
    }
  }
  return Array.from(byId.values());
}

/**
 * Clears ALL queued offline items AND downloaded study packs on shared-device logout
 * so two students on one computer/phone can never read each other's local cache.
 */
export async function clearOfflineQueueForLogout(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const storeNames = [ATTEMPT_STORE];
    if (db.objectStoreNames.contains(PACK_STORE)) {
      storeNames.push(PACK_STORE);
    }
    const tx = db.transaction(storeNames, 'readwrite');
    tx.objectStore(ATTEMPT_STORE).clear();
    if (db.objectStoreNames.contains(PACK_STORE)) {
      tx.objectStore(PACK_STORE).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Pure idempotent batch deduplicator (used server-side and unit-tested directly)
 * guaranteeing an offline attempt with a given idempotencyKey is applied at most once.
 */
export function filterIdempotentSyncBatch<T extends { idempotencyKey: string }>(
  incoming: T[],
  alreadySyncedKeys: Set<string>
): { toInsert: T[]; duplicatesSkipped: string[] } {
  const seenInBatch = new Set<string>();
  const toInsert: T[] = [];
  const duplicatesSkipped: string[] = [];

  for (const item of incoming) {
    if (alreadySyncedKeys.has(item.idempotencyKey) || seenInBatch.has(item.idempotencyKey)) {
      duplicatesSkipped.push(item.idempotencyKey);
    } else {
      seenInBatch.add(item.idempotencyKey);
      toInsert.push(item);
    }
  }

  return { toInsert, duplicatesSkipped };
}
