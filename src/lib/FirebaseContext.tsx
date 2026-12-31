import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  BLUEPRINT_LIMITS,
  db,
  googleAuthProvider,
  handleFirestoreError,
  makeSafeDocId,
  OperationType,
} from './firebase';

export interface CloudStudyNoteItem {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  kind: 'doc_analysis' | 'research_brief' | 'study_note';
  summary: string;
  keyPoints: string[];
  sourceLabel: string;
  createdAtMs: number;
}

export interface DecisionCheckLogItem {
  id: string;
  ownerId: string;
  mode: 'rubric_score' | 'subject_route' | 'readiness_gate';
  subject: string;
  promptExcerpt: string;
  verdictLabel: string;
  confidence: number;
  score: number;
  createdAtMs: number;
}

interface FirebaseContextValue {
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  cloudSyncReady: boolean;
  signingIn: boolean;
  signInWithGoogleCloud: () => Promise<FirebaseUser>;
  signOutCloud: () => Promise<void>;
  ensureCloudProfile: (preferredExam?: 'UTME' | 'WASSCE' | 'BOTH') => Promise<void>;
  listCloudStudyNotes: () => Promise<CloudStudyNoteItem[]>;
  saveCloudStudyNote: (input: {
    title: string;
    subject: string;
    kind: 'doc_analysis' | 'research_brief' | 'study_note';
    summary: string;
    keyPoints: string[];
    sourceLabel: string;
  }) => Promise<CloudStudyNoteItem>;
  deleteCloudStudyNote: (noteId: string) => Promise<void>;
  listDecisionLogs: () => Promise<DecisionCheckLogItem[]>;
  saveDecisionLog: (input: {
    mode: 'rubric_score' | 'subject_route' | 'readiness_gate';
    subject: string;
    promptExcerpt: string;
    verdictLabel: string;
    confidence: number;
    score: number;
  }) => Promise<DecisionCheckLogItem>;
  deleteDecisionLog: (logId: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function tsToMs(val: unknown): number {
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function clampString(raw: string, maxLen: number, fallback: string): string {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return fallback.slice(0, maxLen);
  return cleaned.slice(0, maxLen);
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const ensureCloudProfile = useCallback(
    async (preferredExam: 'UTME' | 'WASSCE' | 'BOTH' = 'BOTH') => {
      const u = auth.currentUser;
      if (!u || !u.email || !u.emailVerified) return;
      const userPath = `users/${u.uid}`;
      const userRef = doc(db, 'users', u.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            ownerId: u.uid,
            displayName: clampString(
              u.displayName || u.email.split('@')[0] || 'SmartYou Student',
              BLUEPRINT_LIMITS.displayNameMax,
              'SmartYou Student'
            ),
            email: clampString(u.email, BLUEPRINT_LIMITS.emailMax, u.email),
            preferredExam,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }
    },
    []
  );

  const signInWithGoogleCloud = useCallback(async () => {
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      setFirebaseUser(cred.user);
      if (cred.user.emailVerified && cred.user.email) {
        await ensureCloudProfile('BOTH');
      }
      return cred.user;
    } finally {
      setSigningIn(false);
    }
  }, [ensureCloudProfile]);

  const signOutCloud = useCallback(async () => {
    await firebaseSignOut(auth);
    setFirebaseUser(null);
  }, []);

  const listCloudStudyNotes = useCallback(async (): Promise<CloudStudyNoteItem[]> => {
    const u = auth.currentUser;
    if (!u || !u.emailVerified) return [];
    const path = `users/${u.uid}/studyNotes`;
    try {
      const q = query(
        collection(db, 'users', u.uid, 'studyNotes'),
        where('ownerId', '==', u.uid),
        orderBy('createdAt', 'desc'),
        limit(30)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || u.uid),
          title: String(data.title || 'Untitled Note'),
          subject: String(data.subject || 'General'),
          kind:
            data.kind === 'doc_analysis' || data.kind === 'research_brief'
              ? data.kind
              : 'study_note',
          summary: String(data.summary || ''),
          keyPoints: Array.isArray(data.keyPoints)
            ? data.keyPoints.map((kp) => String(kp)).slice(0, BLUEPRINT_LIMITS.keyPointsMaxCount)
            : [],
          sourceLabel: String(data.sourceLabel || 'SmartYou'),
          createdAtMs: tsToMs(data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const saveCloudStudyNote = useCallback(
    async (input: {
      title: string;
      subject: string;
      kind: 'doc_analysis' | 'research_brief' | 'study_note';
      summary: string;
      keyPoints: string[];
      sourceLabel: string;
    }): Promise<CloudStudyNoteItem> => {
      const u = auth.currentUser;
      if (!u || !u.emailVerified) {
        throw new Error('Sign in with Google first to save study notes to your cloud library.');
      }
      await ensureCloudProfile('BOTH');
      const noteId = makeSafeDocId('note');
      const path = `users/${u.uid}/studyNotes/${noteId}`;
      const sanitizedKeyPoints = (input.keyPoints || [])
        .map((k) => String(k || '').trim().slice(0, BLUEPRINT_LIMITS.keyPointItemMax))
        .filter(Boolean)
        .slice(0, BLUEPRINT_LIMITS.keyPointsMaxCount);

      const payload = {
        ownerId: u.uid,
        title: clampString(input.title, BLUEPRINT_LIMITS.noteTitleMax, 'Study Note'),
        subject: clampString(input.subject, BLUEPRINT_LIMITS.subjectMax, 'General'),
        kind: input.kind,
        summary: clampString(input.summary, BLUEPRINT_LIMITS.summaryMax, 'Saved study summary.'),
        keyPoints: sanitizedKeyPoints,
        sourceLabel: clampString(input.sourceLabel, BLUEPRINT_LIMITS.sourceLabelMax, 'SmartYou'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'users', u.uid, 'studyNotes', noteId), payload);
        return {
          id: noteId,
          ownerId: u.uid,
          title: payload.title,
          subject: payload.subject,
          kind: payload.kind,
          summary: payload.summary,
          keyPoints: payload.keyPoints,
          sourceLabel: payload.sourceLabel,
          createdAtMs: Date.now(),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [ensureCloudProfile]
  );

  const deleteCloudStudyNote = useCallback(async (noteId: string) => {
    const u = auth.currentUser;
    if (!u || !u.emailVerified) return;
    const path = `users/${u.uid}/studyNotes/${noteId}`;
    try {
      await deleteDoc(doc(db, 'users', u.uid, 'studyNotes', noteId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const listDecisionLogs = useCallback(async (): Promise<DecisionCheckLogItem[]> => {
    const u = auth.currentUser;
    if (!u || !u.emailVerified) return [];
    const path = `users/${u.uid}/decisionLogs`;
    try {
      const q = query(
        collection(db, 'users', u.uid, 'decisionLogs'),
        where('ownerId', '==', u.uid),
        orderBy('createdAt', 'desc'),
        limit(25)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || u.uid),
          mode:
            data.mode === 'subject_route' || data.mode === 'readiness_gate'
              ? data.mode
              : 'rubric_score',
          subject: String(data.subject || 'General'),
          promptExcerpt: String(data.promptExcerpt || ''),
          verdictLabel: String(data.verdictLabel || ''),
          confidence: Math.max(0, Math.min(1, Number(data.confidence) || 0)),
          score: Math.max(0, Math.min(1, Number(data.score) || 0)),
          createdAtMs: tsToMs(data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const saveDecisionLog = useCallback(
    async (input: {
      mode: 'rubric_score' | 'subject_route' | 'readiness_gate';
      subject: string;
      promptExcerpt: string;
      verdictLabel: string;
      confidence: number;
      score: number;
    }): Promise<DecisionCheckLogItem> => {
      const u = auth.currentUser;
      if (!u || !u.emailVerified) {
        throw new Error('Sign in with Google first to save calibrated checks to your cloud library.');
      }
      await ensureCloudProfile('BOTH');
      const logId = makeSafeDocId('dec');
      const path = `users/${u.uid}/decisionLogs/${logId}`;
      const clampedConfidence = Math.max(0, Math.min(1, Number(input.confidence) || 0));
      const clampedScore = Math.max(0, Math.min(1, Number(input.score) || 0));

      const payload = {
        ownerId: u.uid,
        mode: input.mode,
        subject: clampString(input.subject, BLUEPRINT_LIMITS.subjectMax, 'General'),
        promptExcerpt: clampString(
          input.promptExcerpt,
          BLUEPRINT_LIMITS.promptExcerptMax,
          'Student script'
        ),
        verdictLabel: clampString(
          input.verdictLabel,
          BLUEPRINT_LIMITS.verdictLabelMax,
          'Evaluated'
        ),
        confidence: clampedConfidence,
        score: clampedScore,
        createdAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'users', u.uid, 'decisionLogs', logId), payload);
        return {
          id: logId,
          ownerId: u.uid,
          mode: payload.mode,
          subject: payload.subject,
          promptExcerpt: payload.promptExcerpt,
          verdictLabel: payload.verdictLabel,
          confidence: payload.confidence,
          score: payload.score,
          createdAtMs: Date.now(),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [ensureCloudProfile]
  );

  const deleteDecisionLog = useCallback(async (logId: string) => {
    const u = auth.currentUser;
    if (!u || !u.emailVerified) return;
    const path = `users/${u.uid}/decisionLogs/${logId}`;
    try {
      await deleteDoc(doc(db, 'users', u.uid, 'decisionLogs', logId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const cloudSyncReady = Boolean(authReady && firebaseUser && firebaseUser.emailVerified);

  return (
    <FirebaseContext.Provider
      value={{
        firebaseUser,
        authReady,
        cloudSyncReady,
        signingIn,
        signInWithGoogleCloud,
        signOutCloud,
        ensureCloudProfile,
        listCloudStudyNotes,
        saveCloudStudyNote,
        deleteCloudStudyNote,
        listDecisionLogs,
        saveDecisionLog,
        deleteDecisionLog,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebaseCloud(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebaseCloud must be used inside FirebaseProvider.');
  }
  return ctx;
}

interface ErrorBoundaryState {
  hasError: boolean;
  friendlyMessage: string;
  exitingHome: boolean;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, friendlyMessage: '', exitingHome: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly =
      'We hit an unexpected display problem on this screen. Your saved study progress is safe.';
    const raw = error?.message || '';
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.operationType) {
        friendly = 'Cloud sync was interrupted briefly. Your local progress is still preserved.';
      }
    } catch {
      // keep friendly message; technical details stay in developer logs
    }
    return { hasError: true, friendlyMessage: friendly, exitingHome: false };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[SmartYou ErrorBoundary]', error, errorInfo);
  }

  handleBackToHome = async () => {
    this.setState({ exitingHome: true });
    try {
      // Leave any demo or stuck authenticated session cleanly without deleting local study progress
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'SmartYou-SPA' },
      });
    } catch {
      // Ignore network errors while leaving the broken route
    }
    try {
      window.history.replaceState({}, '', '/');
    } catch {
      // ignore
    }
    this.setState({ hasError: false, friendlyMessage: '', exitingHome: false });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4 dark:bg-[#0A0D10]"
        >
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#11161B]">
            <p className="font-display text-xs italic text-[#084C37] dark:text-[#D4AF6A]">
              SmartYou Recovery
            </p>
            <h2 className="mt-1.5 font-display text-xl font-semibold text-stone-900 dark:text-stone-100">
              Something interrupted your study session
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              {this.state.friendlyMessage}
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                disabled={this.state.exitingHome}
                onClick={this.handleBackToHome}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#084C37] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#063A2A] disabled:opacity-50"
              >
                {this.state.exitingHome ? 'Returning home…' : 'Back to home'}
              </button>
              <button
                type="button"
                disabled={this.state.exitingHome}
                onClick={() => {
                  this.setState({ hasError: false, friendlyMessage: '', exitingHome: false });
                  window.location.reload();
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-stone-300 bg-white px-5 text-xs font-semibold text-stone-800 transition-colors hover:border-[#084C37] hover:text-[#084C37] disabled:opacity-50 dark:border-white/15 dark:bg-transparent dark:text-stone-100"
              >
                Try reloading
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
