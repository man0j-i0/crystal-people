import type { ReactNode } from "react";

import { DEMO_USERS, type DemoUser } from "@/lib/auth/demo-users";
import { Logo } from "@/components/layout/logo";
import { Nav } from "@/components/layout/nav";
import { UserSwitcher } from "@/components/layout/user-switcher";
import { RoleBadge } from "@/components/layout/role-badge";

/**
 * Application chrome: a fixed sidebar on desktop, a stacked header on mobile.
 *
 * The signed-in demo user is resolved by the layout above and passed in, so
 * this component stays a pure presentational shell.
 */
export function AppShell({
  user,
  children,
}: {
  user: DemoUser;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      {/* Mobile header */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-sm lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <div className="w-[13.5rem] max-w-[55%]">
            <UserSwitcher currentUser={user} users={DEMO_USERS} />
          </div>
        </div>
        <div className="border-t border-line px-2 py-1.5">
          <Nav role={user.role} orientation="horizontal" />
        </div>
      </header>

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="px-4 py-5">
          <Logo />
        </div>

        <div className="flex-1 px-3">
          <Nav role={user.role} />
        </div>

        <div className="space-y-2 border-t border-line p-3">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
              Signed in as
            </span>
            <RoleBadge role={user.role} />
          </div>
          <UserSwitcher currentUser={user} users={DEMO_USERS} />
        </div>
      </aside>

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

/** Consistent page heading used by every screen inside the shell. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line bg-surface px-5 py-5 sm:px-8 sm:py-6">
      <div className="min-w-0 space-y-1">
        {eyebrow ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-600">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink-900 sm:text-[22px]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-[13px] leading-5 text-ink-500">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}
