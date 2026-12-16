import { UserRole } from "@/types/auth";

export const ROUTE_ROLES = {
  dashboard: ["procurist", "gerente", "diretor", "admin"] as UserRole[],
  compras: ["procurist", "gerente", "diretor", "admin"] as UserRole[],
  obras: ["procurist", "gerente", "diretor", "admin"] as UserRole[],
  fornecedores: ["procurist", "gerente", "diretor", "admin"] as UserRole[],
  solicitacoesRapidas: ["solicitante"] as UserRole[],
  admin: ["admin"] as UserRole[],
};

export function mapApiRole(roles: string[]): UserRole {
  if (!roles || roles.length === 0) return "solicitante";
  const normalized = roles.map((r) => r.toLowerCase().trim());
  if (normalized.some((r) => r === "admin" || r === "administrator" || r === "administrador")) {
    return "admin";
  }
  if (normalized.some((r) => r === "diretor" || r === "director")) {
    return "diretor";
  }
  if (normalized.some((r) => r === "gerente" || r === "manager")) {
    return "gerente";
  }
  if (
    normalized.some(
      (r) =>
        r === "procurist" ||
        r === "procurista" ||
        r === "comprador" ||
        r === "compradora" ||
        r === "comprador especialista" ||
        r === "compradora especialista" ||
        r === "comprador_especialista" ||
        r === "compradora_especialista" ||
        r === "buyer" ||
        r === "procurement" ||
        r.includes("comprador") ||
        r.includes("compradora"),
    )
  ) {
    return "procurist";
  }
  return "solicitante";
}

/** Ações que o backend restringe por perfil (mesmos @Roles do backend). */
export const ACTION_ROLES = {
  reviewObraRequest: ["procurist", "admin"] as UserRole[],
};

/**
 * true se o usuário tem algum dos perfis. Considera todos os perfis do Identity
 * (user.roles), como o backend faz, e não só o perfil principal (user.role).
 */
export function hasAnyRole(
  user: { role?: UserRole; roles?: string[] } | null | undefined,
  allowed: UserRole[],
): boolean {
  if (!user) return false;
  if (user.role && allowed.includes(user.role)) return true;
  return (user.roles || []).some((r) => {
    const mapped = mapApiRole([r]);
    return mapped !== "solicitante" && allowed.includes(mapped);
  });
}
