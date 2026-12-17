/** Postgres error codes the data layer translates into domain errors. */
export const PG_UNIQUE_VIOLATION = "23505";
export const PG_CHECK_VIOLATION = "23514";
export const PG_FK_VIOLATION = "23503";
export const PG_UNDEFINED_TABLE = "42P01";

export class DuplicateReviewError extends Error {
  constructor(
    readonly employeeId: string,
    readonly monthKey: string,
  ) {
    super(`A review already exists for this employee in ${monthKey}.`);
    this.name = "DuplicateReviewError";
  }
}

export class SchemaMissingError extends Error {
  constructor() {
    super(
      "The Crystal People tables were not found. Run supabase/schema.sql and supabase/seed.sql in the Supabase SQL editor.",
    );
    this.name = "SchemaMissingError";
  }
}

export class DatabaseError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "DatabaseError";
  }
}

interface PostgrestLikeError {
  message: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
}

/** Narrows the untyped error shape returned by postgrest-js. */
export function isPostgrestError(value: unknown): value is PostgrestLikeError {
  return (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof (value as { message: unknown }).message === "string"
  );
}
