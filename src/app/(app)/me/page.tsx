import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarRange,
  FileText,
  Minus,
} from "lucide-react";

import { PageHeader } from "@/components/layout/app-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, EmptyState, SetupRequired } from "@/components/ui/states";
import { ScoreFigure } from "@/components/ui/score";
import { Skeleton, LoadingLabel } from "@/components/ui/skeleton";
import { StatTile } from "@/components/ui/stat-tile";
import { ReviewTimeline } from "@/components/employee/review-timeline";
import { GrowthCoachPanel } from "@/components/employee/growth-coach-panel";
import {
  DimensionTrendChart,
  OverallTrendChart,
  type TrendPoint,
} from "@/components/employee/trend-charts";
import { getSessionUser } from "@/lib/auth/session";
import { listReviewsWithPeople } from "@/lib/db/reviews";
import { load } from "@/lib/db/safe";
import {
  dateToMonthKey,
  formatMonthLong,
  formatMonthShort,
} from "@/lib/utils/month";
import { overallTrend, reviewAverage } from "@/lib/utils/score";
import { DIMENSION_LABELS, type ReviewWithPeople } from "@/lib/types";

export const metadata = { title: "My reviews" };

/**
 * Per-request by design: this screen depends on the demo session cookie and on
 * which calendar month it is, so there is no static shell worth prerendering.
 */
export const instant = false;

