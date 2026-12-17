"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import {
  clearSessionUser,
  homePathFor,
  setSessionUser,
} from "@/lib/auth/session";
import { findDemoUser } from "@/lib/auth/demo-users";

/**
 * Server Actions backing the demo sign-in and the user switcher.
 *
 * Switching users is a cookie write plus a redirect to that role's home page,
 * which keeps "change who I am" to one click anywhere in the app.
 */

export async function signInAsDemoUser(formData: FormData): Promise<void> {
  const userId = String(formData.get("userId") ?? "");
  const user = findDemoUser(userId);

  if (!user) {
    redirect("/?error=unknown-user");
  }

  await setSessionUser(user.id);
  revalidatePath("/", "layout");
  redirect(homePathFor(user));
}

export async function signOut(): Promise<void> {
  await clearSessionUser();
  revalidatePath("/", "layout");
  redirect("/");
}
