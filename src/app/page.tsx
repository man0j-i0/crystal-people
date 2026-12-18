import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";

import {
  DEMO_EMPLOYEES,
  DEMO_MANAGERS,
  type DemoUser,
} from "@/lib/auth/demo-users";
import { signInAsDemoUser } from "@/lib/auth/actions";
import { getSessionUser, homePathFor } from "@/lib/auth/session";
import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/layout/logo";
import { Alert } from "@/components/ui/states";
import { DIMENSION_LABELS, DIMENSION_HELP, SCORE_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

export const metadata = {
  title: "Sign in",
  description:
    "Choose a demo account to explore Crystal People, a monthly performance check-in tool.",
};

type Role = "manager" | "employee";

const DEFAULT_FOR: Record<Role, string> = {
  manager: DEMO_MANAGERS[0].id,
  employee: DEMO_EMPLOYEES[0].id,
};

/**
 * One account in the picker.
 *
 * A native radio, so the list is keyboard-navigable with arrow keys and the
 * whole screen works with JavaScript disabled: the role tabs are links and
 * the form is an ordinary POST to a Server Action.
 */
function AccountOption({
  user,
  defaultChecked,
}: {
  user: DemoUser;
  defaultChecked: boolean;
}) {
  return (
    // `group` + `has-[:checked]` so the tick and the row tint can react to the
    // radio: Tailwind's `peer-*` only reaches siblings, not descendants.
    <li className="group">
      <input
        type="radio"
        name="userId"
        id={`account-${user.id}`}
        value={user.id}
        defaultChecked={defaultChecked}
        className="peer sr-only"
      />
      <label
        htmlFor={`account-${user.id}`}
        className={cn(
          "flex cursor-pointer items-start gap-3 border-b border-line px-4 py-3.5 transition-colors",
          "hover:bg-surface-muted",
          "group-has-[:checked]:bg-brand-50",
          "peer-focus-visible:outline peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-600",
        )}
      >
        <Avatar name={user.fullName} />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-medium text-ink-900">
            {user.fullName}
          </span>
          <span className="block text-[12px] text-ink-700">
            {user.jobTitle}
          </span>
          {/* Full note, never truncated — it is the reason to pick this
              account. ink-500 rather than ink-400: ink-400 is 3.0:1 on white
              and 2.8:1 on the selected row, below the 4.5:1 AA threshold. */}
          <span className="mt-1 block text-[12px] leading-5 text-ink-500">
            {user.demoNote}
          </span>
        </span>
        <span
          aria-hidden
          className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-transparent transition-colors group-has-[:checked]:border-brand-600 group-has-[:checked]:bg-brand-600 group-has-[:checked]:text-white"
        >
          <Check className="size-3" strokeWidth={3} />
        </span>
      </label>
    </li>
  );
}

function RoleTab({
  role,
  active,
  label,
  count,
}: {
  role: Role;
  active: boolean;
  label: string;
  count: number;
}) {
  return (
    <Link
      href={role === "manager" ? "/" : `/?role=${role}`}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
        active
          ? "bg-surface text-ink-900 shadow-card"
          : "text-ink-500 hover:text-ink-900",
      )}
    >
      {label}
      <span className="text-[11px] tabular-nums text-ink-500">{count}</span>
    </Link>
  );
}

function firstNameOf(user: DemoUser): string {
  return user.fullName.split(" ")[0];
}

/**
 * One rule per account: reveal that account's name in the submit button when
 * its radio is checked. Written as CSS because Tailwind cannot generate
 * classes whose selectors are built at runtime.
 */
function continueLabelRules(accounts: readonly DemoUser[]): string {
  return accounts
    .map(
      (account) =>
        `#signin:has(#account-${account.id}:checked) [data-continue-for="${account.id}"]{display:inline}`,
    )
    .join("");
}

