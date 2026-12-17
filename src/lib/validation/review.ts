import { z } from "zod";
import { isMonthKey } from "@/lib/utils/month";

export const COMMENT_MIN = 20;
export const COMMENT_MAX = 1200;

const scoreSchema = z
  .number({ error: "Pick a score from 1 to 5." })
  .int("Scores must be whole numbers.")
  .min(1, "Scores must be between 1 and 5.")
  .max(5, "Scores must be between 1 and 5.");

/**
 * The contract for `POST /api/reviews`.
 *
 * The same schema is the single source of truth for the client-side form hints
 * and the server-side check, but the server runs it against the raw request
 * body regardless of what the client did.
 */
export const createReviewSchema = z.object({
  employeeId: z.uuid("Select a team member to review."),
  monthKey: z
    .string()
    .refine(isMonthKey, "Review month must be in YYYY-MM format."),
  outputQuality: scoreSchema,
  attendance: scoreSchema,
  teamwork: scoreSchema,
  comment: z
    .string()
    .trim()
    .min(COMMENT_MIN, `Write at least ${COMMENT_MIN} characters of feedback.`)
    .max(COMMENT_MAX, `Keep feedback under ${COMMENT_MAX} characters.`),
});

export type CreateReviewPayload = z.infer<typeof createReviewSchema>;

export const coachRequestSchema = z.object({
  employeeId: z.uuid(),
});

/** Field-keyed errors, ready to render next to each input. */
export type FieldErrors = Partial<Record<string, string[]>>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const flattened = z.flattenError(error);
  return flattened.fieldErrors as FieldErrors;
}
