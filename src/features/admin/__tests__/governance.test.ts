import { describe, it, expect } from "vitest";
import { ROUTE_ROLES } from "@/lib/auth/roles";
import {
  AREA_DEFINITIONS,
  ROLE_DEFINITIONS,
  canAccessAdmin,
  canAccessArea,
} from "../constants/governance";

describe("governance matrix", () => {
  it("covers every area defined in ROUTE_ROLES", () => {
    expect(AREA_DEFINITIONS.map((a) => a.key).sort()).toEqual(Object.keys(ROUTE_ROLES).sort());
  });

  it("lists every role exactly once", () => {
    const roles = ROLE_DEFINITIONS.map((r) => r.role);
    expect(new Set(roles).size).toBe(roles.length);
    expect(roles.sort()).toEqual(["admin", "diretor", "gerente", "procurist", "solicitante"]);
  });

  it("reflects the real route guards", () => {
    expect(canAccessArea("procurist", "compras")).toBe(true);
    expect(canAccessArea("solicitante", "compras")).toBe(false);
    expect(canAccessAdmin("admin")).toBe(true);
    expect(canAccessAdmin("gerente")).toBe(false);
    expect(canAccessAdmin("diretor")).toBe(false);
    expect(canAccessAdmin(undefined)).toBe(false);
  });
});
