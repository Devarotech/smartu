import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Play,
  Radio,
  Send,
  Share2,
  Swords,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { apiFetch, getAuthToken, resolveWsUrl } from '../lib/api';
import { useUiPreferences } from '../lib/uiPreferences';
import { SEED_SKILLS } from '../data/seedSkills';
import { MathFormulaText } from './MathFormulaText';
import { ShareScoreCardModal } from './ShareScoreCardModal';

const COVERED_SUBJECTS: string[] = Array.from(new Set(SEED_SKILLS.map((sk) => sk.subject)));

interface LiveDuelPlayerState {
  userId: number;
  name: string;
  online: boolean;
  answeredCount: number;
  currentIndex: number;
  submitted: boolean;
  score: number | null;
  timeMs: number | null;
}

interface LiveDuelRoomSnapshot {
  duelId: number;
  code: string;
  questionCount: number;
  creator: LiveDuelPlayerState;
  challenger: LiveDuelPlayerState | null;
  onlineUserIds: number[];
  updatedAt: string;
}

interface DuelsAndLeaderboardProps {
  profile: any;
  initialDuelCode?: string | null;
  onProfileUpdated: (updated: any) => void;
  onAttemptOrMockSaved?: () => void;
}

function formatMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || ms < 0) return '—';
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export const DuelsAndLeaderboard: React.FC<DuelsAndLeaderboardProps> = ({
  profile,
  initialDuelCode,
  onProfileUpdated,
  onAttemptOrMockSaved,
}) => {
  const { pushToast } = useUiPreferences();
  const [duels, setDuels] = useState<any[]>([]);
  const [loadingDuels, setLoadingDuels] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    initialDuelCode ? `Duel invite ${initialDuelCode.toUpperCase()} is ready below — click Join duel to start.` : null
  );

  // Create / Join duel state
  const [createSubject, setCreateSubject] = useState<string>(
    profile?.subjects?.find((s: string) => COVERED_SUBJECTS.includes(s)) || 'Physics'
  );
  const [createExam, setCreateExam] = useState<'UTME' | 'WASSCE'>('UTME');
  const [createYear, setCreateYear] = useState<number>(2026);
  const [creating, setCreating] = useState(false);
  const [joinCode, setJoinCode] = useState(initialDuelCode ? initialDuelCode.toUpperCase() : '');
  const [joining, setJoining] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (initialDuelCode) {
      const normalized = initialDuelCode.trim().toUpperCase();
      setJoinCode(normalized);
      setNotice(`Duel invite ${normalized} is ready below — click Join duel to start.`);
    }
  }, [initialDuelCode]);

  // Active duel runner + live WebSocket state
  const [activeDuel, setActiveDuel] = useState<any | null>(null);
  const [liveState, setLiveState] = useState<LiveDuelRoomSnapshot | null>(null);
  const [wsStatus, setWsStatus] = useState<'idle' | 'connecting' | 'connected' | 'reconnecting'>('idle');
  const [activeQuestions, setActiveQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [resultReview, setResultReview] = useState<any | null>(null);
  const [showShareCard, setShowShareCard] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const latestProgressRef = useRef<{ answeredCount: number; currentIndex: number }>({
    answeredCount: 0,
    currentIndex: 0,
  });

  // Classroom Consistency Leaderboard state
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<any | null>(null);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [optIn, setOptIn] = useState<boolean>(profile?.leaderboardOptIn ?? true);
  const [savingOptIn, setSavingOptIn] = useState(false);

  const loadDuelsAndClasses = useCallback(async () => {
    setLoadingDuels(true);
    try {
      const [dRes, cRes] = await Promise.all([
        apiFetch('/api/duels'),
        apiFetch('/api/classrooms').catch(() => ({ classrooms: [] })),
      ]);
      setDuels(dRes.duels || []);
      const clsList = cRes.classrooms || [];
      setClassrooms(clsList);
      setSelectedClassId((prev) => prev ?? (clsList.length > 0 ? clsList[0].id : null));
    } catch (err: any) {
      setError(err.message || 'Could not load duels.');
    } finally {
      setLoadingDuels(false);
    }
  }, []);

  useEffect(() => {
    loadDuelsAndClasses();
  }, [loadDuelsAndClasses]);

  useEffect(() => {
    setOptIn(profile?.leaderboardOptIn ?? true);
  }, [profile?.leaderboardOptIn]);

  useEffect(() => {
    if (!selectedClassId) {
      setLeaderboard(null);
      return;
    }
    setLoadingBoard(true);
    apiFetch(`/api/classrooms/${selectedClassId}/leaderboard`)
      .then((res) => setLeaderboard(res))
      .catch(() => setLeaderboard(null))
      .finally(() => setLoadingBoard(false));
  }, [selectedClassId, optIn]);

  // Keep latest progress ref synced for reconnect reconciliation
  useEffect(() => {
    latestProgressRef.current = {
      answeredCount: Object.keys(answers).length,
      currentIndex: currentIdx,
    };
  }, [answers, currentIdx]);

  // Real WebSocket room connection with auto-reconnect whenever an activeDuel is open
  useEffect(() => {
    const duelId = activeDuel?.id;
    if (!duelId) {
      setWsStatus('idle');
      return;
    }

    let disposed = false;
    let reconnectAttempt = 0;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (disposed) return;
      setWsStatus(reconnectAttempt === 0 ? 'connecting' : 'reconnecting');

      const wsUrl = resolveWsUrl(`/ws/duels?duelId=${encodeURIComponent(String(duelId))}`);
      let socket: WebSocket;
      try {
        socket = new WebSocket(wsUrl);
      } catch {
        setWsStatus('reconnecting');
        return;
      }

      wsRef.current = socket;

      socket.onopen = () => {
        if (disposed) {
          socket.close();
          return;
        }
        reconnectAttempt = 0;
        setWsStatus('connected');
        const token = getAuthToken();
        socket.send(
          JSON.stringify({
            type: 'auth',
            duelId,
            ...(token ? { token } : {}),
          })
        );
        // Reconcile current progress right after reconnect
        if (latestProgressRef.current.answeredCount > 0 || latestProgressRef.current.currentIndex > 0) {
          socket.send(
            JSON.stringify({
              type: 'duel:progress',
              answeredCount: latestProgressRef.current.answeredCount,
              currentIndex: latestProgressRef.current.currentIndex,
            })
          );
        }
      };

      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data || '{}'));
          if (msg.type === 'duel:state' && msg.state) {
            setLiveState(msg.state);
          } else if (msg.type === 'duel:event') {
            if (msg.state) setLiveState(msg.state);
            if (msg.duel) {
              setActiveDuel(msg.duel);
              setResultReview((prev: any) => (prev ? { ...prev, duel: msg.duel } : prev));
            }
            if (msg.event === 'player_joined' && msg.actorName) {
              pushToast(`${msg.actorName} joined your live 1v1 duel!`, 'info');
            } else if (msg.event === 'player_submitted' && msg.actorName) {
              pushToast(`${msg.actorName} finished and submitted their answers!`, 'success');
              loadDuelsAndClasses();
            }
          }
        } catch {
          // ignore malformed messages
        }
      };

      socket.onclose = () => {
        if (disposed) return;
        wsRef.current = null;
        reconnectAttempt += 1;
        setWsStatus('reconnecting');
        const delayMs = Math.min(8000, 1200 * reconnectAttempt);
        reconnectTimer = window.setTimeout(connect, delayMs);
      };

      socket.onerror = () => {
        // onclose handles reconnection cleanly
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [activeDuel?.id, pushToast, loadDuelsAndClasses]);

  // Emit live progress delta whenever answered count or active question changes during play
  useEffect(() => {
    if (!activeDuel || resultReview) return;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'duel:progress',
          answeredCount: Object.keys(answers).length,
          currentIndex: currentIdx,
        })
      );
    }
  }, [activeDuel, resultReview, answers, currentIdx]);

  // Live timer while playing a duel
  useEffect(() => {
    if (!activeDuel || resultReview) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtMs) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [activeDuel, resultReview, startedAtMs]);

  const openDuelSession = (payload: any) => {
    setError(null);
    setNotice(null);
    setLiveState(payload.liveState || null);
    if (payload.alreadySubmitted || payload.reviewItems) {
      setActiveDuel(payload.duel);
      setActiveQuestions([]);
      setResultReview(payload);
    } else {
      setActiveDuel(payload.duel);
      setActiveQuestions(payload.questions || []);
      setAnswers({});
      setCurrentIdx(0);
      setStartedAtMs(Date.now());
      setElapsedSec(0);
      setResultReview(null);
    }
  };

  const handleCreateDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch('/api/duels', {
        method: 'POST',
        body: JSON.stringify({ subject: createSubject, exam: createExam, year: createYear }),
      });
      openDuelSession(res);
      await loadDuelsAndClasses();
    } catch (err: any) {
      setError(err.message || 'Could not create 1v1 duel.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoining(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch('/api/duels/join', {
        method: 'POST',
        body: JSON.stringify({ code: joinCode.trim().toUpperCase() }),
      });
      setJoinCode('');
      openDuelSession(res);
      await loadDuelsAndClasses();
    } catch (err: any) {
      setError(err.message || 'Could not join duel.');
    } finally {
      setJoining(false);
    }
  };

  const handleOpenExistingDuel = async (duelId: number) => {
    setError(null);
    try {
      const res = await apiFetch(`/api/duels/${duelId}`);
      openDuelSession(res);
    } catch (err: any) {
      setError(err.message || 'Could not open duel.');
    }
  };

  const handleSubmitDuel = async () => {
    if (!activeDuel) return;
    setSubmitting(true);
    setError(null);
    try {
      const totalTimeMs = Math.max(1000, Date.now() - startedAtMs);
      const res = await apiFetch(`/api/duels/${activeDuel.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers, totalTimeMs }),
      });
      setResultReview(res);
      setActiveDuel(res.duel);
      if (res.liveState) setLiveState(res.liveState);
      if (onAttemptOrMockSaved) onAttemptOrMockSaved();
      await loadDuelsAndClasses();
    } catch (err: any) {
      setError(err.message || 'Could not submit duel.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleOptIn = async () => {
    const nextVal = !optIn;
    setSavingOptIn(true);
    setError(null);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ leaderboardOptIn: nextVal }),
      });
      setOptIn(nextVal);
      onProfileUpdated(res.profile);
      setNotice(
        nextVal
          ? 'You are now visible on your Classroom Consistency Board.'
          : 'You have opted out — your name is hidden from classmate leaderboards.'
      );
    } catch (err: any) {
      setError(err.message || 'Could not update leaderboard visibility.');
    } finally {
      setSavingOptIn(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      const shareUrl = `${window.location.origin}/duels/${encodeURIComponent(code)}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedCode(code);
      pushToast(`Invite link for duel ${code} copied — share on WhatsApp!`, 'success');
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // ignore
    }
  };

  const renderLiveStatusStrip = (duel: any) => {
    const qTotal = liveState?.questionCount || duel.questionCount || 10;
    const creator = liveState?.creator || {
      name: duel.creatorName,
      online: false,
      answeredCount: duel.creatorScore !== null ? qTotal : 0,
      submitted: duel.creatorScore !== null,
      score: duel.creatorScore,
    };
    const challenger = liveState?.challenger || (duel.challengerId
      ? {
          name: duel.challengerName || 'Challenger',
          online: false,
          answeredCount: duel.challengerScore !== null ? qTotal : 0,
          submitted: duel.challengerScore !== null,
          score: duel.challengerScore,
        }
      : null);

    const creatorPct = Math.min(100, Math.round((creator.answeredCount / Math.max(1, qTotal)) * 100));
    const chalPct = challenger
      ? Math.min(100, Math.round((challenger.answeredCount / Math.max(1, qTotal)) * 100))
      : 0;

    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <Radio className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
            <span>Live Head-to-Head Match Progress</span>
          </div>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
            {wsStatus === 'connected' ? (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <Wifi className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                <span>Live sync connected</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>{wsStatus === 'reconnecting' ? 'Reconnecting live sync…' : 'Connecting…'}</span>
              </>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Creator progress */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                {creator.name}
                <span className="ml-1.5 font-normal text-slate-500 dark:text-slate-400">
                  · {creator.submitted ? 'Submitted' : creator.online ? 'Online now' : 'Away'}
                </span>
              </span>
              <span className="font-mono font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums shrink-0">
                {creator.submitted && creator.score !== null
                  ? `Score ${creator.score}/${qTotal}`
                  : `${creator.answeredCount}/${qTotal} answered`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-[#0B6E4F] dark:bg-emerald-500 transition-all duration-200"
                style={{ width: `${creator.submitted ? 100 : creatorPct}%` }}
              />
            </div>
          </div>

          {/* Challenger progress */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                {challenger ? challenger.name : 'Waiting for opponent'}
                {challenger && (
                  <span className="ml-1.5 font-normal text-slate-500 dark:text-slate-400">
                    · {challenger.submitted ? 'Submitted' : challenger.online ? 'Online now' : 'Away'}
                  </span>
                )}
              </span>
              <span className="font-mono font-bold text-sky-700 dark:text-sky-400 tabular-nums shrink-0">
                {!challenger
                  ? `Share ${duel.code}`
                  : challenger.submitted && challenger.score !== null
                    ? `Score ${challenger.score}/${qTotal}`
                    : `${challenger.answeredCount}/${qTotal} answered`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-sky-600 dark:bg-sky-400 transition-all duration-200"
                style={{ width: `${challenger?.submitted ? 100 : chalPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==================== ACTIVE 10-QUESTION DUEL RUNNER ====================
  if (activeDuel && !resultReview && activeQuestions.length > 0) {
    const q = activeQuestions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#0B6E4F] dark:text-emerald-400">
              1v1 Timed Subject Duel · Code {activeDuel.code}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-50">
              {activeDuel.subject} · {activeDuel.exam} {activeDuel.year} ({activeQuestions.length} Questions)
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              <Clock className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
            <button
              type="button"
              onClick={() => handleCopyCode(activeDuel.code)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 font-mono text-xs font-bold text-[#0B6E4F] dark:text-emerald-300"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedCode === activeDuel.code ? 'Copied!' : activeDuel.code}
            </button>
          </div>
        </div>

        {/* Live WebSocket Head-to-Head Progress Bar */}
        {renderLiveStatusStrip(activeDuel)}

        {/* Question Palette */}
        <div className="flex flex-wrap gap-1.5">
          {activeQuestions.map((item, idx) => {
            const picked = Boolean(answers[item.id]);
            const isCurr = idx === currentIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`min-h-[38px] min-w-[38px] rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors ${
                  isCurr
                    ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                    : picked
                      ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-[#0B6E4F] dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Active Question Card */}
        <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
              Question {currentIdx + 1} of {activeQuestions.length}
            </span>
            <span>{q.topic}</span>
          </div>
          <p className="text-base font-semibold text-slate-950 dark:text-slate-50 leading-relaxed whitespace-pre-line">
            <MathFormulaText text={q.stem} />
          </p>
          <div className="space-y-2.5">
            {Object.entries(q.options || {}).map(([key, label]) => {
              const selected = answers[q.id] === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: key }))}
                  className={`flex min-h-[48px] w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-colors ${
                    selected
                      ? 'border-[#0B6E4F] dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 font-semibold text-slate-950 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                      selected
                        ? 'bg-[#0B6E4F] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {key}
                  </span>
                  <span>
                    <MathFormulaText text={String(label)} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentIdx === activeQuestions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(activeQuestions.length - 1, i + 1))}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
              >
                Next
              </button>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitDuel}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? 'Grading duel...'
                : `Submit Duel (${answeredCount}/${activeQuestions.length} answered)`}
            </button>
          </div>
        </article>
      </div>
    );
  }

  // ==================== DUEL RESULT & HEAD-TO-HEAD REVIEW ====================
  if (activeDuel && resultReview) {
    const d = resultReview.duel || activeDuel;
    return (
      <div className="space-y-6">
        {renderLiveStatusStrip(d)}

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#0B6E4F] dark:text-emerald-400">
                1v1 Duel Scorecard · Code {d.code}
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-950 dark:text-white">
                {d.subject} ({d.exam} {d.year})
              </h2>
              <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {d.winnerLabel}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowShareCard(true)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09593F]"
              >
                <Share2 className="h-3.5 w-3.5" />
                WhatsApp Card
              </button>
              <button
                type="button"
                onClick={() => handleCopyCode(d.code)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2 font-mono text-xs font-bold text-[#0B6E4F] dark:text-emerald-300"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedCode === d.code ? 'Copied invite link!' : `Code: ${d.code}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDuel(null);
                  setResultReview(null);
                  setLiveState(null);
                }}
                className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                Back to Duels &amp; Board
              </button>
            </div>
          </div>

          {showShareCard && (
            <ShareScoreCardModal
              payload={{
                kind: 'duel',
                studentName: d.creatorName || 'SmartYou Challenger',
                kicker: `1v1 Subject Duel · ${d.exam} ${d.year}`,
                headline: `${d.subject} Head-to-Head Challenge`,
                heroScore:
                  d.creatorScore !== null && d.creatorScore !== undefined
                    ? `${d.creatorScore} / ${d.questionCount || 10}`
                    : `${d.questionCount || 10} Qs`,
                heroSublabel: d.winnerLabel || 'Same 10 questions · fastest & sharpest wins',
                badgeLine: `${d.exam} ${d.year} Official Duel`,
                codeLabel: 'Duel Code',
                codeValue: d.code,
                stats: [
                  { label: 'Creator', value: d.creatorScore !== null ? `${d.creatorScore}/${d.questionCount || 10}` : 'Live' },
                  { label: 'Speed', value: formatMs(d.creatorTimeMs) },
                  { label: 'Challenger', value: d.challengerScore !== null ? `${d.challengerScore}/${d.questionCount || 10}` : 'Open' },
                ],
                challengePrompt: `Beat my ${d.subject} (${d.exam} ${d.year}) 10-question sprint! Join with code ${d.code}:`,
                shareUrl: `${window.location.origin}/duels/${encodeURIComponent(d.code)}`,
                filenameSlug: `smartyou-duel-${d.code.toLowerCase()}`,
              }}
              onClose={() => setShowShareCard(false)}
            />
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">Creator</span>
              <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">{d.creatorName}</p>
              <p className="mt-1 font-mono text-lg font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                {d.creatorScore !== null && d.creatorScore !== undefined
                  ? `${d.creatorScore} / ${d.questionCount || 10}`
                  : 'Playing...'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                Time: {formatMs(d.creatorTimeMs)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">Challenger</span>
              <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                {d.challengerName || 'Waiting for classmate to join'}
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#0B6E4F] dark:text-emerald-400 tabular-nums">
                {d.challengerScore !== null && d.challengerScore !== undefined
                  ? `${d.challengerScore} / ${d.questionCount || 10}`
                  : d.challengerId
                    ? 'In progress — live synced…'
                    : `Share code ${d.code}`}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                Time: {formatMs(d.challengerTimeMs)}
              </p>
            </div>
          </div>
        </div>

        {(resultReview.reviewItems || []).length > 0 && (
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Worked Solutions ({resultReview.reviewItems.length} Questions)
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {resultReview.reviewItems.map((item: any, idx: number) => (
                <div key={item.questionId} className="py-4 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      Q{idx + 1}. <MathFormulaText text={item.stem} />
                    </span>
                    <span
                      className={
                        item.isCorrect
                          ? 'font-mono font-bold text-emerald-800 dark:text-emerald-400'
                          : 'font-mono font-bold text-red-800 dark:text-red-400'
                      }
                    >
                      {item.isCorrect
                        ? `Correct (${item.correctOption})`
                        : `Picked ${item.selectedOption || '—'} · Answer ${item.correctOption}`}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    <MathFormulaText text={item.workedSolution} />
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ==================== LOBBY: 1v1 DUELS + CLASSROOM CONSISTENCY BOARD ====================
  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-xs font-semibold text-red-900 dark:text-red-200">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs font-semibold text-emerald-950 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {/* 1v1 Timed Subject Duels */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex items-start gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-4">
          <Swords className="mt-0.5 h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
          <div>
            <h2 className="text-lg font-bold text-slate-950 dark:text-slate-50">
              Live 1v1 Timed Subject Duels
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Challenge a classmate to a real-time 10-question sprint on the exact same verified paper.
              Watch each other&apos;s live progress bar as you race — winner is decided by accuracy first,
              then faster completion time.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Create Duel */}
          <form
            onSubmit={handleCreateDuel}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3"
          >
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
              Create a 10-Question Challenge
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <select
                value={createSubject}
                onChange={(e) => setCreateSubject(e.target.value)}
                aria-label="Duel subject"
                className="sm:col-span-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                {COVERED_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={createExam}
                onChange={(e) => setCreateExam(e.target.value as 'UTME' | 'WASSCE')}
                aria-label="Duel exam"
                className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                <option value="UTME">UTME</option>
                <option value="WASSCE">WASSCE</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span>Paper year:</span>
                <input
                  type="number"
                  min={2000}
                  max={2026}
                  value={createYear}
                  onChange={(e) => setCreateYear(Number(e.target.value))}
                  className="min-h-[40px] w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 font-mono text-xs text-slate-900 dark:text-slate-100"
                />
              </label>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                {creating ? 'Creating duel...' : 'Create & start 10Q duel'}
              </button>
            </div>
          </form>

          {/* Join Duel by Code */}
          <form
            onSubmit={handleJoinDuel}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3 flex flex-col justify-between"
          >
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                Join a Friend&apos;s Duel Code
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Enter the 6-character code shared by your classmate to answer the exact same 10
                questions live head-to-head.
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. D7K4P2)"
                maxLength={10}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-xs uppercase text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={joining || !joinCode.trim()}
                className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50"
              >
                {joining ? 'Joining...' : 'Join duel'}
              </button>
            </div>
          </form>
        </div>

        {/* Recent Duels List */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Your Recent 1v1 Duels ({duels.length})
          </h3>
          {loadingDuels ? (
            <div className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          ) : duels.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No 1v1 duels yet. Create a 10-question sprint above and share the code with a classmate.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
              {duels.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#0B6E4F] dark:text-emerald-400">{d.code}</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {d.subject} ({d.exam} {d.year})
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {d.creatorName}:{' '}
                      <strong>{d.creatorScore !== null ? `${d.creatorScore}/10` : 'Pending'}</strong>{' '}
                      vs {d.challengerName || 'Open slot'}:{' '}
                      <strong>
                        {d.challengerScore !== null ? `${d.challengerScore}/10` : 'Waiting'}
                      </strong>{' '}
                      · <span className="text-slate-700 dark:text-slate-300 font-medium">{d.winnerLabel}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(d.code)}
                      className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {copiedCode === d.code ? 'Copied' : 'Copy link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenExistingDuel(d.id)}
                      className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-[#0B6E4F] hover:text-[#0B6E4F]"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Opt-In Classroom Consistency Leaderboard */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-start gap-2.5">
            <Trophy className="mt-0.5 h-5 w-5 text-[#0B6E4F] dark:text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-slate-950 dark:text-slate-50">
                Classroom Consistency Board (Opt-In)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Ranked honestly by <strong>independent first-attempt accuracy</strong> and{' '}
                <strong>active study days (last 14 days)</strong> — immediate retries never inflate
                rankings.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={savingOptIn}
            onClick={handleToggleOptIn}
            className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              optIn
                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/45 text-[#0B6E4F] dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {optIn ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            {optIn ? 'Visible to classmates (Opted in)' : 'Hidden from board (Opted out)'}
          </button>
        </div>

        {classrooms.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2.5">
            <Users className="h-4 w-4 text-slate-400 shrink-0" />
            <span>
              Join a school classroom on your Home dashboard (e.g. code{' '}
              <strong className="font-mono text-slate-900 dark:text-white">SS3SCI</strong>) to see your
              classmates&apos; consistency board.
            </span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {classrooms.map((cls) => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setSelectedClassId(cls.id)}
                  className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${
                    selectedClassId === cls.id
                      ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {cls.name} ({cls.subject})
                </button>
              ))}
            </div>

            {loadingBoard ? (
              <div className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            ) : !leaderboard || (leaderboard.entries || []).length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No opted-in classmates with recorded attempts in this classroom yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="pb-2.5 pr-3 font-semibold">Rank</th>
                      <th className="pb-2.5 pr-3 font-semibold">Student</th>
                      <th className="pb-2.5 pr-3 font-semibold">Active Days (14d)</th>
                      <th className="pb-2.5 pr-3 font-semibold">First-Attempt Accuracy</th>
                      <th className="pb-2.5 font-semibold">Independent Questions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {leaderboard.entries.map((entry: any) => (
                      <tr
                        key={entry.userId}
                        className={
                          entry.isCurrentUser
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/30 font-semibold'
                            : ''
                        }
                      >
                        <td className="py-3 pr-3 font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          #{entry.rank}
                        </td>
                        <td className="py-3 pr-3 text-slate-900 dark:text-slate-100">
                          {entry.firstName}
                          {entry.isCurrentUser ? (
                            <span className="ml-1.5 text-[11px] font-semibold text-[#0B6E4F] dark:text-emerald-400">
                              (You)
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 pr-3 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {entry.activeDays14d} day{entry.activeDays14d === 1 ? '' : 's'}
                        </td>
                        <td className="py-3 pr-3 font-mono font-bold tabular-nums text-[#0B6E4F] dark:text-emerald-400">
                          {entry.firstAttemptAccuracyPct !== null
                            ? `${entry.firstAttemptAccuracyPct}%`
                            : 'Starting out'}
                        </td>
                        <td className="py-3 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {entry.independentCorrect}/{entry.independentTotal}
                          {entry.masteredSkills > 0 && (
                            <span className="ml-2 inline-flex items-center gap-0.5 text-emerald-800 dark:text-emerald-400">
                              <CheckCircle2 className="h-3 w-3" />
                              {entry.masteredSkills} mastered
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
