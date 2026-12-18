import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileText, ShieldAlert } from "lucide-react";

import { PageHeader } from "@/components/layout/app-shell";
import { Avatar } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, EmptyState, SetupRequired } from "@/components/ui/states";
import { Skeleton, LoadingLabel } from "@/components/ui/skeleton";
import { ReviewForm } from "@/components/manager/review-form";
import { MonthSelect } from "@/components/manager/month-select";
import { ReviewTimeline } from "@/components/employee/review-timeline";
import { DimensionTrendChart, type TrendPoint } from "@/components/employee/trend-charts";
import { getSessionUser } from "@/lib/auth/session";
import { getEmployeeById } from "@/lib/db/employees";
import { listReviewsWithPeople } from "@/lib/db/reviews";
import { load } from "@/lib/db/safe";
import {
  currentMonthKey,
  dateToMonthKey,
  formatMonthLong,
  formatMonthShort,
  isMonthKey,
  recentMonthKeys,
} from "@/lib/utils/month";
import { reviewAverage } from "@/lib/utils/score";
import { ScorePill } from "@/components/ui/score";
import type { ReviewWithPeople } from "@/lib/types";

export const metadata = { title: "Write a review" };

function FormSkeleton() {
  return (
    <div className="space-y-4">
      <LoadingLabel>Loading this team member</LoadingLabel>
      <Card>
        <div className="border-b border-line px-5 py-4">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="mt-2 h-3 w-72" />
        </div>
        <CardContent className="space-y-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2.5">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-3 w-40" />
            </div>
          ))}
          <Skeleton className="h-32 w-full rounded-lg" />
        </CardContent>
      </Card>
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

