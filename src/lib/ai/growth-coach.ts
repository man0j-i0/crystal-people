import "server-only";

import { z } from "zod";
import { CoachError } from "@/lib/ai/errors";
import { generateJson, type GeminiResponseSchema } from "@/lib/ai/gemini";
import { DIMENSION_LABELS, type GrowthCoachInsight, type Review } from "@/lib/types";
import { dateToMonthKey, formatMonthLong } from "@/lib/utils/month";
import { reviewAverage } from "@/lib/utils/score";

/**
 * AI Growth Coach.
 *
 * Boundaries, enforced here rather than merely requested in the prompt:
 *   • The model only ever sees review rows that already exist in the database.
 *   • The response schema has no score fields, so the model structurally
 *     cannot change a score.
 *   • Output is parsed and validated before it reaches the UI; anything that
 *     does not match the schema is rejected rather than shown.
 *   • With no review history the model is never called at all.
 */

const SYSTEM_INSTRUCTION = `You are a performance development coach inside an internal HR tool.

You will be given the complete monthly review history that a manager has already written about one employee. Your job is to help that employee understand their own feedback.

Hard rules:
- Use ONLY the review data provided. Never invent projects, dates, incidents, metrics, scores or quotes that are not in the data.
- If the data is thin, say so plainly instead of filling the gap with assumptions.
- Never propose, imply or recommend a change to any score, and never comment on promotion, compensation, performance improvement plans, termination or any other employment decision.
- Refer to concrete behaviour described in the manager's comments rather than restating the numbers.
- Address the employee directly as "you". Be specific, warm and practical. No corporate filler.
- Keep the summary to 2-3 sentences. Keep every bullet to one sentence.
- If there is no evidence of improvement across the period, return an empty improvements list rather than inventing one.`;

const RESPONSE_SCHEMA: GeminiResponseSchema = {
  type: "OBJECT",
  properties: {
    summary: {
      type: "STRING",
      description:
        "2-3 sentence plain-language summary of this person's performance across the reviewed period.",
    },
    improvements: {
      type: "ARRAY",
      description:
        "Specific, evidenced improvements observed over time. Empty if the data shows none.",
      items: { type: "STRING" },
      maxItems: 4,
    },
    developmentAreas: {
      type: "ARRAY",
      description: "Themes that recur across multiple months and still need work.",
      items: { type: "STRING" },
      maxItems: 4,
    },
    suggestions: {
      type: "ARRAY",
      description: "2-3 concrete actions the employee can take next month.",
      items: { type: "STRING" },
      minItems: 2,
      maxItems: 3,
    },
  },
  required: ["summary", "improvements", "developmentAreas", "suggestions"],
  propertyOrdering: ["summary", "improvements", "developmentAreas", "suggestions"],
};

const bullet = z.string().trim().min(3).max(400);

/** Shape the model is contractually required to return. */
const insightSchema = z.object({
  summary: z.string().trim().min(20).max(900),
  improvements: z.array(bullet).max(4),
  developmentAreas: z.array(bullet).max(4),
  suggestions: z.array(bullet).min(1).max(4),
});

/**
 * Renders the review history as compact, unambiguous text.
 *
 * Oldest first so the model reads the history as a timeline.
 */
export function buildPrompt(
  employeeName: string,
  jobTitle: string,
  reviewsNewestFirst: Review[],
): string {
  const chronological = [...reviewsNewestFirst].reverse();

  const months = chronological
    .map((review) => {
      const month = formatMonthLong(dateToMonthKey(review.reviewMonth));
      return [
        `## ${month}`,
        `${DIMENSION_LABELS.outputQuality}: ${review.outputQuality}/5`,
        `${DIMENSION_LABELS.attendance}: ${review.attendance}/5`,
        `${DIMENSION_LABELS.teamwork}: ${review.teamwork}/5`,
        `Overall: ${reviewAverage(review).toFixed(1)}/5`,
        `Manager's written comment: "${review.comment.replace(/"/g, "'")}"`,
      ].join("\n");
    })
    .join("\n\n");

  return [
    `Employee: ${employeeName}`,
    `Role: ${jobTitle}`,
    `Months of review history provided: ${chronological.length}`,
    "",
    "Every review below was written by this person's manager and is the only information you have.",
    "",
    months,
    "",
    "Produce the growth coaching JSON for this employee.",
  ].join("\n");
}

export interface GenerateInsightInput {
  employeeName: string;
  jobTitle: string;
  reviews: Review[]; // newest first
}

export async function generateGrowthInsight({
  employeeName,
  jobTitle,
  reviews,
}: GenerateInsightInput): Promise<GrowthCoachInsight> {
  if (reviews.length === 0) {
    throw new CoachError(
      "no_history",
      "There are no reviews to analyse yet.",
      200,
    );
  }

  const text = await generateJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    prompt: buildPrompt(employeeName, jobTitle, reviews),
    responseSchema: RESPONSE_SCHEMA,
  });

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    throw new CoachError(
      "invalid_response",
      "The AI returned something that was not valid JSON.",
    );
  }

  const result = insightSchema.safeParse(parsedJson);
  if (!result.success) {
    throw new CoachError(
      "invalid_response",
      "The AI response did not match the expected format.",
    );
  }

  return {
    summary: result.data.summary,
    improvements: result.data.improvements,
    developmentAreas: result.data.developmentAreas,
    suggestions: result.data.suggestions.slice(0, 3),
    monthsAnalysed: reviews.length,
    generatedAt: new Date().toISOString(),
  };
}
