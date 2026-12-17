import { NextResponse } from "next/server";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { createReview, getReviewForMonth } from "@/lib/db/reviews";
import { getEmployeeById, isDirectReport } from "@/lib/db/employees";
import {
  DatabaseError,
  DuplicateReviewError,
  SchemaMissingError,
} from "@/lib/db/errors";
import { SupabaseNotConfiguredError } from "@/lib/supabase/server";
import {
  createReviewSchema,
  toFieldErrors,
  type FieldErrors,
} from "@/lib/validation/review";
import { currentMonthKey, formatMonthLong } from "@/lib/utils/month";
import type { Score } from "@/lib/types";

interface ErrorPayload {
  error: { code: string; message: string; fields?: FieldErrors };
}

function fail(
  status: number,
  code: string,
  message: string,
  fields?: FieldErrors,
): NextResponse<ErrorPayload> {
  return NextResponse.json({ error: { code, message, fields } }, { status });
}

/**
 * POST /api/reviews — submit a monthly review.
 *
 * Server-side checks, in order:
 *   1. There is a demo session and it belongs to a manager.
 *   2. The body matches the Zod schema (scores 1–5, month format, comment length).
 *   3. The month is not in the future.
 *   4. The target employee exists and reports to this manager.
 *   5. No review exists yet for that employee and month.
 *
 * The browser never supplies the manager id — it comes from the session cookie,
 * so a client cannot submit a review as somebody else.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return fail(401, "unauthorized", "Sign in as a manager to submit a review.");
  }
  if (user.role !== "manager") {
    return fail(403, "forbidden", "Only managers can submit reviews.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "bad_request", "The request body was not valid JSON.");
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return fail(
      422,
      "validation_failed",
      "Please fix the highlighted fields.",
      toFieldErrors(parsed.error as z.ZodError),
    );
  }

  const payload = parsed.data;

  if (payload.monthKey > currentMonthKey()) {
    return fail(422, "validation_failed", "You cannot review a future month.", {
      monthKey: ["You cannot review a future month."],
    });
  }

  try {
    const employee = await getEmployeeById(payload.employeeId);
    if (!employee || employee.role !== "employee") {
      return fail(404, "not_found", "That employee could not be found.");
    }

    if (!(await isDirectReport(user.id, payload.employeeId))) {
      return fail(
        403,
        "forbidden",
        `${employee.fullName} is not on your team, so you cannot review them.`,
      );
    }

    const existing = await getReviewForMonth(
      payload.employeeId,
      payload.monthKey,
    );
    if (existing) {
      return fail(
        409,
        "duplicate_review",
        `${employee.fullName} already has a review for ${formatMonthLong(
          payload.monthKey,
        )}.`,
      );
    }

    const review = await createReview({
      employeeId: payload.employeeId,
      managerId: user.id,
      monthKey: payload.monthKey,
      outputQuality: payload.outputQuality as Score,
      attendance: payload.attendance as Score,
      teamwork: payload.teamwork as Score,
      comment: payload.comment,
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    // The database constraint is the real duplicate guard; this catches the
    // race where two submissions arrive at once.
    if (error instanceof DuplicateReviewError) {
      return fail(
        409,
        "duplicate_review",
        `A review for ${formatMonthLong(payload.monthKey)} already exists.`,
      );
    }
    if (error instanceof SupabaseNotConfiguredError) {
      return fail(503, "not_configured", error.message);
    }
    if (error instanceof SchemaMissingError) {
      return fail(503, "schema_missing", error.message);
    }
    if (error instanceof DatabaseError) {
      console.error("[api/reviews]", error);
      return fail(
        500,
        "database_error",
        "The review could not be saved. Please try again.",
      );
    }

    console.error("[api/reviews] unexpected", error);
    return fail(500, "unknown", "Something went wrong. Please try again.");
  }
}