function HistorySkeleton() {
  return (
    <div className="space-y-6">
      <LoadingLabel>Loading your review history</LoadingLabel>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-card border border-line bg-surface px-4 py-3.5 shadow-card"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-2.5 h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        {[0, 1].map((i) => (
          <Card key={i}>
            <div className="border-b border-line px-5 py-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-2 h-3 w-56" />
            </div>
            <CardContent>
              <Skeleton className="h-56 w-full rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function toTrendPoints(reviewsNewestFirst: ReviewWithPeople[]): TrendPoint[] {
  return [...reviewsNewestFirst].reverse().map((review) => {
    const monthKey = dateToMonthKey(review.reviewMonth);
    return {
      month: formatMonthShort(monthKey),
      monthLong: formatMonthLong(monthKey),
      outputQuality: review.outputQuality,
      attendance: review.attendance,
      teamwork: review.teamwork,
      overall: Number(reviewAverage(review).toFixed(2)),
    };
  });
}

function TrendNote({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <>Needs a second review to show a trend</>;
  }
  if (Math.abs(delta) < 0.05) {
    return (
      <span className="flex items-center gap-1">
        <Minus className="size-3" aria-hidden /> Unchanged from last month
      </span>
    );
  }
  const up = delta > 0;
  return (
    <span
      className={`flex items-center gap-1 ${
        up ? "text-score-high" : "text-score-low"
      }`}
    >
      {up ? (
        <ArrowUpRight className="size-3" aria-hidden />
      ) : (
        <ArrowDownRight className="size-3" aria-hidden />
      )}
      {up ? "+" : "−"}
      {Math.abs(delta).toFixed(1)} vs last month
    </span>
  );
}

async function MyHistory({
  employeeId,
  firstName,
}: {
  employeeId: string;
  firstName: string;
}) {
  // Scoped to the signed-in employee's own id — this query cannot return
  // anybody else's reviews.
  const result = await load(() => listReviewsWithPeople(employeeId));

  if (!result.ok) {
    return result.kind === "setup" ? (
      <SetupRequired message={result.message} />
    ) : (
      <Alert title="Could not load your reviews">{result.message}</Alert>
    );
  }

  const reviews = result.data;

  if (reviews.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <EmptyState
            icon={<FileText className="size-5" aria-hidden />}
            title="No reviews yet"
            description={`Your manager has not submitted a monthly review for you yet. Once they do, your scores, their written feedback and your trend over time will appear here.`}
          />
        </Card>
        <GrowthCoachPanel
          employeeId={employeeId}
          firstName={firstName}
          hasHistory={false}
          historyFingerprint="none"
        />
      </div>
    );
  }

  const latest = reviews[0];
  const latestAverage = reviewAverage(latest);
  const delta = overallTrend(reviews);
  const points = toTrendPoints(reviews);

  const dimensionAverages = (
    [
      ["outputQuality", "outputQuality"],
      ["attendance", "attendance"],
      ["teamwork", "teamwork"],
    ] as const
  ).map(([key]) => ({
    key,
    label: DIMENSION_LABELS[key],
    value:
      reviews.reduce((sum, review) => sum + review[key], 0) / reviews.length,
  }));

  const strongest = dimensionAverages.reduce((best, current) =>
    current.value > best.value ? current : best,
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Latest overall"
          icon={<CalendarRange className="size-4" aria-hidden />}
          value={
            <>
              <ScoreFigure value={latestAverage} />
              <span className="text-sm text-ink-400">/ 5</span>
            </>
          }
          note={formatMonthLong(dateToMonthKey(latest.reviewMonth))}
        />
        <StatTile
          label="Month on month"
          icon={<ArrowRight className="size-4" aria-hidden />}
          value={
            <span className="text-2xl font-semibold tracking-[-0.02em] tabular-nums text-ink-900">
              {delta === null
                ? "—"
                : `${delta > 0 ? "+" : delta < 0 ? "−" : ""}${Math.abs(
                    delta,
                  ).toFixed(1)}`}
            </span>
          }
          note={<TrendNote delta={delta} />}
        />
        <StatTile
          label="Reviews on record"
          icon={<FileText className="size-4" aria-hidden />}
          value={
            <span className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">
              {reviews.length}
            </span>
          }
          note={`Since ${formatMonthLong(
            dateToMonthKey(reviews[reviews.length - 1].reviewMonth),
          )}`}
        />
        <StatTile
          label="Strongest dimension"
          icon={<ArrowUpRight className="size-4" aria-hidden />}
          value={
            <span className="text-[17px] font-semibold tracking-[-0.01em] text-ink-900">
              {strongest.label}
            </span>
          }
          note={`${strongest.value.toFixed(1)} average across ${
            reviews.length
          } ${reviews.length === 1 ? "review" : "reviews"}`}
        />
      </div>

      {reviews.length === 1 ? (
        <Alert tone="info" title="One review so far">
          Trends appear once you have a second monthly review to compare
          against. Your scores and feedback for{" "}
          {formatMonthLong(dateToMonthKey(latest.reviewMonth))} are below.
        </Alert>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Overall score trend</CardTitle>
              <CardDescription>
                Mean of your three dimensions, month by month.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OverallTrendChart data={points} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>By dimension</CardTitle>
              <CardDescription>
                Where the movement is actually coming from.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DimensionTrendChart data={points} />
            </CardContent>
          </Card>
        </div>
      )}

      <GrowthCoachPanel
        employeeId={employeeId}
        firstName={firstName}
        hasHistory
        historyFingerprint={`${reviews.length}:${latest.updatedAt}`}
      />

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink-900">
            Review history
          </h2>
          <p className="text-[12px] text-ink-400">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"},
            newest first
          </p>
        </div>
        <ReviewTimeline reviews={reviews} />
      </section>
    </div>
  );
}

export default async function MyReviewsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role !== "employee") redirect("/manager");

  const firstName = user.fullName.split(" ")[0];

  return (
    <>
      <PageHeader
        eyebrow="Employee"
        title="My reviews"
        description={`${user.jobTitle} · ${user.department}. Everything your manager has submitted about you, month by month, plus how it has moved over time.`}
      />

      <div className="px-5 py-6 sm:px-8">
        <Suspense fallback={<HistorySkeleton />}>
          <MyHistory employeeId={user.id} firstName={firstName} />
        </Suspense>
      </div>
    </>
  );
}
