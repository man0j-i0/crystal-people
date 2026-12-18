import test, { describe, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";

import { generateGrowthInsight, buildPrompt } from "@/lib/ai/growth-coach";
import { CoachError } from "@/lib/ai/errors";
import type { Review } from "@/lib/types";

/**
 * Response handling, with the provider stubbed at the HTTP boundary.
 *
 * The point of these is the contract the UI depends on: a usable insight or a
 * typed error, never a half-parsed object and never invented content.
 */

const realFetch = globalThis.fetch;
const realKey = process.env.GEMINI_API_KEY;

function review(month: string, over: Partial<Review> = {}): Review {
  return {
    id: `id-${month}`,
    employeeId: "20000000-0000-4000-8000-000000000003",
    managerId: "10000000-0000-4000-8000-000000000001",
    reviewMonth: `${month}-01`,
    outputQuality: 4,
    attendance: 2,
    teamwork: 4,
    comment: "Good technical output. Missed four standups without notice.",
    createdAt: `${month}-05T09:00:00Z`,
    updatedAt: `${month}-05T09:00:00Z`,
    ...over,
  } as Review;
}

const GOOD = {
  summary:
    "Your technical work is consistently strong, and attendance is the recurring issue across the period.",
  improvements: ["You began flagging late starts in the team channel."],
  developmentAreas: ["Unplanned absences recur across several months."],
  suggestions: ["Message the channel as soon as you know you will be late.", "Attend every sprint planning session."],
};

let lastBody: Record<string, unknown> | null = null;
let callCount = 0;

function stubModel(payload: unknown, status = 200) {
  callCount = 0;
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    callCount += 1;
    lastBody = JSON.parse(String(init.body));
    const text = typeof payload === "string" ? payload : JSON.stringify(payload);
    return new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }),
      { status },
    );
  }) as typeof fetch;
}

beforeEach(() => {
  process.env.GEMINI_API_KEY = "test-key-not-a-real-credential";
});
afterEach(() => {
  globalThis.fetch = realFetch;
  if (realKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = realKey;
});

describe("generateGrowthInsight", () => {
  test("no history: throws no_history and never calls the provider", async () => {
    stubModel(GOOD);
    await assert.rejects(
      () => generateGrowthInsight({ employeeName: "Noah", jobTitle: "SE I", reviews: [] }),
      (e: unknown) => e instanceof CoachError && e.code === "no_history",
    );
    assert.equal(callCount, 0, "the provider must not be called with no history");
  });

  test("valid response is returned with monthsAnalysed from the real row count", async () => {
    stubModel(GOOD);
    const out = await generateGrowthInsight({
      employeeName: "Marcus Hale",
      jobTitle: "Software Engineer I",
      reviews: [review("2026-11"), review("2026-10"), review("2026-09")],
    });
    assert.equal(out.monthsAnalysed, 3);
    assert.equal(out.summary, GOOD.summary);
    assert.deepEqual(out.suggestions, GOOD.suggestions);
    assert.ok(Date.parse(out.generatedAt) > 0);
  });

  test("malformed JSON -> invalid_response", async () => {
    stubModel("{not json at all");
    await assert.rejects(
      () => generateGrowthInsight({ employeeName: "M", jobTitle: "SE", reviews: [review("2026-11")] }),
      (e: unknown) => e instanceof CoachError && e.code === "invalid_response",
    );
  });

  test("missing required field -> invalid_response", async () => {
    const { suggestions, ...withoutSuggestions } = GOOD;
    void suggestions;
    stubModel(withoutSuggestions);
    await assert.rejects(
      () => generateGrowthInsight({ employeeName: "M", jobTitle: "SE", reviews: [review("2026-11")] }),
      (e: unknown) => e instanceof CoachError && e.code === "invalid_response",
    );
  });

  test("a model that tries to return a score is rejected by the schema", async () => {
    stubModel({ ...GOOD, summary: 5 });
    await assert.rejects(
      () => generateGrowthInsight({ employeeName: "M", jobTitle: "SE", reviews: [review("2026-11")] }),
      (e: unknown) => e instanceof CoachError && e.code === "invalid_response",
    );
  });

  test("over-long bullets are rejected rather than truncated into nonsense", async () => {
    stubModel({ ...GOOD, developmentAreas: ["x".repeat(500)] });
    await assert.rejects(
      () => generateGrowthInsight({ employeeName: "M", jobTitle: "SE", reviews: [review("2026-11")] }),
      (e: unknown) => e instanceof CoachError && e.code === "invalid_response",
    );
  });

  test("more than three suggestions are capped at three", async () => {
    stubModel({ ...GOOD, suggestions: ["one", "two", "three", "four"] });
    const out = await generateGrowthInsight({
      employeeName: "M", jobTitle: "SE", reviews: [review("2026-11")],
    });
    assert.equal(out.suggestions.length, 3);
  });

  test("the prompt carries only real review rows, oldest first", async () => {
    stubModel(GOOD);
    await generateGrowthInsight({
      employeeName: "Marcus Hale",
      jobTitle: "Software Engineer I",
      reviews: [
        review("2026-11", { comment: "November comment." }),
        review("2026-09", { comment: "September comment." }),
      ],
    });
    const prompt = String(
      (lastBody!.contents as Array<{ parts: Array<{ text: string }> }>)[0].parts[0].text,
    );
    assert.ok(prompt.indexOf("September comment.") < prompt.indexOf("November comment."),
      "history must read oldest first");
    assert.match(prompt, /Months of review history provided: 2/);
    assert.ok(!/October/.test(prompt), "a month with no row must not appear");
  });

  test("the response schema contains no score field, so a score cannot be returned", async () => {
    stubModel(GOOD);
    await generateGrowthInsight({ employeeName: "M", jobTitle: "SE", reviews: [review("2026-11")] });
    const schema = JSON.stringify(
      (lastBody!.generationConfig as { responseSchema: unknown }).responseSchema,
    );
    for (const banned of ["score", "outputQuality", "attendance", "teamwork", "rating"]) {
      assert.ok(!schema.includes(banned), `schema must not expose "${banned}"`);
    }
  });

  test("the system instruction forbids invention and employment decisions", async () => {
    stubModel(GOOD);
    await generateGrowthInsight({ employeeName: "M", jobTitle: "SE", reviews: [review("2026-11")] });
    const sys = String(
      (lastBody!.systemInstruction as { parts: Array<{ text: string }> }).parts[0].text,
    );
    assert.match(sys, /Never invent/i);
    assert.match(sys, /promotion|compensation|termination/i);
  });
});

describe("buildPrompt", () => {
  test("quotes in a manager comment cannot break out of the quoted block", () => {
    const prompt = buildPrompt("M", "SE", [
      review("2026-11", { comment: 'He said "ship it" and then ignored review.' }),
    ]);
    const line = prompt
      .split("\n")
      .find((l) => l.startsWith("Manager's written comment:"))!;
    const inner = line.slice('Manager\'s written comment: "'.length, -1);
    assert.ok(!inner.includes('"'), `inner double quotes must be neutralised: ${inner}`);
    assert.match(inner, /'ship it'/);
  });
});
