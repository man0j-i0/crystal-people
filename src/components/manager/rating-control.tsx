"use client";

import { useId } from "react";

import { SCORE_LABELS, SCORE_VALUES, type Score } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { scoreTone } from "@/lib/utils/score";

const SELECTED_TONES = {
  low: "border-score-low bg-score-low text-white shadow-card",
  mid: "border-score-mid bg-score-mid text-white shadow-card",
  high: "border-score-high bg-score-high text-white shadow-card",
} as const;

/**
 * Shared key for what 1–5 mean, shown once above the group so each row does
 * not have to repeat it. Rendered as a definition list because that is what
 * it is.
 */
export function ScaleLegend() {
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-lg border border-line bg-surface-muted px-3 py-2.5">
      {SCORE_VALUES.map((score) => (
        <div key={score} className="flex items-baseline gap-1.5">
          <dt className="text-[11px] font-semibold tabular-nums text-ink-700">
            {score}
          </dt>
          <dd className="text-[11px] leading-4 text-ink-500">
            {SCORE_LABELS[score]}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * A 1–5 rating control implemented as a real radio group, so arrow keys,
 * labels and screen readers behave the way a native form control does.
 *
 * Laid out as label-beside-controls from `sm` up: the dimension name and its
 * description stay next to the buttons they describe instead of sitting on a
 * line of their own above a mostly empty row.
 */
export function RatingControl({
  name,
  label,
  help,
  value,
  onChange,
  error,
  disabled = false,
}: {
  name: string;
  label: string;
  help: string;
  value: Score | null;
  onChange: (value: Score) => void;
  error?: string;
  disabled?: boolean;
}) {
  const groupId = useId();
  const errorId = `${groupId}-error`;

  return (
    <fieldset
      className={cn(
        "rounded-lg border px-3 py-3 transition-colors sm:px-4",
        error
          ? "border-score-low/50 bg-score-low-bg/40"
          : "border-transparent hover:border-line hover:bg-surface-muted/60",
      )}
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
    >
      <div className="sm:flex sm:items-center sm:gap-5">
        <div className="min-w-0 sm:w-[15rem] sm:shrink-0">
          <legend className="text-[13px] font-semibold text-ink-900">
            {label}
          </legend>
          <p className="mt-0.5 text-[12px] leading-4 text-ink-500">{help}</p>
        </div>

        <div className="mt-2.5 min-w-0 flex-1 sm:mt-0 sm:max-w-[26rem]">
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {SCORE_VALUES.map((score) => {
              const selected = value === score;
              const inputId = `${groupId}-${score}`;

              return (
                <div key={score} className="contents">
                  <input
                    type="radio"
                    id={inputId}
                    name={name}
                    value={score}
                    checked={selected}
                    disabled={disabled}
                    onChange={() => onChange(score)}
                    className="peer sr-only"
                  />
                  <label
                    htmlFor={inputId}
                    title={`${score} — ${SCORE_LABELS[score]}`}
                    className={cn(
                      "flex h-11 cursor-pointer select-none items-center justify-center rounded-lg border text-[15px] font-semibold transition-all duration-150",
                      "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600",
                      selected
                        ? SELECTED_TONES[scoreTone(score)]
                        : cn(
                            "border-line bg-surface text-ink-500",
                            "hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700",
                          ),
                      disabled && "cursor-not-allowed opacity-60 hover:border-line hover:bg-surface",
                    )}
                  >
                    {score}
                  </label>
                </div>
              );
            })}
          </div>

          <p
            className={cn(
              "mt-1.5 min-h-[1rem] text-[12px] leading-4",
              error ? "font-medium text-score-low" : "text-ink-500",
            )}
            id={error ? errorId : undefined}
          >
            {error ?? (value ? SCORE_LABELS[value] : "Not scored yet")}
          </p>
        </div>
      </div>
    </fieldset>
  );
}
