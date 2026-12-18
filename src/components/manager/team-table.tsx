import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleDashed } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScorePill } from "@/components/ui/score";
import { buttonClasses } from "@/components/ui/button";
import { DIMENSION_LABELS, type TeamMemberSummary } from "@/lib/types";
import { dateToMonthKey, formatMonthLong } from "@/lib/utils/month";

function StatusBadge({ reviewed }: { reviewed: boolean }) {
  return reviewed ? (
    <Badge tone="high">
      <CheckCircle2 className="size-3" aria-hidden />
      Reviewed
    </Badge>
  ) : (
    <Badge tone="mid">
      <CircleDashed className="size-3" aria-hidden />
      Needs review
    </Badge>
  );
}

/**
 * Three bare numbers are unreadable without knowing which dimension each one
 * is. Each cell carries a one-letter key with the full name available to
 * assistive tech and on hover, and the column header spells the keys out.
 */
const SCORE_KEYS = [
  { dimension: "outputQuality", initial: "Q" },
  { dimension: "attendance", initial: "A" },
  { dimension: "teamwork", initial: "T" },
] as const;

function LatestScores({ member }: { member: TeamMemberSummary }) {
  const review = member.latestReview;
  if (!review) {
    return <span className="text-[13px] text-ink-400">No reviews yet</span>;
  }

  return (
    <div className="flex items-center gap-1.5">
      {SCORE_KEYS.map(({ dimension, initial }) => {
        const label = DIMENSION_LABELS[dimension];
        const value = review[dimension];
        return (
          <span
            key={dimension}
            title={`${label}: ${value} out of 5`}
            className="inline-flex flex-col items-center gap-0.5"
          >
            <span
              aria-hidden
              className="text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-400"
            >
              {initial}
            </span>
            <span
              aria-hidden
              className="inline-flex size-6 items-center justify-center rounded-md bg-canvas text-[12px] font-semibold tabular-nums text-ink-700 ring-1 ring-inset ring-line"
            >
              {value}
            </span>
            <span className="sr-only">{`${label}: ${value} out of 5`}</span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * Manager's team overview.
 *
 * One component renders both layouts: a real table on desktop (scannable
 * columns) and stacked cards below `md` (where a table would overflow).
 */
export function TeamTable({
  members,
  monthKey,
}: {
  members: TeamMemberSummary[];
  monthKey: string;
}) {
  return (
    <>
      {/* Desktop. overflow-x-auto is a safety net; the column rules below keep
          the table inside 768px, the narrowest width at which it is shown. */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Your team and their {formatMonthLong(monthKey)} review status
          </caption>
          <thead>
            <tr className="border-b border-line">
              {[
                { label: "Team member", className: "" },
                { label: "Latest review", className: "hidden xl:table-cell" },
                {
                  label: "Scores",
                  className: "",
                  hint: "Q Quality · A Attendance · T Teamwork",
                },
                { label: "Overall", className: "" },
                { label: `${formatMonthLong(monthKey)} status`, className: "" },
                { label: "", className: "" },
              ].map(({ label, className, hint }, index) => (
                <th
                  key={label || index}
                  scope="col"
                  className={`px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400 xl:px-5 ${className}`}
                >
                  {label}
                  {hint ? (
                    <span className="mt-0.5 block text-[10px] font-medium normal-case tracking-normal text-ink-400">
                      {hint}
                    </span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr
                key={member.employee.id}
                className="border-b border-line last:border-0 transition-colors hover:bg-surface-muted"
              >
                <td className="px-3 py-3.5 xl:px-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={member.employee.fullName} />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-ink-900">
                        {member.employee.fullName}
                      </p>
                      <p className="truncate text-[12px] text-ink-500">
                        {member.employee.jobTitle}
                      </p>
                      <p className="truncate text-[12px] text-ink-400 xl:hidden">
                        {member.latestReview
                          ? `${member.reviewCount} ${
                              member.reviewCount === 1 ? "review" : "reviews"
                            } · latest ${formatMonthLong(
                              dateToMonthKey(member.latestReview.reviewMonth),
                            )}`
                          : "No reviews"}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="hidden px-3 py-3.5 text-[13px] text-ink-700 xl:table-cell xl:px-5">
                  {member.latestReview
                    ? formatMonthLong(
                        dateToMonthKey(member.latestReview.reviewMonth),
                      )
                    : "—"}
                  <span className="block text-[12px] text-ink-400">
                    {member.reviewCount}{" "}
                    {member.reviewCount === 1 ? "review" : "reviews"}
                  </span>
                </td>
                <td className="px-3 py-3.5 xl:px-5">
                  <LatestScores member={member} />
                </td>
                <td className="px-3 py-3.5 xl:px-5">
                  <ScorePill value={member.latestAverage} />
                </td>
                <td className="px-3 py-3.5 xl:px-5">
                  <StatusBadge reviewed={member.reviewedThisMonth} />
                </td>
                <td className="px-3 py-3.5 text-right xl:px-5">
                  <Link
                    href={`/manager/review/${member.employee.id}?month=${monthKey}`}
                    className={buttonClasses(
                      member.reviewedThisMonth ? "secondary" : "primary",
                      "sm",
                    )}
                  >
                    {member.reviewedThisMonth ? "View" : "Review"}
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="divide-y divide-line md:hidden">
        {members.map((member) => (
          <li key={member.employee.id}>
            <Link
              href={`/manager/review/${member.employee.id}?month=${monthKey}`}
              className="flex items-start gap-3 px-4 py-4 transition-colors active:bg-surface-muted"
            >
              <Avatar name={member.employee.fullName} />
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="truncate text-[14px] font-medium text-ink-900">
                    {member.employee.fullName}
                  </p>
                  <p className="truncate text-[12px] text-ink-500">
                    {member.employee.jobTitle} · {member.reviewCount}{" "}
                    {member.reviewCount === 1 ? "review" : "reviews"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge reviewed={member.reviewedThisMonth} />
                  <ScorePill value={member.latestAverage} />
                  <LatestScores member={member} />
                </div>
              </div>
              <ArrowRight
                className="mt-1 size-4 shrink-0 text-ink-400"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
