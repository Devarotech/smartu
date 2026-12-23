import type { Request, Response, NextFunction } from 'express';
import type { AuthRequest } from './auth.ts';

interface RateBucket {
  timestamps: number[];
}

/**
 * Sets defensive browser security headers compatible with AI Studio iframe previews
 * (deliberately avoids X-Frame-Options so embedded previews and PWA installs work cleanly).
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(self), microphone=(self), geolocation=(), payment=()'
  );
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  next();
}

/**
 * Memory-bounded sliding-window rate limiter keyed by authenticated user ID or client IP.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyScope: 'ip' | 'userOrIp';
  message: string;
}) {
  const buckets = new Map<string, RateBucket>();
  const MAX_BUCKETS = 4000;

  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const rawIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip || req.socket.remoteAddress || 'unknown') || 'unknown';

    const key =
      options.keyScope === 'userOrIp' && req.authUser?.id
        ? `u:${req.authUser.id}`
        : `ip:${rawIp}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      if (buckets.size >= MAX_BUCKETS) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey) buckets.delete(oldestKey);
      }
      bucket = { timestamps: [] };
      buckets.set(key, bucket);
    }

    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);
    if (bucket.timestamps.length >= options.maxRequests) {
      const oldestInWindow = bucket.timestamps[0] || now;
      const retryAfterSec = Math.max(1, Math.ceil((oldestInWindow + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: options.message,
        retryAfterSeconds: retryAfterSec,
      });
    }

    bucket.timestamps.push(now);
    return next();
  };
}

export const authRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000, // 10 minutes
  maxRequests: 20,
  keyScope: 'ip',
  message: 'Too many sign-in or recovery attempts. Please wait a few minutes and try again.',
});

export const aiRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000, // 10 minutes
  maxRequests: 35,
  keyScope: 'userOrIp',
  message: 'You have reached the short-term AI tutor request limit. Wait a minute and try again.',
});
