import type { ReactNode } from "react";
import { AlertTriangle, Database, Info } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Neutral "nothing here yet" panel. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2.5 px-6 py-9 text-center",
        className,
      )}
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-canvas text-ink-400 ring-1 ring-inset ring-line">
        {icon}
      </span>
      <div className="max-w-md space-y-1">
        <p className="text-sm font-semibold text-ink-900">{title}</p>
        <p className="text-[13px] leading-5 text-ink-500 text-balance">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

export type AlertTone = "error" | "warning" | "info";

const ALERT_TONES: Record<AlertTone, { wrap: string; icon: string }> = {
  error: {
    wrap: "border-score-low/30 bg-score-low-bg text-score-low",
    icon: "text-score-low",
  },
  warning: {
    wrap: "border-score-mid/30 bg-score-mid-bg text-score-mid",
    icon: "text-score-mid",
  },
  info: {
    wrap: "border-brand-200 bg-brand-50 text-brand-700",
    icon: "text-brand-600",
  },
};

export function Alert({
  tone = "error",
  title,
  children,
  action,
  className,
}: {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const Icon = tone === "info" ? Info : AlertTriangle;
  const styles = ALERT_TONES[tone];

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-card border px-4 py-3",
        styles.wrap,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", styles.icon)} aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-[13px] font-semibold">{title}</p>
        {children ? (
          <div className="text-[13px] leading-5 opacity-90">{children}</div>
        ) : null}
        {action ? <div className="pt-1">{action}</div> : null}
      </div>
    </div>
  );
}

/**
 * Shown when Supabase env vars or the SQL schema are missing. Being explicit
 * beats an empty dashboard that looks like a bug.
 */
export function SetupRequired({ message }: { message: string }) {
  return (
    <div className="rounded-card border border-score-mid/30 bg-score-mid-bg px-5 py-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-score-mid ring-1 ring-inset ring-score-mid/25">
          <Database className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-semibold text-ink-900">
            Database setup required
          </p>
          <p className="text-[13px] leading-5 text-ink-700">{message}</p>
          <ol className="list-decimal space-y-1 pl-4 text-[13px] leading-5 text-ink-700">
            <li>
              Copy <code className="font-mono text-[12px]">.env.example</code> to{" "}
              <code className="font-mono text-[12px]">.env.local</code> and fill
              in your Supabase URL and service-role key.
            </li>
            <li>
              Run <code className="font-mono text-[12px]">supabase/schema.sql</code>{" "}
              then{" "}
              <code className="font-mono text-[12px]">supabase/seed.sql</code> in
              the Supabase SQL editor.
            </li>
            <li>Restart the dev server.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