async function ReviewWorkspace({
  managerId,
  employeeId,
  monthKey,
}: {
  managerId: string;
  employeeId: string;
  monthKey: string;
}) {
  const employeeResult = await load(() => getEmployeeById(employeeId));

  if (!employeeResult.ok) {
    return employeeResult.kind === "setup" ? (
      <SetupRequired message={employeeResult.message} />
    ) : (
      <Alert title="Could not load this team member">
        {employeeResult.message}
      </Alert>
    );
  }

  const employee = employeeResult.data;

  if (!employee) {
    return (
      <Card>
        <EmptyState
          icon={<FileText className="size-5" aria-hidden />}
          title="Team member not found"
          description="This employee does not exist. They may have been removed from the directory."
          action={
            <Link
              href="/manager"
              className="text-[13px] font-medium text-brand-600 hover:text-brand-700"
            >
              Back to team overview
            </Link>
          }
        />
      </Card>
    );
  }

  // Authorisation: a manager may only open their own direct reports.
  if (employee.managerId !== managerId) {
    return (
      <Alert title="Not your direct report">
        <p>
          {employee.fullName} does not report to you, so you cannot read or
          write their reviews. The API enforces the same rule server-side.
        </p>
        <p className="mt-2">
          <Link
            href="/manager"
            className="font-medium underline underline-offset-2"
          >
            Back to your team
          </Link>
        </p>
      </Alert>
    );
  }

  const reviewsResult = await load(() => listReviewsWithPeople(employeeId));
  if (!reviewsResult.ok) {
    return <Alert title="Could not load review history">{reviewsResult.message}</Alert>;
  }

  const reviews = reviewsResult.data;
  const reviewedMonths = reviews.map((review) =>
    dateToMonthKey(review.reviewMonth),
  );
  const existing = reviews.find(
    (review) => dateToMonthKey(review.reviewMonth) === monthKey,
  );
  // The review for the selected month is rendered in full above, so the
  // history list below drops it rather than repeating the same card.
  const earlierReviews = existing
    ? reviews.filter((review) => review.id !== existing.id)
    : reviews;
  const monthOptions = recentMonthKeys(12);

  return (
    <div className="space-y-6">
      {/* Who you are reviewing */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={employee.fullName} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold text-ink-900">
                {employee.fullName}
              </p>
              <p className="truncate text-[13px] text-ink-500">
                {employee.jobTitle} · {employee.department}
              </p>
              <p className="mt-1 text-[12px] text-ink-400">
                {reviews.length === 0
                  ? "No reviews on record"
                  : `${reviews.length} ${
                      reviews.length === 1 ? "review" : "reviews"
                    } on record · latest ${formatMonthLong(reviewedMonths[0])}`}
              </p>
            </div>
          </div>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-3 sm:w-auto">
            {reviews.length > 0 ? (
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                  Latest overall
                </p>
                <div className="mt-1">
                  <ScorePill value={reviewAverage(reviews[0])} />
                </div>
              </div>
            ) : null}
            <MonthSelect
              monthKey={monthKey}
              options={monthOptions}
              reviewedMonths={reviewedMonths}
            />
          </div>
        </CardContent>
      </Card>

      {/* Form, or the review that already exists for this month */}
      {existing ? (
        <div className="space-y-4">
          <Alert tone="info" title={`${formatMonthLong(monthKey)} is already reviewed`}>
            One review is allowed per employee per month, so this month is
            closed. Pick a different month above to write a review for it.
          </Alert>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-score-high" aria-hidden />
                Submitted review
              </CardTitle>
              <CardDescription>
                What was recorded for {formatMonthLong(monthKey)}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ReviewTimeline
                reviews={[existing]}
                viewerId={managerId}
                markLatest={existing.id === reviews[0]?.id}
              />
            </CardContent>
          </Card>
        </div>
      ) : (
        <ReviewForm
          employeeId={employee.id}
          employeeName={employee.fullName}
          monthKey={monthKey}
          reviewedMonths={reviewedMonths}
        />
      )}

      {/* Context: what has already been said */}
      {reviews.length >= 2 ? (
        <Card>
          <CardHeader>
            <CardTitle>Score history</CardTitle>
            <CardDescription>
              {employee.fullName.split(" ")[0]}&apos;s three dimensions over the
              last {reviews.length} reviews.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DimensionTrendChart data={toTrendPoints(reviews)} />
          </CardContent>
        </Card>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink-900">
            {existing ? "Earlier reviews" : "Previous reviews"}
          </h2>
          {earlierReviews.length > 0 ? (
            <p className="text-[12px] text-ink-400">Newest first</p>
          ) : null}
        </div>

        {reviews.length === 0 ? (
          <Card>
            <EmptyState
              icon={<FileText className="size-5" aria-hidden />}
              title="No reviews yet"
              description={`${employee.fullName} has no review history. The review you submit above will be their first.`}
            />
          </Card>
        ) : earlierReviews.length === 0 ? (
          <Card>
            <EmptyState
              icon={<FileText className="size-5" aria-hidden />}
              title="Nothing before this month"
              description={`${formatMonthLong(monthKey)} is the only review on record for ${employee.fullName}.`}
            />
          </Card>
        ) : (
          <ReviewTimeline
                reviews={earlierReviews}
                viewerId={managerId}
                markLatest={existing === undefined}
              />
        )}
      </section>
    </div>
  );
}

export default async function ManagerReviewPage({
  params,
  searchParams,
}: PageProps<"/manager/review/[employeeId]">) {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role !== "manager") redirect("/me");

  const { employeeId } = await params;
  const query = await searchParams;

  const requestedMonth =
    typeof query?.month === "string" ? query.month : undefined;
  const monthKey =
    requestedMonth && isMonthKey(requestedMonth) && requestedMonth <= currentMonthKey()
      ? requestedMonth
      : currentMonthKey();

  return (
    <>
      <PageHeader
        eyebrow="Manager"
        title={`Monthly review · ${formatMonthLong(monthKey)}`}
        description="Score three dimensions, leave specific written feedback, and see everything already on record for this person."
        actions={
          <Link
            href="/manager"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 transition-colors hover:text-ink-900"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Team overview
          </Link>
        }
      />

      <div className="px-5 py-6 sm:px-8">
        {employeeId ? (
          <Suspense key={`${employeeId}:${monthKey}`} fallback={<FormSkeleton />}>
            <ReviewWorkspace
              managerId={user.id}
              employeeId={employeeId}
              monthKey={monthKey}
            />
          </Suspense>
        ) : (
          <Alert title="No team member selected">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="size-3.5" aria-hidden />
              Pick someone from your team overview to review.
            </span>
          </Alert>
        )}
      </div>
    </>
  );
}
