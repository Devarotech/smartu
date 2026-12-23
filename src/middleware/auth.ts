import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { studentProfiles, users } from '../db/schema.ts';

function resolveSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) return configured;
  const dbSecret = process.env.DATABASE_URL?.trim();
  if (dbSecret) {
    return crypto
      .createHmac('sha256', dbSecret)
      .update('smartyou-session-signing-key-v1')
      .digest('hex');
  }
  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = resolveSessionSecret();

const SESSION_COOKIE_NAME = 'smartyou_session';
const INITIAL_ADMIN_EMAILS = new Set(['omokunmi2017@gmail.com']);

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  firstName: string;
  role: string;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function signSessionToken(
  user: Pick<AuthenticatedUser, 'id' | 'uid' | 'email' | 'role'>
): string {
  const payloadObj = {
    id: user.id,
    uid: user.uid,
    email: user.email,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `sy.${payload}.${sig}`;
}

export function verifySessionToken(
  token: string
): { id: number; uid: string; email: string; role: string } | null {
  if (!token.startsWith('sy.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { id: parsed.id, uid: parsed.uid, email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(value);
    } catch {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Emits an HttpOnly, Secure, SameSite=None, Partitioned session cookie so
 * sessions survive page refreshes inside AI Studio preview iframes and mobile browsers.
 */
export function setSessionCookie(res: Response, token: string): void {
  const maxAgeSeconds = 60 * 60 * 24 * 14;
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(
      token
    )}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function isSameOriginOrCustomHeader(req: Request): boolean {
  const xrw = req.headers['x-requested-with'];
  if (typeof xrw === 'string' && xrw.length > 0) return true;

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (!origin || !host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host.split(',')[0].trim();
  } catch {
    return false;
  }
}

export async function getOrCreateFirebaseUser(uid: string, email: string, name?: string) {
  const normalizedEmail = email.toLowerCase();
  const firstName = (name || normalizedEmail.split('@')[0] || 'Student').split(' ')[0];
  const assignedRole = INITIAL_ADMIN_EMAILS.has(normalizedEmail) ? 'admin' : 'student';

  const [user] = await db
    .insert(users)
    .values({
      uid,
      email: normalizedEmail,
      firstName,
      role: assignedRole,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: normalizedEmail,
        ...(assignedRole === 'admin' ? { role: 'admin' } : {}),
      },
    })
    .returning();

  await db
    .insert(studentProfiles)
    .values({
      userId: user.id,
    })
    .onConflictDoNothing({ target: studentProfiles.userId });

  return user;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  let token: string | null = null;
  let fromCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice('Bearer '.length).trim();
  } else {
    const cookies = parseCookieHeader(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      token = cookies[SESSION_COOKIE_NAME];
      fromCookie = true;
    }
  }

  if (!token) {
    return res.status(401).json({ error: 'Sign in required.' });
  }

  // CSRF check for cookie-authenticated state-changing requests
  const mutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  if (fromCookie && mutatingMethods.has(req.method.toUpperCase())) {
    if (!isSameOriginOrCustomHeader(req)) {
      return res.status(403).json({ error: 'Cross-site request blocked.' });
    }
  }

  // 1. Check SmartYou signed session token
  if (token.startsWith('sy.')) {
    const claims = verifySessionToken(token);
    if (!claims) {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    try {
      const [user] = await db.select().from(users).where(eq(users.id, claims.id)).limit(1);
      if (!user) {
        return res.status(401).json({ error: 'Account not found.' });
      }
      req.authUser = {
        id: user.id,
        uid: user.uid,
        email: user.email,
        firstName: user.firstName,
        role: user.role,
      };
      return next();
    } catch (error) {
      console.error('Auth lookup failed:', error);
      return res.status(500).json({ error: 'Unable to verify session right now.' });
    }
  }

  // 2. Otherwise verify Firebase Auth ID token (Google Sign-In)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const user = await getOrCreateFirebaseUser(
      decoded.uid,
      decoded.email || `${decoded.uid}@firebase.local`,
      decoded.name
    );
    req.authUser = {
      id: user.id,
      uid: user.uid,
      email: user.email,
      firstName: user.firstName,
      role: user.role,
    };
    return next();
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    return res.status(401).json({ error: 'Invalid or expired sign-in token.' });
  }
};

export const requireTeacherOrAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.authUser) {
    return res.status(401).json({ error: 'Sign in required.' });
  }
  if (req.authUser.role !== 'teacher' && req.authUser.role !== 'admin') {
    return res.status(403).json({
      error:
        'Teacher or school admin role required. Sign in with a teacher account (e.g. teacher@smartyou.ng) to access Content Integrity and the Theory Marking Queue.',
    });
  }
  return next();
};
