import test, { describe, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  DuplicateReviewError,
  SchemaMissingError,
  DatabaseError,
  PG_UNIQUE_VIOLATION,
  PG_UNDEFINED_TABLE,
  isPostgrestError,
} from "@/lib/db/errors";
import { shouldUseSecureCookie } from "@/lib/auth/session";
import {
  DEMO_USERS,
  DEMO_MANAGERS,
  DEMO_EMPLOYEES,
  findDemoUser,
} from "@/lib/auth/demo-users";

/**
 * Duplicate prevention is enforced by a unique constraint in Postgres. These
 * tests cover the layer this codebase owns: that the database's own refusal is
 * recognised and turned into the right domain error, rather than surfacing as
 * a generic failure. The constraint itself is exercised against a real
 * database separately.
 */

const realFetch = globalThis.fetch;
const realUrl = process.env.SUPABASE_URL;
const realKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

beforeEach(() => {
  process.env.SUPABASE_URL = "https://test.invalid";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key-not-a-real-credential";
});
afterEach(() => {
  globalThis.fetch = realFetch;
  if (realUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = realUrl;
  if (realKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = realKey;
});

/** Stubs PostgREST so the data layer sees a real error payload. */
function stubPostgrest(status: number, payload: unknown) {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { "content-type": "application/json" },
    })) as typeof fetch;
}

const INPUT = {
  employeeId: "20000000-0000-4000-8000-000000000001",
  managerId: "10000000-0000-4000-8000-000000000001",
  monthKey: "2026-11",
  outputQuality: 4 as const,
  attendance: 4 as const,
  teamwork: 4 as const,
  comment: "A sufficiently long piece of manager feedback for the month.",
};

describe("duplicate prevention", () => {
  test("a 23505 unique violation becomes DuplicateReviewError", async () => {
    const { createReview } = await import("@/lib/db/reviews");
    stubPostgrest(409, {
      code: PG_UNIQUE_VIOLATION,
      message: 'duplicate key value violates unique constraint "reviews_unique_employee_month"',
      details: null,
      hint: null,
    });
    await assert.rejects(
      () => createReview(INPUT),
      (e: unknown) => {
        assert.ok(e instanceof DuplicateReviewError, `got ${e}`);
        assert.equal(e.employeeId, INPUT.employeeId);
        assert.equal(e.monthKey, INPUT.monthKey);
        return true;
      },
    );
  });

  test("a missing table becomes SchemaMissingError, not a duplicate", async () => {
    const { createReview } = await import("@/lib/db/reviews");
    stubPostgrest(404, { code: PG_UNDEFINED_TABLE, message: 'relation "public.reviews" does not exist' });
    await assert.rejects(
      () => createReview(INPUT),
      (e: unknown) => e instanceof SchemaMissingError,
    );
  });

  test("any other database error stays a DatabaseError", async () => {
    const { createReview } = await import("@/lib/db/reviews");
    stubPostgrest(500, { code: "XX000", message: "internal error" });
    await assert.rejects(
      () => createReview(INPUT),
      (e: unknown) => e instanceof DatabaseError && !(e instanceof DuplicateReviewError),
    );
  });

  test("the month is normalised to the first of the month before insert", async () => {
    const { createReview } = await import("@/lib/db/reviews");
    let sent: string = "";
    globalThis.fetch = (async (_u: string, init: RequestInit) => {
      sent = String(init.body);
      return new Response(JSON.stringify({ code: PG_UNIQUE_VIOLATION, message: "dup" }), {
        status: 409, headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;
    await createReview(INPUT).catch(() => {});
    assert.match(sent, /"review_month":"2026-11-01"/);
  });

  test("isPostgrestError narrows only on an error-shaped value", () => {
    assert.equal(isPostgrestError({ message: "x", code: "23505" }), true);
    assert.equal(isPostgrestError({ code: "23505" }), false);
    assert.equal(isPostgrestError(null), false);
    assert.equal(isPostgrestError("23505"), false);
  });
});

describe("demo directory and reporting lines", () => {
  test("every demo user has a unique id and email", () => {
    assert.equal(new Set(DEMO_USERS.map((u) => u.id)).size, DEMO_USERS.length);
    assert.equal(new Set(DEMO_USERS.map((u) => u.email)).size, DEMO_USERS.length);
  });

  test("the directory is 2 managers and 5 employees", () => {
    assert.equal(DEMO_MANAGERS.length, 2);
    assert.equal(DEMO_EMPLOYEES.length, 5);
    assert.equal(DEMO_USERS.length, 7);
  });

  test("findDemoUser rejects unknown, empty and null ids", () => {
    assert.equal(findDemoUser("10000000-0000-4000-8000-000000000001")?.role, "manager");
    assert.equal(findDemoUser("00000000-0000-0000-0000-000000000000"), null);
    assert.equal(findDemoUser(""), null);
    assert.equal(findDemoUser(undefined), null);
    assert.equal(findDemoUser(null), null);
  });
});

describe("session cookie policy", () => {
  const realEnv = process.env.NODE_ENV;
  const realFlag = process.env.ALLOW_INSECURE_COOKIES;
  // NODE_ENV is read-only on the typed process.env; assign through a widened
  // view rather than redefining the property, which Node now refuses.
  const env = process.env as Record<string, string | undefined>;
  const setNodeEnv = (v: string) => {
    env.NODE_ENV = v;
  };

  afterEach(() => {
    setNodeEnv(realEnv as string);
    if (realFlag === undefined) delete process.env.ALLOW_INSECURE_COOKIES;
    else process.env.ALLOW_INSECURE_COOKIES = realFlag;
  });

  test("Secure in production", () => {
    setNodeEnv("production");
    delete process.env.ALLOW_INSECURE_COOKIES;
    assert.equal(shouldUseSecureCookie(), true);
  });

  test("not Secure in development, so local sign-in works over http", () => {
    setNodeEnv("development");
    delete process.env.ALLOW_INSECURE_COOKIES;
    assert.equal(shouldUseSecureCookie(), false);
  });

  test("the opt-out applies only when set to exactly 'true'", () => {
    setNodeEnv("production");
    process.env.ALLOW_INSECURE_COOKIES = "true";
    assert.equal(shouldUseSecureCookie(), false);
    for (const v of ["1", "yes", "TRUE", ""]) {
      process.env.ALLOW_INSECURE_COOKIES = v;
      assert.equal(shouldUseSecureCookie(), true, `value ${JSON.stringify(v)}`);
    }
  });
});
