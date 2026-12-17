import { redirect } from "next/navigation";
import { KeyRound, ShieldCheck, Sparkles, User } from "lucide-react";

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

export const metadata = { title: "Sign in" };

/**
 * Reads the session cookie to bounce an already signed-in user straight to
 * their dashboard, so this route is per-request by design.
 */
export const instant = false;

function DemoUserButton({ user }: { user: DemoUser }) {
  return (
    <form action={signInAsDemoUser}>
      <input type="hidden" name="userId" value={user.id} />
      <button
        type="submit"
        className="group flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 text-left transition-all duration-150 hover:border-brand-200 hover:bg-brand-50/40 hover:shadow-card"
      >
        <Avatar name={user.fullName} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-ink-900">
            {user.fullName}
          </span>
          <span className="block truncate text-[12px] text-ink-500">
            {user.jobTitle} · {user.demoNote}
          </span>
        </span>
        <span className="shrink-0 text-[12px] font-medium text-brand-600 opacity-0 transition-opacity group-hover:opacity-100">
          Sign in →
        </span>
      </button>
    </form>
  );
}

export default async function SignInPage({ searchParams }: PageProps<"/">) {
  const user = await getSessionUser();
  if (user) {
    redirect(homePathFor(user));
  }

  const params = await searchParams;
  const hasError = params?.error === "unknown-user";

  return (
    <div className="relative min-h-dvh bg-canvas">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-grid [mask-image:linear-gradient(to_bottom,black,transparent)]"
        aria-hidden
      />

      <div className="relative mx-auto grid w-full max-w-5xl gap-10 px-5 py-10 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:py-24">
        <div className="min-w-0 space-y-7">
          <Logo />

          <div className="space-y-3">
            <h1 className="text-balance text-3xl font-semibold tracking-[-0.03em] text-ink-900 sm:text-4xl">
              Monthly check-ins that people actually read.
            </h1>
            <p className="max-w-md text-[15px] leading-6 text-ink-500">
              Managers score three dimensions and write one honest paragraph.
              Employees get the history, the trend, and coaching drawn only from
              what their manager actually wrote.
            </p>
          </div>

          <ul className="space-y-3 text-[13px] leading-5 text-ink-700">
            {[
              {
                icon: ShieldCheck,
                title: "One review per person, per month",
                body: "Enforced by a database constraint, not just the form.",
              },
              {
                icon: Sparkles,
                title: "AI Growth Coach",
                body: "Summarises real review history; it never sets scores or makes employment decisions.",
              },
              {
                icon: KeyRound,
                title: "Demo sign-in",
                body: "Pick any account below — no passwords. Switch users any time from the sidebar.",
              },
            ].map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface text-brand-600 ring-1 ring-inset ring-line">
                  <Icon className="size-3.5" aria-hidden />
                </span>
                {/* min-w-0 so long copy wraps instead of forcing the flex row wide */}
                <span className="min-w-0">
                  <strong className="font-semibold text-ink-900">{title}</strong>
                  <br />
                  <span className="text-ink-500">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 space-y-5">
          {hasError ? (
            <Alert title="That demo account no longer exists">
              Pick one of the accounts below instead.
            </Alert>
          ) : null}

          <div className="rounded-card border border-line bg-surface-muted p-4 shadow-card sm:p-5">
            <div className="space-y-5">
              <section className="space-y-2.5">
                <header className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-brand-600" aria-hidden />
                  <h2 className="text-[13px] font-semibold text-ink-900">
                    Managers
                  </h2>
                  <span className="text-[12px] text-ink-400">
                    score and comment
                  </span>
                </header>
                <div className="space-y-2">
                  {DEMO_MANAGERS.map((manager) => (
                    <DemoUserButton key={manager.id} user={manager} />
                  ))}
                </div>
              </section>

              <section className="space-y-2.5">
                <header className="flex items-center gap-2">
                  <User className="size-4 text-ink-400" aria-hidden />
                  <h2 className="text-[13px] font-semibold text-ink-900">
                    Employees
                  </h2>
                  <span className="text-[12px] text-ink-400">
                    view own history
                  </span>
                </header>
                <div className="space-y-2">
                  {DEMO_EMPLOYEES.map((employee) => (
                    <DemoUserButton key={employee.id} user={employee} />
                  ))}
                </div>
              </section>
            </div>
          </div>

          <p className="px-1 text-[12px] leading-5 text-ink-400">
            This is a prototype. Sign-in is a hardcoded demo user picker with no
            passwords and is <strong className="font-semibold">not</strong>{" "}
            production authentication — see{" "}
            <span className="font-medium text-ink-500">About this demo</span>{" "}
            once you are in.
          </p>
        </div>
      </div>
    </div>
  );
}