export default async function SignInPage({ searchParams }: PageProps<"/">) {
  const user = await getSessionUser();
  if (user) {
    redirect(homePathFor(user));
  }

  const params = await searchParams;
  const hasError = params?.error === "unknown-user";
  const role: Role = params?.role === "employee" ? "employee" : "manager";
  const accounts = role === "manager" ? DEMO_MANAGERS : DEMO_EMPLOYEES;

  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* Brand panel. Carries the product's purpose, not marketing claims. */}
      <section className="flex flex-col bg-brand-900 px-6 py-10 sm:px-10 lg:px-14 lg:py-14">
        {/* Capped and centred, so the panel does not leave the copy stranded
            against the left edge on a wide monitor. */}
        <div className="flex w-full max-w-lg flex-1 flex-col justify-between gap-10 lg:mx-auto">
          <Logo tone="inverse" />

          <div>
            <h1 className="text-balance text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-white sm:text-[34px]">
              Better conversations. Stronger teams.
            </h1>
            <p className="mt-4 text-[14px] leading-6 text-brand-100">
              Managers score the same three dimensions every month and write
              one piece of written feedback. Employees see their own history,
              how it has moved, and exactly what was said.
            </p>

            {/* What a check-in records. Real product structure, not decoration:
                these are the dimensions and the scale the app actually uses. */}
            <dl className="mt-9 space-y-4 border-t border-white/15 pt-7">
              {(["outputQuality", "attendance", "teamwork"] as const).map(
                (dimension) => (
                  <div key={dimension}>
                    <dt className="text-[13px] font-medium text-white">
                      {DIMENSION_LABELS[dimension]}
                    </dt>
                    <dd className="mt-0.5 text-[12.5px] leading-5 text-brand-200">
                      {DIMENSION_HELP[dimension]}
                    </dd>
                  </div>
                ),
              )}
            </dl>

            <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-brand-200">
              <span className="font-medium text-brand-100">Scored 1–5</span>
              <span aria-hidden className="text-white/25">
                |
              </span>
              <span>
                1 = {SCORE_LABELS[1].toLowerCase()}, 5 ={" "}
                {SCORE_LABELS[5].toLowerCase()}
              </span>
            </p>
          </div>

          <p className="text-[12px] leading-5 text-brand-200/80">
            Internal tool · one review per person per month
          </p>
        </div>
      </section>

      {/* Account selection */}
      <section className="flex items-center justify-center bg-canvas px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
        <div className="w-full max-w-[26rem]">
          <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-ink-900">
            Choose a demo account
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-6 text-ink-500">
            Pick who you want to explore as. You can switch to anyone else at
            any time from the sidebar.
          </p>

          {hasError ? (
            <div className="mt-5">
              <Alert title="That account no longer exists">
                Pick one of the accounts below instead.
              </Alert>
            </div>
          ) : null}

          {/* Role filter. Plain links, so it works without JavaScript — and a
              nav rather than a tablist, because choosing a role navigates
              instead of swapping a panel in place. */}
          <nav
            aria-label="Account type"
            className="mt-6 flex gap-1 rounded-lg bg-surface-muted p-1 ring-1 ring-inset ring-line"
          >
            <RoleTab
              role="manager"
              active={role === "manager"}
              label="Managers"
              count={DEMO_MANAGERS.length}
            />
            <RoleTab
              role="employee"
              active={role === "employee"}
              label="Employees"
              count={DEMO_EMPLOYEES.length}
            />
          </nav>

          <p className="mt-4 text-[12.5px] leading-5 text-ink-500">
            {role === "manager"
              ? "Managers score their direct reports and write the monthly feedback."
              : "Employees read their own history, trends and coaching summary."}
          </p>

          <form id="signin" action={signInAsDemoUser} className="mt-3">
            <fieldset>
              <legend className="sr-only">
                {role === "manager" ? "Manager" : "Employee"} demo accounts
              </legend>
              <ul className="overflow-hidden rounded-card border border-line bg-surface shadow-card [&>li:last-child>label]:border-b-0">
                {accounts.map((account) => (
                  <AccountOption
                    key={account.id}
                    user={account}
                    defaultChecked={account.id === DEFAULT_FOR[role]}
                  />
                ))}
              </ul>
            </fieldset>

            {/* The button names whoever is selected. Done with :has() rather
                than client state so the page stays a Server Component and the
                label is still correct with JavaScript disabled. */}
            <style>{continueLabelRules(accounts)}</style>
            <button
              type="submit"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <span className="flex items-center gap-1">
                Continue as
                {accounts.map((account) => (
                  <span
                    key={account.id}
                    data-continue-for={account.id}
                    className="hidden"
                  >
                    {firstNameOf(account)}
                  </span>
                ))}
              </span>
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>

          <p className="mt-5 border-t border-line pt-5 text-[12px] leading-5 text-ink-500">
            <span className="font-medium text-ink-700">Demo environment.</span>{" "}
            Fictional people and synthetic reviews. Choosing an account signs
            you in — there are no passwords, and this is not production
            authentication.
          </p>
        </div>
      </section>
    </main>
  );
}
