import { cookies, headers } from "next/headers";
import { cache } from "react";
import { DEMO_USERS, findDemoUser, type DemoUser } from "@/lib/auth/demo-users";

export const SESSION_COOKIE = "cp_demo_user";

/** One month of cookie lifetime is plenty for a prototype. */
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

/**
 * Reads the demo session from the request cookie.
 *
 * `cache` dedupes the cookie read within a single render pass so a layout and
 * its pages can all ask for the current user without extra work.
 */
export const getSessionUser = cache(async (): Promise<DemoUser | null> => {
  const store = await cookies();
  return findDemoUser(store.get(SESSION_COOKIE)?.value);
});

/** Throws when there is no session — used by server code that requires a user. */
export async function requireSessionUser(): Promise<DemoUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("No demo user selected");
  }
  return user;
}

/**
 * Whether the current request arrived over HTTPS.
 *
 * Keying `secure` off NODE_ENV instead would mark the cookie Secure on a
 * production build served over plain HTTP — `npm run build && npm start` on
 * localhost — and the browser would silently drop it, so sign-in would appear
 * to do nothing. A proxy that terminates TLS (Vercel and most hosts) sets
 * x-forwarded-proto, which is what we read.
 */
async function isHttpsRequest(): Promise<boolean> {
  const forwarded = (await headers()).get("x-forwarded-proto");
  return forwarded?.split(",")[0].trim() === "https";
}

export async function setSessionUser(userId: string): Promise<DemoUser> {
  const user = findDemoUser(userId);
  if (!user) {
    throw new Error(`Unknown demo user: ${userId}`);
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
    secure: await isHttpsRequest(),
  });

  return user;
}

export async function clearSessionUser(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export function homePathFor(user: DemoUser): string {
  return user.role === "manager" ? "/manager" : "/me";
}

export { DEMO_USERS };
export type { DemoUser };
