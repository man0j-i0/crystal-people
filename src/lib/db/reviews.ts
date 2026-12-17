import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/server";
import { toReview } from "@/lib/db/mappers";
import {
  DatabaseError,
  DuplicateReviewError,
  PG_UNDEFINED_TABLE,
  PG_UNIQUE_VIOLATION,
  SchemaMissingError,
  isPostgrestError,
} from "@/lib/db/errors";
import { listTeamMembers } from "@/lib/db/employees";
import { dateToMonthKey, monthKeyToDate } from "@/lib/utils/month";
import { reviewAverage } from "@/lib/utils/score";
import type {
  Review,
  ReviewRow,
  ReviewWithPeople,
  Score,
  TeamMemberSummary,
} from "@/lib/types";

const REVIEW_COLUMNS =
  "id, employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment, created_at, updated_at";

function rethrow(error: unknown, context: string): never {
  if (isPostgrestError(error)) {
    if (error.code === PG_UNDEFINED_TABLE) throw new SchemaMissingError();
    throw new DatabaseError(`${context}: ${error.message}`, error.code);
  }
  throw new DatabaseError(`${context}: unexpected error`);
}

/**
 * All reviews for one employee, newest month first.
 *
 * Scoped by `employee_id` at the query level — an employee page can only ever
 * read the signed-in demo employee's own rows.
 */
export async function listReviewsForEmployee(
  employeeId: string,
): Promise<Review[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("employee_id", employeeId)
    .order("review_month", { ascending: false });

  if (error) rethrow(error, "Failed to load reviews");
  return (data as ReviewRow[]).map(toReview);
}

/** Reviews for one employee joined with employee and manager names. */
export async function listReviewsWithPeople(
  employeeId: string,
): Promise<ReviewWithPeople[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .select(
      `${REVIEW_COLUMNS}, employee:employees!reviews_employee_id_fkey(full_name), manager:employees!reviews_manager_id_fkey(full_name)`,
    )
    .eq("employee_id", employeeId)
    .order("review_month", { ascending: false });

  if (error) rethrow(error, "Failed to load reviews");

  type JoinedRow = ReviewRow & {
    employee: { full_name: string } | { full_name: string }[] | null;
    manager: { full_name: string } | { full_name: string }[] | null;
  };

  const pickName = (
    value: { full_name: string } | { full_name: string }[] | null,
  ): string => {
    if (!value) return "Unknown";
    const first = Array.isArray(value) ? value[0] : value;
    return first?.full_name ?? "Unknown";
  };

  return (data as JoinedRow[]).map((row) => ({
    ...toReview(row),
    employeeName: pickName(row.employee),
    managerName: pickName(row.manager),
  }));
}

export async function getReviewForMonth(
  employeeId: string,
  monthKey: string,
): Promise<Review | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("employee_id", employeeId)
    .eq("review_month", monthKeyToDate(monthKey))
    .maybeSingle();

  if (error) rethrow(error, "Failed to check for an existing review");
  return data ? toReview(data as ReviewRow) : null;
}

export interface CreateReviewInput {
  employeeId: string;
  managerId: string;
  monthKey: string;
  outputQuality: Score;
  attendance: Score;
  teamwork: Score;
  comment: string;
}

/**
 * Inserts a review.
 *
 * Deliberately an INSERT rather than an UPSERT: a submitted review is a record
 * of what a manager said in a given month, so a duplicate is an error the UI
 * must surface, not something to silently overwrite. The unique index on
 * (employee_id, review_month) is the actual guarantee — the pre-check in the
 * API route is only there to produce a friendlier message.
 */
export async function createReview(
  input: CreateReviewInput,
): Promise<Review> {
  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .insert({
      employee_id: input.employeeId,
      manager_id: input.managerId,
      review_month: monthKeyToDate(input.monthKey),
      output_quality: input.outputQuality,
      attendance: input.attendance,
      teamwork: input.teamwork,
      comment: input.comment,
    })
    .select(REVIEW_COLUMNS)
    .single();

  if (error) {
    if (isPostgrestError(error) && error.code === PG_UNIQUE_VIOLATION) {
      throw new DuplicateReviewError(input.employeeId, input.monthKey);
    }
    rethrow(error, "Failed to save review");
  }

  return toReview(data as ReviewRow);
}

/**
 * Team overview for the manager dashboard.
 *
 * Two queries rather than N+1: one for the team, one for every review belonging
 * to that team, then grouped in memory.
 */
export async function getTeamSummary(
  managerId: string,
  currentMonth: string,
): Promise<TeamMemberSummary[]> {
  const team = await listTeamMembers(managerId);
  if (team.length === 0) return [];

  const { data, error } = await getSupabaseAdmin()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .in(
      "employee_id",
      team.map((member) => member.id),
    )
    .order("review_month", { ascending: false });

  if (error) rethrow(error, "Failed to load team reviews");

  const byEmployee = new Map<string, Review[]>();
  for (const row of data as ReviewRow[]) {
    const review = toReview(row);
    const bucket = byEmployee.get(review.employeeId);
    if (bucket) bucket.push(review);
    else byEmployee.set(review.employeeId, [review]);
  }

  return team.map((employee) => {
    const reviews = byEmployee.get(employee.id) ?? [];
    const latestReview = reviews[0] ?? null;

    return {
      employee,
      reviewCount: reviews.length,
      latestReview,
      latestAverage: latestReview ? reviewAverage(latestReview) : null,
      reviewedThisMonth: reviews.some(
        (review) => dateToMonthKey(review.reviewMonth) === currentMonth,
      ),
    };
  });
}
