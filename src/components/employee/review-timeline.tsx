import { Quote } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScoreBar, ScorePill } from "@/components/ui/score";
import { DIMENSION_LABELS, type ReviewWithPeople } from "@/lib/types";
import {
  dateToMonthKey,
  formatMonthLong,
  formatTimestamp,
} from "@/lib/utils/month";
import { reviewAverage } from "@/lib/utils/score";

/**
 * Month-by-month review history, newest first.
 *
 * Rendered as an ordered list with a timeline rail rather than a table: the
 * manager's written comment is the important part, and it needs room to read
 * as prose.
 */
export function ReviewTimeline({
  reviews,
  showEmployeeName = false,
  viewerId,
  markLatest = true,
}: {
  reviews: ReviewWithPeople[];
  showEmployeeName?: boolean;
  /**
   * Who is reading. The author line reads "your manager" only on the
   * employee's own dashboard; a manager looking at a review they wrote sees
   * "you", and anyone else sees the plain name.
   */
  viewerId?: string;
  /**
   * Off when the list is a tail of the history — the newest review is shown
   * elsewhere on the page, so nothing here is the latest.
   */
  markLatest?: boolean;
}) {
  return (
    <ol className="relative space-y-4">
      {reviews.map((review, index) => {
        const monthKey = dateToMonthKey(review.reviewMonth);
        const average = reviewAverage(review);

        return (
          <li key={review.id} className="relative pl-7 sm:pl-8">
            {/* Timeline rail */}
            <span
              aria-hidden
              className="absolute left-[7px] top-3 size-2.5 rounded-full border-2 border-surface bg-brand-500 ring-1 ring-brand-200"
            />
            {index < reviews.length - 1 ? (
              <span
                aria-hidden
                className="absolute bottom-[-1rem] left-3 top-6 w-px bg-line"
              />
            ) : null}

            <article className="rounded-card border border-line bg-surface shadow-card">
              <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <h3 className="text-[14px] font-semibold text-ink-900">
                    {formatMonthLong(monthKey)}
                    {markLatest && index === 0 ? (
                      <Badge tone="brand" className="ml-2 align-middle">
                        Latest
                      </Badge>
                    ) : null}
                  </h3>
                  <p className="mt-0.5 truncate text-[12px] text-ink-400">
                    {showEmployeeName ? `${review.employeeName} · ` : ""}
                    Submitted {formatTimestamp(review.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-400">
                    Overall
                  </span>
                  <ScorePill value={average} />
                </div>
              </header>

              <div className="grid gap-4 px-4 py-4 sm:grid-cols-3 sm:gap-6 sm:px-5">
                <ScoreBar
                  label={DIMENSION_LABELS.outputQuality}
                  value={review.outputQuality}
                />
                <ScoreBar
                  label={DIMENSION_LABELS.attendance}
                  value={review.attendance}
                />
                <ScoreBar
                  label={DIMENSION_LABELS.teamwork}
                  value={review.teamwork}
                />
              </div>

              <div className="border-t border-line bg-surface-muted px-4 py-4 sm:px-5">
                <div className="flex items-start gap-3">
                  <Quote
                    className="mt-0.5 size-3.5 shrink-0 text-ink-400"
                    aria-hidden
                  />
                  <div className="min-w-0 space-y-2">
                    <p className="whitespace-pre-line text-[13.5px] leading-6 text-ink-700">
                      {review.comment}
                    </p>
                    <div className="flex items-center gap-2">
                      <Avatar name={review.managerName} size="sm" />
                      <span className="text-[12px] text-ink-500">
                        {review.managerName}
                        {viewerId === review.managerId ? (
                          <span className="text-ink-400"> · you</span>
                        ) : viewerId === review.employeeId ? (
                          <span className="text-ink-400"> · your manager</span>
                        ) : null}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
