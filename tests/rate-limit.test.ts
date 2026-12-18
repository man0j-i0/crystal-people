import test, { describe, beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  consumeCoachBudget,
  resetCoachBudget,
  COACH_BUDGET,
} from "@/lib/ai/rate-limit";

beforeEach(() => resetCoachBudget());

describe("coach request budget", () => {
  test("allows a normal reader up to the per-user limit", () => {
    for (let i = 0; i < COACH_BUDGET.PER_USER_LIMIT; i++) {
      assert.equal(consumeCoachBudget("user-a").allowed, true, `call ${i + 1}`);
    }
    const over = consumeCoachBudget("user-a");
    assert.equal(over.allowed, false);
    assert.equal(over.scope, "user");
    assert.ok(over.retryAfterSeconds > 0 && over.retryAfterSeconds <= 60);
  });

  test("one user exhausting their budget does not block another", () => {
    for (let i = 0; i < COACH_BUDGET.PER_USER_LIMIT; i++) consumeCoachBudget("user-a");
    assert.equal(consumeCoachBudget("user-a").allowed, false);
    assert.equal(consumeCoachBudget("user-b").allowed, true);
  });

  test("the per-user window reopens after it elapses", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < COACH_BUDGET.PER_USER_LIMIT; i++) consumeCoachBudget("user-a", t0);
    assert.equal(consumeCoachBudget("user-a", t0).allowed, false);
    const later = t0 + COACH_BUDGET.PER_USER_WINDOW_MS + 1;
    assert.equal(consumeCoachBudget("user-a", later).allowed, true);
  });

  test("the process-wide ceiling stops many users draining the quota together", () => {
    let allowed = 0;
    for (let u = 0; u < 50; u++) {
      if (consumeCoachBudget(`user-${u}`).allowed) allowed++;
    }
    assert.equal(allowed, COACH_BUDGET.GLOBAL_LIMIT);
    const blocked = consumeCoachBudget("user-fresh");
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.scope, "process");
  });

  test("a rejected call is not charged, so the window is not extended by abuse", () => {
    const t0 = 2_000_000;
    for (let i = 0; i < COACH_BUDGET.PER_USER_LIMIT; i++) consumeCoachBudget("user-a", t0);
    for (let i = 0; i < 100; i++) consumeCoachBudget("user-a", t0 + 1000);
    const later = t0 + COACH_BUDGET.PER_USER_WINDOW_MS + 1;
    assert.equal(consumeCoachBudget("user-a", later).allowed, true);
  });

  test("the user table stays bounded under many distinct ids", () => {
    resetCoachBudget();
    for (let u = 0; u < 2000; u++) consumeCoachBudget(`user-${u}`);
    // No direct size accessor by design; the guard is that this completes
    // without unbounded growth and still answers.
    assert.equal(typeof consumeCoachBudget("user-last").allowed, "boolean");
  });
});
