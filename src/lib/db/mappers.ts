import type {
  EmployeeRow,
  Person,
  Review,
  ReviewRow,
  Score,
} from "@/lib/types";

export function toPerson(row: EmployeeRow): Person {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    jobTitle: row.job_title,
    department: row.department,
    managerId: row.manager_id,
  };
}

/**
 * Clamps a database integer into the `Score` union.
 *
 * The CHECK constraints already guarantee 1–5, so this only exists to turn a
 * `number` into the narrower type without an unchecked cast.
 */
function toScore(value: number): Score {
  const rounded = Math.round(value);
  const clamped = Math.min(5, Math.max(1, rounded));
  return clamped as Score;
}

export function toReview(row: ReviewRow): Review {
  return {
    id: row.id,
    employeeId: row.employee_id,
    managerId: row.manager_id,
    reviewMonth: row.review_month.slice(0, 10),
    outputQuality: toScore(row.output_quality),
    attendance: toScore(row.attendance),
    teamwork: toScore(row.teamwork),
    comment: row.comment,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
