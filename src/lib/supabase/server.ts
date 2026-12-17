import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client.
 *
 * `server-only` makes importing this file from a Client Component a build
 * error, which is the guarantee that the service-role key never reaches the
 * browser. Nothing in `src/components/**` imports it; all database access goes
 * through `src/lib/db/*`, which is only ever called from server code.
 */

export class SupabaseNotConfiguredError extends Error {
  constructor(missing: string[]) {
    super(
      `Supabase is not configured. Missing environment variable(s): ${missing.join(
        ", ",
      )}. Copy .env.example to .env.local and fill them in.`,
    );
    this.name = "SupabaseNotConfiguredError";
  }
}

export function isSupabaseConfigured(): boolean {
  return missingSupabaseEnv().length === 0;
}

export function missingSupabaseEnv(): string[] {
  const missing: string[] = [];
  if (!process.env.SUPABASE_URL) missing.push("SUPABASE_URL");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  return missing;
}

let client: SupabaseClient | null = null;

/**
 * Returns a lazily-created singleton client.
 *
 * Created lazily (rather than at module scope) so that `next build` can
 * prerender static shells without the environment being present, and so the UI
 * can render a "configuration required" state instead of crashing.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const missing = missingSupabaseEnv();
  if (missing.length > 0) {
    throw new SupabaseNotConfiguredError(missing);
  }

  if (!client) {
    client = createClient(
      process.env.SUPABASE_URL as string,
      process.env.SUPABASE_SERVICE_ROLE_KEY as string,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
        global: {
          headers: { "x-application-name": "crystal-people-lite" },
        },
      },
    );
  }

  return client;
}
