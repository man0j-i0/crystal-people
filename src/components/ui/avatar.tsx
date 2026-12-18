import { cn } from "@/lib/utils/cn";

function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Initials in a single neutral tone.
 *
 * An earlier version assigned each person a colour from a hashed palette. In a
 * product where colour already means something — score bands, chart series —
 * a second, meaningless colour system competes with it, so the avatar stays
 * quiet and the name beside it does the identifying.
 */
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "size-7 text-[11px]",
    md: "size-9 text-[13px]",
    lg: "size-12 text-base",
  } as const;

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        "bg-canvas font-semibold text-ink-500 ring-1 ring-inset ring-line",
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
