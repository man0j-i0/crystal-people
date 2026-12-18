"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Clock,
  Lightbulb,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Target,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, EmptyState } from "@/components/ui/states";
import { Skeleton, LoadingLabel } from "@/components/ui/skeleton";
import type {
  CoachErrorCode,
  GrowthCoachInsight,
} from "@/lib/types";

type State =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "ready"; insight: GrowthCoachInsight; cached: boolean }
  | { phase: "empty"; message: string }
  | { phase: "error"; code: CoachErrorCode; message: string };

/**
 * Employee-facing copy for every failure the endpoint can return.
 *
 * The API's own messages name environment variables and HTTP conditions,
 * which is right for a developer reading a response body and wrong for an
 * employee reading their own review page. These say what happened and what
 * the person can do, without pretending the feature worked. The operational
 * detail stays in the server logs, the README and the About page.
 */
const ERROR_COPY: Record<
  CoachErrorCode,
  { title: string; body: string; retryable: boolean }
> = {
  not_configured: {
    title: "Coaching summary unavailable",
    body: "This demo is running without the AI service connected, so there is no summary to show. Your reviews below are unaffected.",
    retryable: false,
  },
  rate_limited: {
    title: "Too many requests just now",
    body: "The coaching service is busy. Wait a minute and try again.",
    retryable: true,
  },
  invalid_response: {
    title: "Couldn't produce a usable summary",
    body: "The coaching service returned something we couldn't read, so nothing is shown rather than something unreliable. Try again.",
    retryable: true,
  },
  upstream_error: {
    title: "Coaching summary unavailable",
    body: "The coaching service didn't respond. This doesn't affect your reviews — try again shortly.",
    retryable: true,
  },
  unauthorized: {
    title: "Not available for this account",
    body: "You can only see coaching insights for your own reviews.",
    retryable: false,
  },
  bad_request: {
    title: "Coaching summary unavailable",
    body: "We couldn't request a summary for this account. Try reloading the page.",
    retryable: true,
  },
  no_history: {
    title: "Nothing to analyse yet",
    body: "There are no reviews on record yet, so there is nothing for the coach to read.",
    retryable: false,
  },
};

function copyFor(code: CoachErrorCode) {
  return ERROR_COPY[code] ?? ERROR_COPY.upstream_error;
}

function BulletList({
  icon,
  title,
  items,
  tone,
  emptyNote,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  tone: "high" | "mid" | "brand";
  emptyNote?: string;
}) {
  const tones = {
    high: "bg-score-high-bg text-score-high ring-score-high/20",
    mid: "bg-score-mid-bg text-score-mid ring-score-mid/20",
    brand: "bg-brand-50 text-brand-700 ring-brand-200",
  } as const;

  if (items.length === 0 && !emptyNote) return null;

  return (
    <section className="space-y-2.5">
      <h3 className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-500">
        <span
          className={`flex size-5 items-center justify-center rounded-md ring-1 ring-inset ${tones[tone]}`}
        >
          {icon}
        </span>
        {title}
      </h3>
      {items.length > 0 ? (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li
              key={item}
              className="flex gap-2 text-[13.5px] leading-6 text-ink-700"
            >
              <span className="mt-[9px] size-1 shrink-0 rounded-full bg-ink-400" aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] leading-5 text-ink-400">{emptyNote}</p>
      )}
    </section>
  );
}

function CoachSkeleton() {
  return (
    <div className="space-y-5">
      <LoadingLabel>Generating growth insights</LoadingLabel>
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-[92%]" />
        <Skeleton className="h-3.5 w-3/5" />
      </div>
      {[0, 1, 2].map((group) => (
        <div key={group} className="space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-3.5 w-[88%]" />
          <Skeleton className="h-3.5 w-3/4" />
        </div>
      ))}
    </div>
  );
}

/**
 * AI Growth Coach panel.
 *
 * Calls `POST /api/coach`, which holds the API key, reads the employee's real
 * review history from the database and validates the model's JSON before it
 * gets here. This component only renders states — it never talks to Gemini.
 */
