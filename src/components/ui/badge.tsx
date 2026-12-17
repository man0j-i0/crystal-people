import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeTone = "neutral" | "brand" | "low" | "mid" | "high";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-canvas text-ink-500 ring-line-strong",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  low: "bg-score-low-bg text-score-low ring-score-low/25",
  mid: "bg-score-mid-bg text-score-mid ring-score-mid/25",
  high: "bg-score-high-bg text-score-high ring-score-high/25",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
