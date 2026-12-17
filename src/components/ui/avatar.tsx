import { cn } from "@/lib/utils/cn";

function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Deterministic tint per person, so the same face keeps the same colour across
 * the whole product without storing anything.
 */
const TINTS = [
  "bg-brand-100 text-brand-700",
  "bg-[#ece9fb] text-[#4f46e5]",
  "bg-[#fdeee1] text-[#b4530d]",
  "bg-[#e6f4ed] text-[#15896a]",
  "bg-[#fbe9ec] text-[#b03a46]",
  "bg-[#e7edf5] text-[#38577d]",
];

function tintFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return TINTS[hash % TINTS.length];
}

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
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        sizes[size],
        tintFor(name),
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