export function GrowthCoachPanel({
  employeeId,
  firstName,
  historyFingerprint,
}: {
  employeeId: string;
  firstName: string;
  /** Changes when a new review lands, which re-runs the analysis. */
  historyFingerprint: string;
}) {
  const [state, setState] = useState<State>({ phase: "idle" });
  const requestedFor = useRef<string | null>(null);

  const generate = useCallback(async () => {
    setState({ phase: "loading" });

    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });

      const body: {
        insight?: GrowthCoachInsight;
        cached?: boolean;
        error?: { code?: CoachErrorCode; message?: string };
      } = await response.json().catch(() => ({}));

      if (body.error) {
        const code = body.error.code ?? "upstream_error";
        const message =
          body.error.message ?? "The Growth Coach could not run right now.";
        setState(
          code === "no_history"
            ? { phase: "empty", message }
            : { phase: "error", code, message },
        );
        return;
      }

      if (!response.ok || !body.insight) {
        setState({
          phase: "error",
          code: "upstream_error",
          message: "The Growth Coach could not run right now.",
        });
        return;
      }

      setState({
        phase: "ready",
        insight: body.insight,
        cached: Boolean(body.cached),
      });
    } catch {
      setState({
        phase: "error",
        code: "upstream_error",
        message:
          "Could not reach the server. Check your connection and try again.",
      });
    }
  }, [employeeId]);

  // Run once per employee + history version; a resubmitted review re-runs it.
  useEffect(() => {
    const key = `${employeeId}:${historyFingerprint}`;
    if (requestedFor.current === key) return;
    requestedFor.current = key;
    void generate();
  }, [employeeId, historyFingerprint, generate]);

  return (
    <Card>
      <CardHeader
        actions={
          state.phase === "ready" ||
          (state.phase === "error" && copyFor(state.code).retryable) ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void generate()}
            >
              <RefreshCw className="size-3.5" aria-hidden />
              {state.phase === "error" ? "Try again" : "Regenerate"}
            </Button>
          ) : null
        }
      >
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-brand-600" aria-hidden />
          AI Growth Coach
        </CardTitle>
        <CardDescription>
          {state.phase === "ready"
            ? `Generated from ${state.insight.monthsAnalysed} ${
                state.insight.monthsAnalysed === 1 ? "review" : "months"
              } of ${firstName}'s own review history.`
            : `A plain-language read of ${firstName}'s review history — drawn only from what the manager wrote.`}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {state.phase === "loading" || state.phase === "idle" ? (
          <CoachSkeleton />
        ) : null}

        {state.phase === "empty" ? (
          <EmptyState
            icon={<Sparkles className="size-5" aria-hidden />}
            title="Nothing to coach on yet"
            description={state.message}
            className="py-8"
          />
        ) : null}

        {state.phase === "error" ? (
          <Alert
            tone={
              state.code === "not_configured"
                ? "info"
                : state.code === "rate_limited"
                  ? "warning"
                  : "error"
            }
            title={copyFor(state.code).title}
          >
            <p>{copyFor(state.code).body}</p>
          </Alert>
        ) : null}

        {state.phase === "ready" ? (
          <div className="animate-rise space-y-6">
            <p className="text-[14px] leading-6 text-ink-900">
              {state.insight.summary}
            </p>

            <BulletList
              icon={<TrendingUp className="size-3" aria-hidden />}
              title="What has improved"
              items={state.insight.improvements}
              tone="high"
              emptyNote="No clear improvement trend across the months reviewed so far."
            />

            <BulletList
              icon={<Target className="size-3" aria-hidden />}
              title="Recurring development areas"
              items={state.insight.developmentAreas}
              tone="mid"
              emptyNote="No theme recurs across multiple months."
            />

            <BulletList
              icon={<Lightbulb className="size-3" aria-hidden />}
              title="Try this next month"
              items={state.insight.suggestions}
              tone="brand"
            />

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-3 text-[11px] leading-5 text-ink-400">
              <span className="flex items-center gap-1">
                <Clock className="size-3" aria-hidden />
                {state.cached ? "Cached result" : "Generated just now"}
              </span>
              <span className="flex items-center gap-1">
                <ArrowUpRight className="size-3" aria-hidden />
                AI-generated guidance. It cannot change scores and does not make
                employment decisions — your manager&apos;s written review is the
                record.
              </span>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
