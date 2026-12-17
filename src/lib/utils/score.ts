import type { Review, Score } from "@/lib/types";

/** Mean of the three dimensions for a single review. */
export function reviewAverage(review: Review): number {
  return (review.outputQuality + review.attendance + review.teamwork) / 3;
}

export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toFixed(1);
}

export type ScoreTone = "low" | "mid" | "high";

/** Buckets any 1–5 value into the three semantic colours. */
export function scoreTone(value: number): ScoreTone {
  if (value < 2.5) return "low";
  if (value < 3.5) return "mid";
  return "high";
}

export function isScore(value: unknown): value is Score {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  );
}

/**
 * Change in overall score between the two most recent reviews.
 * Reviews must be sorted newest-first. Returns null without a comparison point.
 */
export function overallTrend(reviewsNewestFirst: Review[]): number | null {
  if (reviewsNewestFirst.length < 2) return null;
  return (
    reviewAverage(reviewsNewestFirst[0]) - reviewAverage(reviewsNewestFirst[1])
  );
}
