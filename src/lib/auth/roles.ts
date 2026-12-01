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
