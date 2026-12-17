import { ShieldCheck, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Role } from "@/lib/types";

/** The product's single, consistent signal of which role you are acting as. */
export function RoleBadge({ role }: { role: Role }) {
  return role === "manager" ? (
    <Badge tone="brand">
      <ShieldCheck className="size-3" aria-hidden />
      Manager
    </Badge>
  ) : (
    <Badge tone="neutral">
      <User className="size-3" aria-hidden />
      Employee
    </Badge>
  );
}
