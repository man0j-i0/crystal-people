import test, { describe, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";

import { generateJson } from "@/lib/ai/gemini";
import { CoachError } from "@/lib/ai/errors";

/**
 * Provider failure mapping.
 *
 * Every case here stubs global fetch, so the suite never calls Gemini and
 * never spends quota. What is under test is the translation from an HTTP
 * outcome to a stable CoachError code, because that code is what decides the
 * message the employee reads and whether a retry button is offered.
 */

const realFetch = globalThis.fetch;
const realKey = process.env.GEMINI_API_KEY;

const ARGS = {
  systemInstruction: "sys",
  prompt: "prompt",
  responseSchema: { type: "OBJECT" as const },
};

function stub(impl: () => Promise<Response> | never) {
  globalThis.fetch = impl as typeof fetch;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

beforeEach(() => {
  process.env.GEMINI_API_KEY = "test-key-not-a-real-credential";
});
afterEach(() => {
  globalThis.fetch = realFetch;
  if (realKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = realKey;
  delete process.env.GEMINI_MODEL;
});

async function codeOf(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
    return "<no error thrown>";
  } catch (e) {
    assert.ok(e instanceof CoachError, `expected CoachError, got ${e}`);
    return e.code;
  }
}

describe("generateJson failure mapping", () => {
  test("missing API key -> not_configured", async () => {
    delete process.env.GEMINI_API_KEY;
    assert.equal(await codeOf(() => generateJson(ARGS)), "not_configured");
  });

  test("404 unknown or gated model -> not_configured, not a retryable error", async () => {
    stub(async () =>
      json(404, {
        error: {
          code: 404,
          message: "This model models/gemini-2.5-flash is no longer available to new users.",
          status: "NOT_FOUND",
        },
      }),
    );
    assert.equal(await codeOf(() => generateJson(ARGS)), "not_configured");
  });

  test("404 message names the configured model so the fix is obvious", async () => {
    process.env.GEMINI_MODEL = "some-retired-model";
    stub(async () => json(404, { error: { message: "gone" } }));
    try {
      await generateJson(ARGS);
      assert.fail("expected a throw");
    } catch (e) {
      assert.ok(e instanceof CoachError);
      assert.match(e.message, /some-retired-model/);
      assert.match(e.message, /GEMINI_MODEL/);
    }
  });

  test("429 -> rate_limited", async () => {
    stub(async () => json(429, { error: { message: "quota" } }));
    assert.equal(await codeOf(() => generateJson(ARGS)), "rate_limited");
  });

  for (const status of [400, 403]) {
    test(`${status} -> not_configured`, async () => {
      stub(async () => json(status, { error: { message: "bad key" } }));
      assert.equal(await codeOf(() => generateJson(ARGS)), "not_configured");
    });
  }

  for (const status of [500, 502]) {
    test(`${status} -> upstream_error, no retry`, async () => {
      let calls = 0;
      stub(async () => { calls += 1; return json(status, { error: { message: "boom" } }); });
      assert.equal(await codeOf(() => generateJson(ARGS)), "upstream_error");
      assert.equal(calls, 1, "only 503 is retried");
    });
  }

  test("503 is retried once and succeeds if the second call does", async () => {
    let calls = 0;
    stub(async () => {
      calls += 1;
      return calls === 1
        ? json(503, { error: { message: "high demand" } })
        : json(200, { candidates: [{ content: { parts: [{ text: '{"ok":1}' }] } }] });
    });
    assert.equal(await generateJson(ARGS), '{"ok":1}');
    assert.equal(calls, 2);
  });

  test("a sustained 503 fails after exactly one retry", async () => {
    let calls = 0;
    stub(async () => { calls += 1; return json(503, { error: { message: "high demand" } }); });
    assert.equal(await codeOf(() => generateJson(ARGS)), "upstream_error");
    assert.equal(calls, 2, "must not retry more than once");
  });

  test("network failure -> upstream_error", async () => {
    stub(() => {
      throw new TypeError("fetch failed");
    });
    assert.equal(await codeOf(() => generateJson(ARGS)), "upstream_error");
  });

  test("timeout -> upstream_error", async () => {
    stub(() => {
      const e = new Error("timed out");
      e.name = "TimeoutError";
      throw e;
    });
    assert.equal(await codeOf(() => generateJson(ARGS)), "upstream_error");
  });

  test("non-JSON body -> invalid_response", async () => {
    stub(async () => new Response("<html>gateway</html>", { status: 200 }));
    assert.equal(await codeOf(() => generateJson(ARGS)), "invalid_response");
  });

  test("safety block -> invalid_response", async () => {
    stub(async () => json(200, { promptFeedback: { blockReason: "SAFETY" } }));
    assert.equal(await codeOf(() => generateJson(ARGS)), "invalid_response");
  });

  test("empty candidate -> invalid_response", async () => {
    stub(async () => json(200, { candidates: [{ content: { parts: [] } }] }));
    assert.equal(await codeOf(() => generateJson(ARGS)), "invalid_response");
  });

  test("truncated output -> invalid_response", async () => {
    stub(async () =>
      json(200, { candidates: [{ content: { parts: [] }, finishReason: "MAX_TOKENS" }] }),
    );
    assert.equal(await codeOf(() => generateJson(ARGS)), "invalid_response");
  });

  test("success returns the candidate text verbatim", async () => {
    stub(async () =>
      json(200, { candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }),
    );
    assert.equal(await generateJson(ARGS), '{"ok":true}');
  });

  test("the API key travels in a header, never in the URL", async () => {
    let seenUrl = "";
    let seenHeaders: Record<string, string> = {};
    stub(async (...args: unknown[]) => {
      const [url, init] = args as [string, RequestInit];
      seenUrl = String(url);
      seenHeaders = init.headers as Record<string, string>;
      return json(200, { candidates: [{ content: { parts: [{ text: "{}" }] } }] });
    });
    await generateJson(ARGS);
    assert.ok(!seenUrl.includes("test-key-not-a-real-credential"), "key leaked into the URL");
    assert.equal(seenHeaders["x-goog-api-key"], "test-key-not-a-real-credential");
  });
});
