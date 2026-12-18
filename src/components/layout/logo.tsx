import { cn } from "@/lib/utils/cn";

/** Wordmark + facet mark. Inline SVG so it needs no asset pipeline. */
export function Logo({
  className,
  showWordmark = true,
  tone = "default",
}: {
  className?: string;
  showWordmark?: boolean;
  /** `inverse` is for the dark teal panel on the sign-in screen. */
  tone?: "default" | "inverse";
}) {
  const inverse = tone === "inverse";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="size-7 shrink-0"
        fill="none"
      >
        <path
          d="M12 1.5 22 8v8l-10 6.5L2 16V8l10-6.5Z"
          fill={inverse ? "var(--color-brand-200)" : "var(--color-brand-600)"}
        />
        <path
          d="M12 1.5 22 8l-10 4.2L2 8l10-6.5Z"
          fill={inverse ? "#ffffff" : "var(--color-brand-500)"}
        />
        <path
          d="M12 12.2 22 8v8l-10 6.5v-10.3Z"
          fill="var(--color-brand-900)"
          opacity={inverse ? ".35" : ".55"}
        />
      </svg>
      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "text-[15px] font-semibold tracking-[-0.015em]",
              inverse ? "text-white" : "text-ink-900",
            )}
          >
            Crystal People
          </span>
          <span
            className={cn(
              "mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em]",
              inverse ? "text-brand-200" : "text-ink-400",
            )}
          >
            Monthly check-ins
          </span>
        </span>
      ) : null}
    </span>
  );
}
