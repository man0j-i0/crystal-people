"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LineChart, Users } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { Role } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: typeof Users;
}

function itemsFor(role: Role): NavItem[] {
  const primary: NavItem =
    role === "manager"
      ? { href: "/manager", label: "Team overview", icon: Users }
      : { href: "/me", label: "My reviews", icon: LineChart };

  return [primary, { href: "/about", label: "About this demo", icon: BookOpen }];
}

export function Nav({
  role,
  orientation = "vertical",
}: {
  role: Role;
  orientation?: "vertical" | "horizontal";
}) {
  const pathname = usePathname();
  const items = itemsFor(role);

  return (
    <nav
      aria-label="Main"
      className={cn(
        orientation === "vertical"
          ? "flex flex-col gap-0.5"
          : "flex items-center gap-1 overflow-x-auto",
      )}
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || (href !== "/about" && pathname.startsWith(href));

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
              active
                ? "bg-brand-50 text-brand-700"
                : "text-ink-500 hover:bg-surface-muted hover:text-ink-900",
            )}
          >
            <Icon
              className={cn(
                "size-4 shrink-0",
                active ? "text-brand-600" : "text-ink-400",
              )}
              aria-hidden
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
