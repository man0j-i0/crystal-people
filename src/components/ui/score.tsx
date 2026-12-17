import { cn } from "@/lib/utils/cn";
import { formatScore, scoreTone, type ScoreTone } from "@/lib/utils/score";
import { Badge, type BadgeTone } from "@/components/ui/badge";

const TEXT_TONES: Record<ScoreTone, string> = {
  low: "text-score-low",
  mid: "text-score-mid",
  high: "text-score-high",
};

const BAR_TONES: Record<ScoreTone, string> = {
  low: "bg-score-low",
  mid: "bg-score-mid",
  high: "bg-score-high",
};

/** Compact "4.3" pill, coloured by band. */
export function ScorePill({
  value,
  suffix = "/ 5",
  className,
}: {
  value: number | null;
  suffix?: string;
  className?: string;
}) {
  if (value === null) {
    return (
      <Badge tone="neutral" className={className}>
        No score
      </Badge>
    );
  }

  const tone = scoreTone(value);
  const badgeTone: BadgeTone = tone;

  return (
    <Badge tone={badgeTone} className={cn("tabular-nums", className)}>
      <span className="font-semibold">{formatScore(value)}</span>
      <span className="opacity-70">{suffix}</span>
    </Badge>
  );
}

/** Labelled 1–5 bar used in the review timeline. */
export function ScoreBar({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className?: string;
}) {
  const tone = scoreTone(value);
  const pct = (value / 5) * 100;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-medium text-ink-500">{label}</span>
        <span
          className={cn("text-[13px] font-semibold tabular-nums", TEXT_TONES[tone])}
        >
          {formatScore(value)}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-line"
        role="meter"
        aria-label={`${label}: ${formatScore(value)} out of 5`}
        aria-valuenow={value}
        aria-valuemin={1}
        aria-valuemax={5}
      >
        <div
          className={cn("h-full rounded-full transition-[width]", BAR_TONES[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** Large figure used in stat tiles. */
export function ScoreFigure({
  value,
  className,
}: {
  value: number | null;
  className?: string;
}) {
  const tone = value === null ? null : scoreTone(value);
  return (
    <span
      className={cn(
        "text-2xl font-semibold tracking-[-0.02em] tabular-nums",
        tone ? TEXT_TONES[tone] : "text-ink-400",
        className,
      )}
    >
      {formatScore(value)}
    </span>
  );
}
