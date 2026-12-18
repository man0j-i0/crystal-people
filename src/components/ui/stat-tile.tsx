import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** Single figure with a label and optional trailing note. */
export function StatTile({
  label,
  value,
  note,
  icon,
  className,
  children,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-card border border-line bg-surface px-4 py-3.5 shadow-card",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">
          {label}
        </p>
        {icon ? <span className="text-ink-400">{icon}</span> : null}
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">{value}</div>
      {note ? (
        <p className="mt-1 text-[12px] leading-5 text-ink-500">{note}</p>
      ) : null}
      {children}
    </div>
  );
}
