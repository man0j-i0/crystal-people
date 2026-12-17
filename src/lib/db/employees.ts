import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/server";
import { toPerson } from "@/lib/db/mappers";
import {
  DatabaseError,
  PG_UNDEFINED_TABLE,
  SchemaMissingError,
  isPostgrestError,
} from "@/lib/db/errors";
import type { EmployeeRow, Person } from "@/lib/types";

const EMPLOYEE_COLUMNS =
  "id, full_name, email, role, job_title, department, manager_id, created_at";

function rethrow(error: unknown, context: string): never {
  if (isPostgrestError(error)) {
    if (error.code === PG_UNDEFINED_TABLE) throw new SchemaMissingError();
    throw new DatabaseError(`${context}: ${error.message}`, error.code);
  }
  throw new DatabaseError(`${context}: unexpected error`);
}

/** Every employee reporting to the given manager, ordered by name. */
export async function listTeamMembers(managerId: string): Promise<Person[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("employees")
    .select(EMPLOYEE_COLUMNS)
    .eq("manager_id", managerId)
    .eq("role", "employee")
    .order("full_name", { ascending: true });

  if (error) rethrow(error, "Failed to load team members");
  return (data as EmployeeRow[]).map(toPerson);
}

export async function getEmployeeById(id: string): Promise<Person | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("employees")
    .select(EMPLOYEE_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) rethrow(error, "Failed to load employee");
  return data ? toPerson(data as EmployeeRow) : null;
}

/**
 * Authorisation check for the manager flows: is this employee on this
 * manager's team? Called on the server before any write.
 */
export async function isDirectReport(
  managerId: string,
  employeeId: string,
): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("employees")
    .select("id")
    .eq("id", employeeId)
    .eq("manager_id", managerId)
    .maybeSingle();

  if (error) rethrow(error, "Failed to verify reporting line");
  return data !== null;
}
