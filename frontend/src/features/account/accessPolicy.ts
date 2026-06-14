import type { ApplicationRole } from "@/features/account/types";

export type ProtectedWorkspace = "account" | "admin" | "shop";

export const canAccessWorkspace = (
  role: ApplicationRole,
  workspace: ProtectedWorkspace,
): boolean => {
  if (workspace === "account") {
    return true;
  }
  if (workspace === "admin") {
    return role === "admin";
  }
  return role === "shop_staff" || role === "admin";
};
