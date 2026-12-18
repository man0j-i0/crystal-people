import { Database, KeyRound, ShieldAlert, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/layout/app-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert } from "@/components/ui/states";
import { Avatar } from "@/components/ui/avatar";
import { RoleBadge } from "@/components/layout/role-badge";
import { DEMO_USERS } from "@/lib/auth/demo-users";

export const metadata = { title: "About this demo" };

/**
 * Evaluator-facing notes: the demo credentials, and an honest account of what
 * this prototype does and does not do for security.
 */
export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="About this demo"
        description="Demo accounts, what is real, and what a production deployment would need."
      />

      <div className="space-y-6 px-5 py-6 sm:px-8">
        <Alert tone="warning" title="This is not production authentication">
          <p>
            Sign-in is a hardcoded demo user picker with no passwords, as the
            assignment permits. Choosing a user sets an <code className="font-mono text-[12px]">httpOnly</code>{" "}
            cookie holding that user&apos;s id; the server reads it to decide what
            you may see or write. Anyone who can reach the app can become any
            demo user.
          </p>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-brand-600" aria-hidden />
              Demo accounts
            </CardTitle>
            <CardDescription>
              No passwords. Switch between them at any time from the user
              switcher in the sidebar.
            </CardDescription>
          </CardHeader>
          <ul className="divide-y divide-line">
            {DEMO_USERS.map((user) => (
              <li
                key={user.id}
                className="flex flex-wrap items-center gap-3 px-5 py-3.5"
              >
                <Avatar name={user.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-ink-900">
                    {user.fullName}
                  </p>
                  <p className="truncate text-[12px] text-ink-500">
                    {user.email} · {user.jobTitle}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden text-[12px] text-ink-400 sm:inline">
                    {user.demoNote}
                  </span>
                  <RoleBadge role={user.role} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="size-4 text-brand-600" aria-hidden />
                What the prototype does enforce
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-[13px] leading-6 text-ink-700">
                {[
                  "Row Level Security is ON for both tables with no policies, so the anon and authenticated Supabase roles can read and write nothing through the public API.",
                  "All database access happens on the server. The service-role key is never imported into client code — the Supabase module is marked server-only, which makes doing so a build error.",
                  "The manager id on a submitted review comes from the session cookie, never from the request body, so a client cannot review someone as another manager.",
                  "Managers can only open or review their own direct reports; employees can only read their own reviews. Both rules are checked server-side on every request.",
                  "Every write is validated against a Zod schema on the server, regardless of what the form did.",
                  "One review per employee per month is a unique database constraint, not just a UI check.",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span
                      className="mt-[10px] size-1 shrink-0 rounded-full bg-score-high"
                      aria-hidden
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="size-4 text-brand-600" aria-hidden />
                What production would need
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-[13px] leading-6 text-ink-700">
                {[
                  "Supabase Auth for real identity, with an auth_user_id column on employees linking each person to auth.users.",
                  "Per-user Row Level Security policies so the database itself enforces that an employee reads only their own reviews and a manager writes only for their reports. Example policies are included, commented out, at the bottom of supabase/schema.sql.",
                  "Drop the service-role key from the request path entirely and use the caller's JWT, so a bug in application code cannot read the whole table.",
                  "An audit trail for review edits, plus HR-side controls over who may read historical reviews.",
                  "Rate limiting and per-user quotas on the AI endpoint.",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span
                      className="mt-[10px] size-1 shrink-0 rounded-full bg-score-mid"
                      aria-hidden
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-brand-600" aria-hidden />
              How the AI Growth Coach is constrained
            </CardTitle>
            <CardDescription>
              The model assists; it does not decide.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-[13px] leading-6 text-ink-700">
              {[
                "It only ever receives review rows that already exist in the database — the scores and the manager's own words, nothing else.",
                "The structured response schema contains no score fields, so the model structurally cannot alter a score.",
                "The system instruction forbids inventing projects, dates, metrics or quotes, and forbids any comment on promotion, pay, performance plans or termination.",
                "Output is parsed as JSON and validated against a Zod schema before rendering. A malformed response is rejected and surfaced as an error rather than shown.",
                "With no review history the model is never called: the coaching panel is not rendered, and the dashboard explains what will appear once the first review lands. The API refuses the request too, so a direct call cannot bypass it.",
                "The API key lives only in the server environment and is read inside a server-only module.",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span
                    className="mt-[10px] size-1 shrink-0 rounded-full bg-brand-500"
                    aria-hidden
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
