import "server-only";

/**
 * Request budgets for the coach endpoint.
 *
 * SCOPE — read this before relying on it.
 *
 * These counters live in the Node process. On a single long-running server
 * they are the whole story. On a serverless platform such as Vercel each
 * instance keeps its own counters, so the effective global limit is this
 * limit multiplied by however many instances are warm. That is a real gap,
 * and closing it needs shared state (Upstash, Vercel KV, a Postgres table)
 * which this prototype deliberately does not take on.
 *
 * What it is therefore good for: stopping one person holding the page open
 * on a refresh loop, or a single script, from draining the free Gemini quota
 * in a minute. What it is not: a defence against a distributed flood. The
 * backstop for that is Gemini's own quota, which returns 429 and surfaces as
 * a "too many requests" message rather than an error.
 *
 * It sits in front of the provider call only. Cache hits are not charged,
 * because they cost no quota.
 */

interface Window {
  count: number;
  resetAt: number;
}

/** Per signed-in user. Generous: a person reads their own page. */
const PER_USER_LIMIT = 8;
const PER_USER_WINDOW_MS = 60_000;

/** Across the whole process, so one busy user cannot spend everyone's quota. */
const GLOBAL_LIMIT = 20;
const GLOBAL_WINDOW_MS = 60_000;

/** Bounded so the map cannot grow without limit on a long-lived server. */
const MAX_TRACKED_USERS = 500;

const users = new Map<string, Window>();
let globalWindow: Window = { count: 0, resetAt: 0 };

function hit(window: Window, limit: number, windowMs: number, now: number) {
  if (now >= window.resetAt) {
    window.count = 0;
    window.resetAt = now + windowMs;
  }
  if (window.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil((window.resetAt - now) / 1000) };
  }
  window.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the caller may retry; 0 when allowed. */
  retryAfterSeconds: number;
  scope: "user" | "process" | null;
}

/**
 * Records one provider call against both budgets.
 *
 * Call it immediately before the Gemini request, never before a cache read.
 */
export function consumeCoachBudget(userId: string, now = Date.now()): RateLimitResult {
  if (now >= globalWindow.resetAt) {
    globalWindow = { count: 0, resetAt: now + GLOBAL_WINDOW_MS };
  }
  if (globalWindow.count >= GLOBAL_LIMIT) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((globalWindow.resetAt - now) / 1000),
      scope: "process",
    };
  }

  let window = users.get(userId);
  if (!window) {
    if (users.size >= MAX_TRACKED_USERS) {
      // Drop the oldest-inserted entry; Map preserves insertion order.
      const oldest = users.keys().next();
      if (!oldest.done) users.delete(oldest.value);
    }
    window = { count: 0, resetAt: 0 };
    users.set(userId, window);
  }

  const perUser = hit(window, PER_USER_LIMIT, PER_USER_WINDOW_MS, now);
  if (!perUser.allowed) {
    return { allowed: false, retryAfterSeconds: perUser.retryAfterSeconds, scope: "user" };
  }

  globalWindow.count += 1;
  return { allowed: true, retryAfterSeconds: 0, scope: null };
}

/** Test seam: clears both budgets. */
export function resetCoachBudget(): void {
  users.clear();
  globalWindow = { count: 0, resetAt: 0 };
}

export const COACH_BUDGET = {
  PER_USER_LIMIT,
  PER_USER_WINDOW_MS,
  GLOBAL_LIMIT,
  GLOBAL_WINDOW_MS,
} as const;
