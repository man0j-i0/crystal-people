import type { Role } from "@/lib/types";

/**
 * DEMO AUTHENTICATION ONLY.
 *
 * The assignment explicitly permits hardcoded users, so this file is the whole
 * "user directory". There are no passwords and no credential checks: picking a
 * user from the sign-in screen sets a plain cookie holding that user's id.
 *
 * This is NOT production authentication. See README → "Security model" for what
 * a real deployment needs (Supabase Auth + per-user Row Level Security).
 *
 * The `id` values intentionally match the primary keys in `supabase/seed.sql`
 * so a demo user maps onto a real `employees` row.
 */
export interface DemoUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  jobTitle: string;
  department: string;
  /** Short note shown on the sign-in card to guide evaluation. */
  demoNote: string;
}

export const DEMO_USERS: readonly DemoUser[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    fullName: "Priya Raghavan",
    email: "priya.raghavan@crystal.example",
    role: "manager",
    jobTitle: "Engineering Manager",
    department: "Engineering",
    demoNote: "Manages 4 engineers with six months of review history",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    fullName: "Daniel Osei",
    email: "daniel.osei@crystal.example",
    role: "manager",
    jobTitle: "Design Lead",
    department: "Design",
    demoNote: "Manages 1 designer — a smaller team to compare against",
  },
  {
    id: "20000000-0000-4000-8000-000000000001",
    fullName: "Aarav Mehta",
    email: "aarav.mehta@crystal.example",
    role: "employee",
    jobTitle: "Software Engineer II",
    department: "Engineering",
    demoNote: "Six months of steadily improving scores",
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    fullName: "Lena Fischer",
    email: "lena.fischer@crystal.example",
    role: "employee",
    jobTitle: "Senior Software Engineer",
    department: "Engineering",
    demoNote: "Consistently high performer",
  },
  {
    id: "20000000-0000-4000-8000-000000000003",
    fullName: "Marcus Hale",
    email: "marcus.hale@crystal.example",
    role: "employee",
    jobTitle: "Software Engineer I",
    department: "Engineering",
    demoNote: "Strong output, a recurring attendance pattern",
  },
  {
    id: "20000000-0000-4000-8000-000000000004",
    fullName: "Noah Bergström",
    email: "noah.bergstrom@crystal.example",
    role: "employee",
    jobTitle: "Software Engineer I",
    department: "Engineering",
    demoNote: "New joiner with no reviews yet — exercises empty states",
  },
  {
    id: "20000000-0000-4000-8000-000000000005",
    fullName: "Sofia Duarte",
    email: "sofia.duarte@crystal.example",
    role: "employee",
    jobTitle: "Product Designer",
    department: "Design",
    demoNote: "A single review — exercises the short-history path",
  },
];

export const DEMO_MANAGERS = DEMO_USERS.filter((u) => u.role === "manager");
export const DEMO_EMPLOYEES = DEMO_USERS.filter((u) => u.role === "employee");

export function findDemoUser(id: string | undefined | null): DemoUser | null {
  if (!id) return null;
  return DEMO_USERS.find((user) => user.id === id) ?? null;
}
