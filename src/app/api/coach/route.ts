import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth/session";
import { listReviewsForEmployee } from "@/lib/db/reviews";
import { getEmployeeById } from "@/lib/db/employees";
import { DatabaseError, SchemaMissingError } from "@/lib/db/errors";
import { SupabaseNotConfiguredError } from "@/lib/supabase/server";
import { CoachError } from "@/lib/ai/errors";
import { generateGrowthInsight } from "@/lib/ai/growth-coach";
import { isGeminiConfigured } from "@/lib/ai/gemini";
import { cacheKey, readCache, writeCache } from "@/lib/ai/cache";
import { coachRequestSchema } from "@/lib/validation/review";
import type { CoachErrorBody, CoachErrorCode } from "@/lib/types";

function fail(
  status: number,
  code: CoachErrorCode,
  message: string,
): NextResponse<CoachErrorBody> {
  return NextResponse.json({ error: { code, message } }, { status });
}

/**
 * POST /api/coach — generate an AI growth summary for one employee.
 *
 * Authorisation: an employee may only ask about themselves; a manager may ask
 * about a direct report. The employee id is checked against the session on the
 * server, so the panel cannot be pointed at someone else's history.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return fail(401, "unauthorized", "Sign in to use the Growth Coach.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "bad_request", "The request body was not valid JSON.");
  }

  const parsed = coachRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, "bad_request", "A valid employee id is required.");
  }

  const { employeeId } = parsed.data;

  if (user.role === "employee" && user.id !== employeeId) {
    return fail(
      403,
      "unauthorized",
      "You can only view your own growth insights.",
    );
  }

  if (!isGeminiConfigured()) {
    return fail(
      503,
      "not_configured",
      "The AI Growth Coach is not configured. Add GEMINI_API_KEY to the server environment.",
    );
  }

  try {
    const employee = await getEmployeeById(employeeId);
    if (!employee) {
      return fail(400, "bad_request", "That employee could not be found.");
    }

    if (user.role === "manager" && employee.managerId !== user.id) {
      return fail(
        403,
        "unauthorized",
        "You can only view growth insights for your own team.",
      );
    }

    const reviews = await listReviewsForEmployee(employeeId);

    if (reviews.length === 0) {
      return NextResponse.json(
        {
          error: {
            code: "no_history" satisfies CoachErrorCode,
            message:
              "There are no reviews yet, so there is nothing for the coach to analyse.",
          },
        },
        { status: 200 },
      );
    }

    // Fingerprint the history so a new review invalidates the cached answer.
    const fingerprint = `${reviews.length}:${reviews[0].updatedAt}`;
    const key = cacheKey(employeeId, fingerprint);

    const cached = readCache(key);
    if (cached) {
      return NextResponse.json({ insight: cached, cached: true });
    }

    const insight = await generateGrowthInsight({
      employeeName: employee.fullName,
      jobTitle: employee.jobTitle,
      reviews,
    });

    writeCache(key, insight);
    return NextResponse.json({ insight, cached: false });
  } catch (error) {
    if (error instanceof CoachError) {
      if (error.code === "no_history") {
        return NextResponse.json(
          { error: { code: error.code, message: error.message } },
          { status: 200 },
        );
      }
      console.error("[api/coach]", error.code, error.message);
      return fail(error.status, error.code, error.message);
    }
    if (error instanceof SupabaseNotConfiguredError) {
      return fail(503, "not_configured", error.message);
    }
    if (error instanceof SchemaMissingError) {
      return fail(503, "not_configured", error.message);
    }
    if (error instanceof DatabaseError) {
      console.error("[api/coach]", error);
      return fail(
        500,
        "upstream_error",
        "The review history could not be loaded.",
      );
    }

    console.error("[api/coach] unexpected", error);
    return fail(500, "upstream_error", "Something went wrong generating insights.");
  }
}
