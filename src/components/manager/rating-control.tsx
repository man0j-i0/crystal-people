"use client";

import { useId } from "react";

import { SCORE_LABELS, SCORE_VALUES, type Score } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { scoreTone } from "@/lib/utils/score";

const SELECTED_TONES = {
  low: "border-score-low bg-score-low text-white",
  mid: "border-score-mid bg-score-mid text-white",
  high: "border-score-high bg-score-high text-white",
} as const;

/**
 * A 1–5 rating control implemented as a real radio group, so arrow keys,
 * labels and screen readers behave the way a native form control does.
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
      className="space-y-2.5"
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="sr-only">{label}</legend>

      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-[13px] font-semibold text-ink-900" aria-hidden>
          {label}
        </span>
        <span className="text-[12px] text-ink-400">{help}</span>
      </div>

      <div
        className={cn(
          "grid max-w-md grid-cols-5 gap-1.5 sm:gap-2",
          error && "rounded-xl ring-2 ring-score-low/40 ring-offset-4",
        )}
      >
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
                title={SCORE_LABELS[score]}
                className={cn(
                  "flex h-12 cursor-pointer select-none items-center justify-center rounded-lg border text-[15px] font-semibold transition-all duration-150",
                  "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600",
                  selected
                    ? SELECTED_TONES[scoreTone(score)]
                    : "border-line bg-surface text-ink-500 hover:border-line-strong hover:bg-surface-muted hover:text-ink-900",
                  disabled && "cursor-not-allowed opacity-60",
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
          "min-h-[1.25rem] text-[12px] leading-5",
          error ? "font-medium text-score-low" : "text-ink-500",
        )}
        id={error ? errorId : undefined}
      >
        {error ?? (value ? SCORE_LABELS[value] : "Not scored yet")}
      </p>
    </fieldset>
  );
}
