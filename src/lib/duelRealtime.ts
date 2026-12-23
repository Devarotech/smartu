import type http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { duels, users } from '../db/schema.ts';
import { parseCookieHeader, verifySessionToken } from '../middleware/auth.ts';
import { adminAuth } from './firebase-admin.ts';

export interface LiveDuelPlayerState {
  userId: number;
  name: string;
  online: boolean;
  answeredCount: number;
  currentIndex: number;
  submitted: boolean;
  score: number | null;
  timeMs: number | null;
}

export interface LiveDuelRoomSnapshot {
  duelId: number;
  code: string;
  questionCount: number;
  creator: LiveDuelPlayerState;
  challenger: LiveDuelPlayerState | null;
  onlineUserIds: number[];
  updatedAt: string;
}

interface AuthedSocket extends WebSocket {
  authUserId?: number;
  authUserName?: string;
  duelId?: number;
  isAlive?: boolean;
}

interface RoomProgress {
  answeredCount: number;
  currentIndex: number;
}

// Server-authoritative live progress & connected sockets per duel room
const roomSockets = new Map<number, Set<AuthedSocket>>();
const roomProgress = new Map<number, Map<number, RoomProgress>>();

async function resolveUserFromToken(
  token: string | null | undefined
): Promise<{ id: number; firstName: string } | null> {
  if (!token || typeof token !== 'string') return null;
  const clean = token.trim();
  if (!clean) return null;

  if (clean.startsWith('sy.')) {
    const claims = verifySessionToken(clean);
    if (!claims) return null;
    const [u] = await db
      .select({ id: users.id, firstName: users.firstName })
      .from(users)
      .where(eq(users.id, claims.id))
      .limit(1);
    return u || null;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(clean);
    const [u] = await db
      .select({ id: users.id, firstName: users.firstName })
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);
    return u || null;
  } catch {
    return null;
  }
}

function getOnlineUserIds(duelId: number): number[] {
  const sockets = roomSockets.get(duelId);
  if (!sockets) return [];
  const ids = new Set<number>();
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN && ws.authUserId) {
      ids.add(ws.authUserId);
    }
  }
  return Array.from(ids);
}

export function buildLiveRoomSnapshot(
  d: typeof duels.$inferSelect
): LiveDuelRoomSnapshot {
  const onlineIds = getOnlineUserIds(d.id);
  const onlineSet = new Set(onlineIds);
  const progressMap = roomProgress.get(d.id) || new Map<number, RoomProgress>();
  const qCount = Array.isArray(d.questionIds) ? d.questionIds.length : 10;

  const creatorProg = progressMap.get(d.creatorId) || { answeredCount: 0, currentIndex: 0 };
  const creatorSubmitted = d.creatorScore !== null && d.creatorScore !== undefined;
  const creatorAnswered = creatorSubmitted
    ? Object.keys(d.creatorAnswers || {}).length
    : Math.min(qCount, Math.max(0, creatorProg.answeredCount));

  let challenger: LiveDuelPlayerState | null = null;
  if (d.challengerId) {
    const chalProg = progressMap.get(d.challengerId) || { answeredCount: 0, currentIndex: 0 };
    const chalSubmitted = d.challengerScore !== null && d.challengerScore !== undefined;
    const chalAnswered = chalSubmitted
      ? Object.keys(d.challengerAnswers || {}).length
      : Math.min(qCount, Math.max(0, chalProg.answeredCount));

    challenger = {
      userId: d.challengerId,
      name: d.challengerName || 'Challenger',
      online: onlineSet.has(d.challengerId),
      answeredCount: chalAnswered,
      currentIndex: Math.min(Math.max(0, qCount - 1), Math.max(0, chalProg.currentIndex)),
      submitted: chalSubmitted,
      score: d.challengerScore ?? null,
      timeMs: d.challengerTimeMs ?? null,
    };
  }

  return {
    duelId: d.id,
    code: d.code,
    questionCount: qCount,
    creator: {
      userId: d.creatorId,
      name: d.creatorName,
      online: onlineSet.has(d.creatorId),
      answeredCount: creatorAnswered,
      currentIndex: Math.min(Math.max(0, qCount - 1), Math.max(0, creatorProg.currentIndex)),
      submitted: creatorSubmitted,
      score: d.creatorScore ?? null,
      timeMs: d.creatorTimeMs ?? null,
    },
    challenger,
    onlineUserIds: onlineIds,
    updatedAt: new Date().toISOString(),
  };
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(duelId: number, payload: unknown): void {
  const sockets = roomSockets.get(duelId);
  if (!sockets || sockets.size === 0) return;
  const serialized = JSON.stringify(payload);
  for (const client of sockets) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  }
}

export function broadcastDuelServerEvent(
  duelRow: typeof duels.$inferSelect,
  event: 'player_joined' | 'player_submitted',
  actorName: string,
  duelSummary: unknown
): void {
  const snapshot = buildLiveRoomSnapshot(duelRow);
  broadcastToRoom(duelRow.id, {
    type: 'duel:event',
    event,
    actorName,
    duel: duelSummary,
    state: snapshot,
  });
}

