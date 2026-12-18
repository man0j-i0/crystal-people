"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

import { RatingControl, ScaleLegend } from "@/components/manager/rating-control";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/states";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScorePill } from "@/components/ui/score";
import { COMMENT_MAX, COMMENT_MIN } from "@/lib/validation/review";
import { formatMonthLong } from "@/lib/utils/month";
import { DIMENSION_HELP, DIMENSION_LABELS, type Score } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

interface FieldState {
  outputQuality: Score | null;
  attendance: Score | null;
  teamwork: Score | null;
  comment: string;
}

type Errors = Partial<Record<keyof FieldState | "form", string>>;

const EMPTY: FieldState = {
  outputQuality: null,
  attendance: null,
  teamwork: null,
  comment: "",
};

/**
 * Monthly review form.
 *
 * Client-side validation here is purely for fast feedback; `POST /api/reviews`
 * re-validates the same rules and owns the duplicate check, and any error it
 * returns is rendered verbatim.
 */
export function ReviewForm({
  employeeId,
  employeeName,
  monthKey,
  reviewedMonths,
}: {
  employeeId: string;
  employeeName: string;
  monthKey: string;
  /** Months that already have a review, used for the footer hint. */
  reviewedMonths: string[];
}) {
  const router = useRouter();
  const [fields, setFields] = useState<FieldState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  const reviewed = useMemo(() => new Set(reviewedMonths), [reviewedMonths]);
  const trimmedLength = fields.comment.trim().length;
  const disabled = status === "saving" || status === "saved";

  const update = <K extends keyof FieldState>(key: K, value: FieldState[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (fields.outputQuality === null) next.outputQuality = "Pick a score from 1 to 5.";
    if (fields.attendance === null) next.attendance = "Pick a score from 1 to 5.";
    if (fields.teamwork === null) next.teamwork = "Pick a score from 1 to 5.";
    if (trimmedLength < COMMENT_MIN) {
      next.comment = `Write at least ${COMMENT_MIN} characters of feedback (${trimmedLength} so far).`;
    } else if (trimmedLength > COMMENT_MAX) {
      next.comment = `Keep feedback under ${COMMENT_MAX} characters.`;
    }
    return next;
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const found = validate();
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setStatus("saving");
    setErrors({});

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          employeeId,
          monthKey,
          outputQuality: fields.outputQuality,
          attendance: fields.attendance,
          teamwork: fields.teamwork,
          comment: fields.comment.trim(),
        }),
      });

      if (!response.ok) {
        const body: {
          error?: { message?: string; fields?: Record<string, string[]> };
        } = await response.json().catch(() => ({}));

        const serverFields = body.error?.fields ?? {};
        const mapped: Errors = {
          form: body.error?.message ?? "The review could not be saved.",
        };
        for (const [key, messages] of Object.entries(serverFields)) {
          if (key in EMPTY && messages?.[0]) {
            mapped[key as keyof FieldState] = messages[0];
          }
        }

        setErrors(mapped);
        setStatus("idle");
        return;
      }

      setStatus("saved");
      router.refresh();
    } catch {
      setErrors({
        form: "Could not reach the server. Check your connection and try again.",
      });
      setStatus("idle");
    }
  };

  if (status === "saved") {
    return (
      <Card>
        <CardContent className="animate-rise space-y-4 py-8 text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-score-high-bg text-score-high ring-1 ring-inset ring-score-high/25">
            <CheckCircle2 className="size-5" aria-hidden />
          </span>
          <div className="space-y-1">
            <p className="text-[15px] font-semibold text-ink-900">
              Review submitted
            </p>
            <p className="text-[13px] leading-5 text-ink-500">
              {employeeName}&apos;s {formatMonthLong(monthKey)} review is saved.
              They can see it on their own dashboard now.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <ScorePill
              value={
                ((fields.outputQuality ?? 0) +
                  (fields.attendance ?? 0) +
                  (fields.teamwork ?? 0)) /
                3
              }
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => router.push("/manager")}>
              Back to team overview
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFields(EMPTY);
                setStatus("idle");
              }}
            >
              Write another month
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card as="div">
      <CardHeader>
        <CardTitle>Score {formatMonthLong(monthKey)}</CardTitle>
        <CardDescription>
          Rate each dimension from 1 to 5, then leave one honest paragraph of
          feedback. Submitted reviews are visible to {employeeName}.
        </CardDescription>
      </CardHeader>

      <form onSubmit={onSubmit} noValidate>
        <CardContent className="space-y-6">
          {errors.form ? (
            <Alert title="Review not submitted">{errors.form}</Alert>
          ) : null}

          <div className="space-y-3">
            <ScaleLegend />
            <RatingControl
              name="outputQuality"
              label={DIMENSION_LABELS.outputQuality}
              help={DIMENSION_HELP.outputQuality}
              value={fields.outputQuality}
              onChange={(value) => update("outputQuality", value)}
              error={errors.outputQuality}
              disabled={disabled}
            />
            <RatingControl
              name="attendance"
              label={DIMENSION_LABELS.attendance}
              help={DIMENSION_HELP.attendance}
              value={fields.attendance}
              onChange={(value) => update("attendance", value)}
              error={errors.attendance}
              disabled={disabled}
            />
            <RatingControl
              name="teamwork"
              label={DIMENSION_LABELS.teamwork}
              help={DIMENSION_HELP.teamwork}
              value={fields.teamwork}
              onChange={(value) => update("teamwork", value)}
              error={errors.teamwork}
              disabled={disabled}
            />
          </div>

          <div className="space-y-2 border-t border-line pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <label
                htmlFor="comment"
                className="text-[13px] font-semibold text-ink-900"
              >
                Manager feedback
              </label>
              <span
                className={cn(
                  "text-[12px] tabular-nums",
                  trimmedLength > COMMENT_MAX
                    ? "font-medium text-score-low"
                    : "text-ink-400",
                )}
              >
                {trimmedLength} / {COMMENT_MAX}
              </span>
            </div>
            <textarea
              id="comment"
              name="comment"
              rows={6}
              disabled={disabled}
              value={fields.comment}
              onChange={(event) => update("comment", event.target.value)}
              aria-invalid={errors.comment ? true : undefined}
              aria-describedby={errors.comment ? "comment-error" : "comment-help"}
              placeholder={`What did ${
                employeeName.split(" ")[0]
              } actually do this month? Be specific — name the work, the behaviour you saw, and the one thing you want to see next month.`}
              className={cn(
                "w-full resize-y rounded-lg border bg-surface px-3.5 py-3 text-[14px] leading-6 text-ink-900 transition-colors placeholder:text-ink-400",
                "disabled:cursor-not-allowed disabled:bg-surface-muted",
                errors.comment
                  ? "border-score-low/60 focus:border-score-low"
                  : "border-line hover:border-line-strong focus:border-brand-600",
              )}
            />
            {errors.comment ? (
              <p
                id="comment-error"
                className="text-[12px] font-medium text-score-low"
              >
                {errors.comment}
              </p>
            ) : (
              <p id="comment-help" className="text-[12px] text-ink-500">
                Minimum {COMMENT_MIN} characters. {employeeName.split(" ")[0]}{" "}
                reads this on their own dashboard, and it is the part the AI
                Growth Coach summarises — so be specific.
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter className="justify-between">
          <p className="text-[12px] leading-5 text-ink-500">
            {reviewed.has(monthKey)
              ? "A review already exists for this month."
              : `Saving as the review for ${formatMonthLong(monthKey)}.`}
          </p>
          <Button type="submit" disabled={disabled}>
            {status === "saving" ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Submitting…
              </>
            ) : (
              <>
                <Send className="size-4" aria-hidden />
                Submit review
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
