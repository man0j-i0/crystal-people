/**
 * Shared domain types for Crystal People.
 *
 * `Row*` types mirror the Postgres tables exactly (snake_case) and are used by
 * the data-access layer. Everything above that layer works with the camelCase
 * domain types so UI components never depend on database column naming.
 */

export type Role = "manager" | "employee";

/** The three dimensions every monthly review scores. */
export const SCORE_DIMENSIONS = [
  "outputQuality",
  "attendance",
  "teamwork",
] as const;

export type ScoreDimension = (typeof SCORE_DIMENSIONS)[number];

export const DIMENSION_LABELS: Record<ScoreDimension, string> = {
  outputQuality: "Output Quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
};

export const DIMENSION_HELP: Record<ScoreDimension, string> = {
  outputQuality: "Craft, accuracy and reliability of delivered work",
  attendance: "Presence, punctuality and dependability of availability",
  teamwork: "Collaboration, communication and support of peers",
};

/** Valid score values, 1–5 inclusive. */
export type Score = 1 | 2 | 3 | 4 | 5;

export const SCORE_VALUES: readonly Score[] = [1, 2, 3, 4, 5];

export const SCORE_LABELS: Record<Score, string> = {
  1: "Needs urgent support",
  2: "Below expectations",
  3: "Meets expectations",
  4: "Exceeds expectations",
  5: "Outstanding",
};

// ---------------------------------------------------------------------------
// Database rows
// ---------------------------------------------------------------------------

export interface EmployeeRow {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  job_title: string;
  department: string;
  manager_id: string | null;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  employee_id: string;
  manager_id: string;
  review_month: string; // 'YYYY-MM-DD', always the first of the month
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

// ---------------------------------------------------------------------------
// Domain models
// ---------------------------------------------------------------------------

export interface Person {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  jobTitle: string;
  department: string;
  managerId: string | null;
}

export interface Review {
  id: string;
  employeeId: string;
  managerId: string;
  /** First day of the reviewed month, as 'YYYY-MM-01'. */
  reviewMonth: string;
  outputQuality: Score;
  attendance: Score;
  teamwork: Score;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

/** A review joined with the names needed to render it. */
export interface ReviewWithPeople extends Review {
  employeeName: string;
  managerName: string;
}

/** Row shape backing the manager's team overview table. */
export interface TeamMemberSummary {
  employee: Person;
  reviewCount: number;
  latestReview: Review | null;
  /** Average of the three dimensions on the latest review, or null. */
  latestAverage: number | null;
  /** True when a review already exists for the month currently being reviewed. */
  reviewedThisMonth: boolean;
}

// ---------------------------------------------------------------------------
// AI Growth Coach
// ---------------------------------------------------------------------------

export interface GrowthCoachInsight {
  summary: string;
  improvements: string[];
  developmentAreas: string[];
  suggestions: string[];
  /** Months of data the model was given, so the UI can be honest about scope. */
  monthsAnalysed: number;
  generatedAt: string;
}

export type CoachErrorCode =
  | "no_history"
  | "not_configured"
  | "rate_limited"
  | "invalid_response"
  | "upstream_error"
  | "unauthorized"
  | "bad_request";

export interface CoachErrorBody {
  error: {
    code: CoachErrorCode;
    message: string;
  };
}
