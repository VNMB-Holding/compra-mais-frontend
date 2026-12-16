import { describe, it, expect } from "vitest";
import { ACTION_ROLES, hasAnyRole } from "@/lib/auth/roles";

describe("hasAnyRole", () => {
  it("aceita pelo perfil principal", () => {
    expect(hasAnyRole({ role: "admin" }, ACTION_ROLES.reviewObraRequest)).toBe(true);
    expect(hasAnyRole({ role: "procurist" }, ACTION_ROLES.reviewObraRequest)).toBe(true);
  });

  it("aceita por um perfil secundário do Identity, como o backend", () => {
    expect(
      hasAnyRole({ role: "diretor", roles: ["Diretor", "Compradora"] }, ACTION_ROLES.reviewObraRequest),
    ).toBe(true);
  });

  it("recusa quem não tem o perfil ou não está logado", () => {
    expect(hasAnyRole({ role: "gerente", roles: ["gerente"] }, ACTION_ROLES.reviewObraRequest)).toBe(false);
    expect(hasAnyRole({ role: "solicitante", roles: ["qualquer"] }, ["solicitante"])).toBe(true);
    expect(hasAnyRole({ role: "gerente", roles: ["desconhecido"] }, ["solicitante"])).toBe(false);
    expect(hasAnyRole(null, ACTION_ROLES.reviewObraRequest)).toBe(false);
  });
});