async function subscribeSocketToDuel(ws: AuthedSocket, duelId: number): Promise<void> {
  if (!ws.authUserId || !Number.isInteger(duelId) || duelId <= 0) {
    ws.close(4400, 'Invalid duel subscription');
    return;
  }

  const [duelRow] = await db.select().from(duels).where(eq(duels.id, duelId)).limit(1);
  if (!duelRow) {
    ws.close(4404, 'Duel not found');
    return;
  }

  if (duelRow.creatorId !== ws.authUserId && duelRow.challengerId !== ws.authUserId) {
    ws.close(4403, 'Not a participant in this duel');
    return;
  }

  // Remove from previous room if switching
  if (ws.duelId && ws.duelId !== duelId) {
    roomSockets.get(ws.duelId)?.delete(ws);
  }

  ws.duelId = duelId;
  if (!roomSockets.has(duelId)) {
    roomSockets.set(duelId, new Set());
  }
  roomSockets.get(duelId)!.add(ws);

  const snapshot = buildLiveRoomSnapshot(duelRow);
  broadcastToRoom(duelId, {
    type: 'duel:state',
    state: snapshot,
  });
}

function isAllowedWsOrigin(request: http.IncomingMessage): boolean {
  const origin = request.headers.origin;
  if (!origin) return true; // Non-browser / direct clients
  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }
  const requestHost =
    ((request.headers['x-forwarded-host'] as string | undefined) || request.headers.host || '')
      .split(',')[0]
      .trim();
  if (requestHost && originUrl.host === requestHost) {
    return true;
  }
  const configured = (process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  for (const entry of configured) {
    try {
      if (new URL(entry).origin === originUrl.origin) {
        return true;
      }
    } catch {
      // Ignore malformed entry
    }
  }
  return false;
}

export function attachDuelRealtimeServer(httpServer: http.Server): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const url = new URL(request.url || '/', 'http://localhost');
      if (url.pathname !== '/ws/duels') {
        return; // Let other handlers ignore or close
      }
      if (!isAllowedWsOrigin(request)) {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (rawWs: WebSocket, req: http.IncomingMessage) => {
    const ws = rawWs as AuthedSocket;
    ws.isAlive = true;

    const url = new URL(req.url || '/', 'http://localhost');
    const requestedDuelId = Number(url.searchParams.get('duelId') || '0');

    // Attempt cookie-based auth first (never accept tokens in URL query strings)
    const cookies = parseCookieHeader(req.headers.cookie);
    const cookieToken = cookies['smartyou_session'];
    if (cookieToken) {
      const authed = await resolveUserFromToken(cookieToken);
      if (authed) {
        ws.authUserId = authed.id;
        ws.authUserName = authed.firstName;
        if (requestedDuelId > 0) {
          await subscribeSocketToDuel(ws, requestedDuelId);
        }
      }
    }

    // If not yet authenticated via cookie, require an auth frame within 6 seconds
    const authTimer = setTimeout(() => {
      if (!ws.authUserId && ws.readyState === WebSocket.OPEN) {
        ws.close(4401, 'Authentication required');
      }
    }, 6000);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (rawData) => {
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        if (text.length > 4096) return;
        const msg = JSON.parse(text);
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'ping') {
          sendJson(ws, { type: 'pong' });
          return;
        }

        if (msg.type === 'auth') {
          if (!ws.authUserId) {
            const authed = await resolveUserFromToken(msg.token);
            if (!authed) {
              ws.close(4401, 'Invalid session');
              return;
            }
            ws.authUserId = authed.id;
            ws.authUserName = authed.firstName;
          }
          const targetId = Number(msg.duelId || requestedDuelId);
          if (targetId > 0) {
            await subscribeSocketToDuel(ws, targetId);
          }
          return;
        }

        if (!ws.authUserId || !ws.duelId) {
          sendJson(ws, { type: 'error', error: 'Not authenticated in a duel room.' });
          return;
        }

        if (msg.type === 'duel:progress') {
          const [duelRow] = await db
            .select()
            .from(duels)
            .where(eq(duels.id, ws.duelId))
            .limit(1);
          if (!duelRow) return;

          const qCount = Array.isArray(duelRow.questionIds) ? duelRow.questionIds.length : 10;
          const answeredCount = Math.min(
            qCount,
            Math.max(0, Math.floor(Number(msg.answeredCount) || 0))
          );
          const currentIndex = Math.min(
            Math.max(0, qCount - 1),
            Math.max(0, Math.floor(Number(msg.currentIndex) || 0))
          );

          if (!roomProgress.has(ws.duelId)) {
            roomProgress.set(ws.duelId, new Map());
          }
          roomProgress.get(ws.duelId)!.set(ws.authUserId, { answeredCount, currentIndex });

          const snapshot = buildLiveRoomSnapshot(duelRow);
          broadcastToRoom(ws.duelId, {
            type: 'duel:state',
            state: snapshot,
          });
        }
      } catch {
        // Ignore malformed client frames cleanly
      }
    });

    ws.on('close', async () => {
      clearTimeout(authTimer);
      const duelId = ws.duelId;
      if (!duelId) return;
      const set = roomSockets.get(duelId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) {
          roomSockets.delete(duelId);
        } else {
          try {
            const [duelRow] = await db.select().from(duels).where(eq(duels.id, duelId)).limit(1);
            if (duelRow) {
              broadcastToRoom(duelId, {
                type: 'duel:state',
                state: buildLiveRoomSnapshot(duelRow),
              });
            }
          } catch {
            // Non-fatal on socket cleanup
          }
        }
      }
    });
  });

  // Periodic WebSocket heartbeat to clean up dropped mobile connections
  const heartbeat = setInterval(() => {
    for (const client of wss.clients) {
      const ws = client as AuthedSocket;
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  return wss;
}
