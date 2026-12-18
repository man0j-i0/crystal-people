import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CalendarCheck, TrendingUp, UserPlus, Users } from "lucide-react";

import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, Alert, SetupRequired } from "@/components/ui/states";
import { ScoreFigure } from "@/components/ui/score";
import { Skeleton, LoadingLabel } from "@/components/ui/skeleton";
import { StatTile } from "@/components/ui/stat-tile";
import { TeamTable } from "@/components/manager/team-table";
import { getSessionUser } from "@/lib/auth/session";
import { getTeamSummary } from "@/lib/db/reviews";
import { load } from "@/lib/db/safe";
import { currentMonthKey, formatMonthLong } from "@/lib/utils/month";

export const metadata = { title: "Team overview" };

function TeamSkeleton() {
  return (
    <div className="space-y-6">
      <LoadingLabel>Loading your team</LoadingLabel>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-card border border-line bg-surface px-4 py-3.5 shadow-card"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-2.5 h-3 w-32" />
          </div>
        ))}
      </div>
      <Card>
        <div className="border-b border-line px-5 py-4">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-2 h-3 w-64" />
        </div>
        <div className="divide-y divide-line">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-4">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/**
 * Review completion for the month, derived from the same counts shown above —
 * no new data, just a faster read than comparing two numbers.
 */
function ReviewProgress({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div
      className="mt-3"
      role="progressbar"
      aria-valuenow={done}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={`${done} of ${total} reviews written this month`}
    >
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas ring-1 ring-inset ring-line">
        <div
          className="h-full rounded-full bg-brand-600 transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

async function TeamOverview({
  managerId,
  monthKey,
}: {
  managerId: string;
  monthKey: string;
}) {
  const result = await load(() => getTeamSummary(managerId, monthKey));

  if (!result.ok) {
    return result.kind === "setup" ? (
      <SetupRequired message={result.message} />
    ) : (
      <Alert title="Could not load your team">{result.message}</Alert>
    );
  }

  const members = result.data;

  if (members.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<UserPlus className="size-5" aria-hidden />}
          title="No direct reports yet"
          description="Nobody reports to this manager in the seed data. Add rows to the employees table with this manager's id to see them here."
        />
      </Card>
    );
  }

  const reviewedCount = members.filter((m) => m.reviewedThisMonth).length;
  const scored = members.filter((m) => m.latestAverage !== null);
  const teamAverage =
    scored.length > 0
      ? scored.reduce((sum, m) => sum + (m.latestAverage ?? 0), 0) / scored.length
      : null;
  const neverReviewed = members.filter((m) => m.reviewCount === 0).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Team size"
          icon={<Users className="size-4" aria-hidden />}
          value={
            <span className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">
              {members.length}
            </span>
          }
          note="Direct reports"
        />
        <StatTile
          label={`${formatMonthLong(monthKey)} reviews`}
          icon={<CalendarCheck className="size-4" aria-hidden />}
          value={
            <>
              <span className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">
                {reviewedCount}
              </span>
              <span className="text-sm text-ink-400">of {members.length}</span>
            </>
          }
          note={
            reviewedCount === members.length
              ? "This month is complete"
              : `${members.length - reviewedCount} still to write`
          }
        >
          <ReviewProgress done={reviewedCount} total={members.length} />
        </StatTile>
        <StatTile
          label="Team average"
          icon={<TrendingUp className="size-4" aria-hidden />}
          value={<ScoreFigure value={teamAverage} />}
          note="Mean of each person's most recent overall score"
        />
        <StatTile
          label="Never reviewed"
          icon={<UserPlus className="size-4" aria-hidden />}
          value={
            <span className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">
              {neverReviewed}
            </span>
          }
          note={
            neverReviewed === 0
              ? "Everyone has at least one review"
              : "No review history at all yet"
          }
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your team</CardTitle>
          <CardDescription>
            Most recent review per person, and whether{" "}
            {formatMonthLong(monthKey)} has been written yet.
          </CardDescription>
        </CardHeader>
        <TeamTable members={members} monthKey={monthKey} />
      </Card>
    </div>
  );
}

export default async function ManagerDashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role !== "manager") redirect("/me");

  const monthKey = currentMonthKey();

  return (
    <>
      <PageHeader
        eyebrow="Manager"
        title="Team overview"
        description={`Where ${formatMonthLong(
          monthKey,
        )} stands across your direct reports. Pick anyone to write or read their monthly review.`}
      />

      <div className="px-5 py-6 sm:px-8">
        <Suspense fallback={<TeamSkeleton />}>
          <TeamOverview managerId={user.id} monthKey={monthKey} />
        </Suspense>
      </div>
    </>
  );
}
