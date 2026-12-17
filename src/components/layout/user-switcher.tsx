"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check, ChevronsUpDown, LogOut, ShieldCheck, User } from "lucide-react";

import { signInAsDemoUser, signOut } from "@/lib/auth/actions";
import type { DemoUser } from "@/lib/auth/demo-users";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils/cn";

/**
 * Demo user switcher.
 *
 * Evaluating this app means hopping between a manager and several employees, so
 * switching is one click from every screen rather than a sign-out/sign-in
 * round trip. Each option posts to a Server Action that rewrites the session
 * cookie and redirects to that role's home page.
 */
export function UserSwitcher({
  currentUser,
  users,
}: {
  currentUser: DemoUser;
  users: readonly DemoUser[];
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const managers = users.filter((user) => user.role === "manager");
  const employees = users.filter((user) => user.role === "employee");

  const switchTo = (userId: string) => {
    if (userId === currentUser.id) {
      setOpen(false);
      return;
    }
    const formData = new FormData();
    formData.set("userId", userId);
    startTransition(async () => {
      await signInAsDemoUser(formData);
    });
  };

  const renderGroup = (label: string, group: readonly DemoUser[]) => (
    <div className="py-1">
      <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
        {label}
      </p>
      {group.map((user) => {
        const active = user.id === currentUser.id;
        return (
          <button
            key={user.id}
            type="button"
            role="menuitemradio"
            aria-checked={active}
            disabled={isPending}
            onClick={() => switchTo(user.id)}
            className={cn(
              "flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors",
              active ? "bg-brand-50" : "hover:bg-surface-muted",
              isPending && "opacity-60",
            )}
          >
            <Avatar name={user.fullName} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink-900">
                {user.fullName}
              </span>
              <span className="block truncate text-[11px] text-ink-500">
                {user.demoNote}
              </span>
            </span>
            {active ? (
              <Check className="size-4 shrink-0 text-brand-600" aria-hidden />
            ) : null}
          </button>
        );
      })}
    </div>
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5 py-2 text-left transition-colors hover:bg-surface-muted",
          open && "bg-surface-muted",
        )}
      >
        <Avatar name={currentUser.fullName} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-ink-900">
            {currentUser.fullName}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-ink-500">
            {currentUser.role === "manager" ? (
              <ShieldCheck className="size-3" aria-hidden />
            ) : (
              <User className="size-3" aria-hidden />
            )}
            {currentUser.role === "manager" ? "Manager" : "Employee"}
          </span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-ink-400" aria-hidden />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Switch demo user"
          className="absolute left-0 z-50 w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-card border border-line bg-surface shadow-pop top-full mt-2 lg:bottom-full lg:top-auto lg:mb-2 lg:mt-0"
        >
          <p className="border-b border-line bg-surface-muted px-3 py-2 text-[11px] leading-4 text-ink-500">
            Demo accounts — no password required.
          </p>
          <div className="max-h-[22rem] overflow-y-auto">
            {renderGroup("Managers", managers)}
            <div className="border-t border-line" />
            {renderGroup("Employees", employees)}
          </div>
          <form
            action={signOut}
            className="border-t border-line bg-surface-muted"
          >
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2 px-3 py-2.5 text-[13px] font-medium text-ink-500 transition-colors hover:bg-canvas hover:text-ink-900"
            >
              <LogOut className="size-3.5" aria-hidden />
              Back to sign-in
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
