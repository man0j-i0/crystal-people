"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[crystal-people]", error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-5 py-16">
      <div className="w-full max-w-md space-y-6 rounded-card border border-line bg-surface p-6 shadow-raised">
        <Logo />
        <div className="space-y-2">
          <h1 className="text-lg font-semibold tracking-[-0.02em] text-ink-900">
            Something went wrong
          </h1>
          <p className="text-[13px] leading-5 text-ink-500">
            An unexpected error stopped this page from rendering. Trying again
            usually fixes it. If it keeps happening, check that your Supabase
            environment variables are set and that the SQL schema has been run.
          </p>
          {error.digest ? (
            <p className="font-mono text-[11px] text-ink-400">
              Reference: {error.digest}
            </p>
          ) : null}
        </div>
        <Button onClick={reset}>
          <RotateCw className="size-4" aria-hidden />
          Try again
        </Button>
      </div>
    </div>
  );
}
