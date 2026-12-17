import "server-only";

import { DatabaseError, SchemaMissingError } from "@/lib/db/errors";
import { SupabaseNotConfiguredError } from "@/lib/supabase/server";

export type LoadResult<T> =
  | { ok: true; data: T }
  | { ok: false; kind: "setup" | "error"; message: string };

/**
 * Runs a data-access call and turns failures into something a server component
 * can render.
 *
 * Pages use this instead of letting the error bubble to `error.tsx`, because a
 * missing environment variable is a setup problem with a known fix, not a
 * crash — and an evaluator should be told which one they are looking at.
 */
export async function load<T>(
  query: () => Promise<T>,
): Promise<LoadResult<T>> {
  try {
    return { ok: true, data: await query() };
  } catch (error) {
    if (
      error instanceof SupabaseNotConfiguredError ||
      error instanceof SchemaMissingError
    ) {
      return { ok: false, kind: "setup", message: error.message };
    }

    if (error instanceof DatabaseError) {
      console.error("[db]", error.message);
      return {
        ok: false,
        kind: "error",
        message:
          "The database could not be reached. Check your Supabase project is running, then reload.",
      };
    }

    console.error("[db] unexpected", error);
    return {
      ok: false,
      kind: "error",
      message: "Something went wrong loading this data. Please reload.",
    };
  }
}
