import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";

/**
 * Gate for every signed-in screen.
 *
 * The whole app is per-request by nature (everything depends on who you are
 * signed in as), so this subtree opts out of prerendering rather than
 * pretending a static shell exists.
 */
export const instant = false;

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/");
  }

  return <AppShell user={user}>{children}</AppShell>;
}
