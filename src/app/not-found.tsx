import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-5 py-16">
      <div className="w-full max-w-md space-y-6 rounded-card border border-line bg-surface p-6 shadow-raised">
        <Logo />
        <div className="space-y-2">
          <h1 className="text-lg font-semibold tracking-[-0.02em] text-ink-900">
            Page not found
          </h1>
          <p className="text-[13px] leading-5 text-ink-500">
            That page does not exist. Head back to your dashboard.
          </p>
        </div>
        <Link href="/" className={buttonClasses("primary", "md")}>
          Back to sign-in
        </Link>
      </div>
    </div>
  );
}
