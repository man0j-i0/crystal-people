"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CalendarDays, Loader2 } from "lucide-react";

import { formatMonthLong } from "@/lib/utils/month";

/**
 * Review-month picker.
 *
 * The month lives in the URL (`?month=YYYY-MM`) so the server can render the
 * existing review for that month, and so a chosen month survives a refresh or
 * a shared link.
 */
export function MonthSelect({
  monthKey,
  options,
  reviewedMonths,
}: {
  monthKey: string;
  options: string[];
  reviewedMonths: string[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const reviewed = new Set(reviewedMonths);

  return (
    <label className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
      <span className="sr-only">Review month</span>
      <span className="relative flex w-full min-w-0 items-center">
        <CalendarDays
          className="pointer-events-none absolute left-3 size-4 text-ink-400"
          aria-hidden
        />
        <select
          value={monthKey}
          disabled={isPending}
          onChange={(event) => {
            const next = event.target.value;
            startTransition(() => {
              router.replace(`?month=${next}`, { scroll: false });
            });
          }}
          className="h-9 w-full min-w-0 appearance-none truncate rounded-lg border border-line bg-surface py-0 pl-9 pr-9 text-[13px] font-medium text-ink-900 transition-colors hover:border-line-strong disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {formatMonthLong(option)}
              {reviewed.has(option) ? " · reviewed" : ""}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 text-ink-400">
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <svg viewBox="0 0 12 12" className="size-2.5" aria-hidden>
              <path
                d="M2 4.5 6 8.5l4-4"
                stroke="currentColor"
                strokeWidth="1.6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      </span>
    </label>
  );
}
