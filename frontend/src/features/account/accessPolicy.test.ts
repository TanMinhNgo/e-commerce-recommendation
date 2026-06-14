import { describe, expect, it } from "vitest";
import { canAccessWorkspace } from "@/features/account/accessPolicy";
import type { ApplicationRole } from "@/features/account/types";

const roles: ApplicationRole[] = ["customer", "shop_staff", "shipper", "admin"];

describe("workspace access policy", () => {
  it("allows every signed-in role to access its account", () => {
    expect(roles.every((role) => canAccessWorkspace(role, "account"))).toBe(true);
  });

  it("limits shop operations to shop staff and admins", () => {
    expect(canAccessWorkspace("customer", "shop")).toBe(false);
    expect(canAccessWorkspace("shipper", "shop")).toBe(false);
    expect(canAccessWorkspace("shop_staff", "shop")).toBe(true);
    expect(canAccessWorkspace("admin", "shop")).toBe(true);
  });

  it("limits admin operations to admins", () => {
    expect(canAccessWorkspace("shop_staff", "admin")).toBe(false);
    expect(canAccessWorkspace("admin", "admin")).toBe(true);
  });
});
