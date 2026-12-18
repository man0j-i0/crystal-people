import { cookies } from "next/headers";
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
 * Whether the session cookie should carry the Secure attribute.
 *
 * Decided from server configuration only. An earlier version read
 * x-forwarded-proto, but that header is attacker-supplied unless a trusted
 * proxy overwrites it, so a request carrying `x-forwarded-proto: http` could
 * have downgraded the cookie. Configuration cannot be influenced that way.
 *
 * Secure in production, which is what every real deployment of this app is
 * (Vercel serves HTTPS only). The escape hatch exists because a production
 * build served over plain HTTP — `npm run build && npm start` on a LAN
 * address, say, for testing on a phone — would otherwise set a Secure cookie
 * that the browser drops, making sign-in look broken for no visible reason.
 */
export function shouldUseSecureCookie(): boolean {
  if (process.env.ALLOW_INSECURE_COOKIES === "true") return false;
  return process.env.NODE_ENV === "production";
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
    secure: shouldUseSecureCookie(),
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
