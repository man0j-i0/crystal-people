import "server-only";

import type { GrowthCoachInsight } from "@/lib/types";

/**
 * A small in-process cache for coach results.
 *
 * The Gemini free tier is rate limited per minute, and a growth summary for an
 * unchanged review history is identical every time, so repeating the call when
 * someone reloads the page wastes quota. The key includes the review history's
 * fingerprint, so a newly submitted review invalidates it immediately.
 *
 * Deliberately in-memory: it is a cache, not state. On a serverless platform
 * each instance keeps its own copy, which is fine — a miss just costs one call.
 */

interface Entry {
  value: GrowthCoachInsight;
  expiresAt: number;
}

const TTL_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 100;

const store = new Map<string, Entry>();

export function cacheKey(employeeId: string, fingerprint: string): string {
  return `${employeeId}:${fingerprint}`;
}

export function readCache(key: string): GrowthCoachInsight | null {
  const entry = store.get(key);
  if (!entry) return null;

  if (entry.expiresAt < Date.now()) {
    store.delete(key);
    return null;
  }

  return entry.value;
}

export function writeCache(key: string, value: GrowthCoachInsight): void {
  if (store.size >= MAX_ENTRIES) {
    const oldest = store.keys().next();
    if (!oldest.done) store.delete(oldest.value);
  }
  store.set(key, { value, expiresAt: Date.now() + TTL_MS });
}
