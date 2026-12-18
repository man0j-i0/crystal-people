import test, { describe } from "node:test";
import assert from "node:assert/strict";

import {
  createReviewSchema,
  coachRequestSchema,
} from "@/lib/validation/review";

const VALID = {
  employeeId: "20000000-0000-4000-8000-000000000001",
  monthKey: "2026-11",
  outputQuality: 4,
  attendance: 3,
  teamwork: 5,
  comment: "A specific, long enough piece of manager feedback for this month.",
};

describe("createReviewSchema", () => {
  test("accepts a well-formed review", () => {
    assert.equal(createReviewSchema.safeParse(VALID).success, true);
  });

  for (const score of [0, 6, -1, 2.5, "4", null]) {
    test(`rejects out-of-range score ${JSON.stringify(score)}`, () => {
      const r = createReviewSchema.safeParse({ ...VALID, attendance: score });
      assert.equal(r.success, false);
    });
  }

  for (const month of ["2026-13", "2026-1", "26-01", "2026-01-01", ""]) {
    test(`rejects malformed month ${JSON.stringify(month)}`, () => {
      assert.equal(
        createReviewSchema.safeParse({ ...VALID, monthKey: month }).success,
        false,
      );
    });
  }

  test("rejects a comment under the minimum length", () => {
    const r = createReviewSchema.safeParse({ ...VALID, comment: "too short" });
    assert.equal(r.success, false);
  });

  test("rejects a comment that is only whitespace", () => {
    const r = createReviewSchema.safeParse({ ...VALID, comment: " ".repeat(50) });
    assert.equal(r.success, false);
  });

  test("rejects an employee id that is not a uuid", () => {
    assert.equal(
      createReviewSchema.safeParse({ ...VALID, employeeId: "nope" }).success,
      false,
    );
  });

  test("ignores a client-supplied managerId — it is never taken from the body", () => {
    const r = createReviewSchema.safeParse({ ...VALID, managerId: "attacker" });
    assert.equal(r.success, true);
    assert.equal("managerId" in r.data!, false);
  });
});

describe("coachRequestSchema", () => {
  test("requires a uuid employeeId", () => {
    assert.equal(coachRequestSchema.safeParse({ employeeId: "x" }).success, false);
    assert.equal(coachRequestSchema.safeParse({}).success, false);
    assert.equal(
      coachRequestSchema.safeParse({ employeeId: VALID.employeeId }).success,
      true,
    );
  });
});
