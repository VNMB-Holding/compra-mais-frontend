import { ROUTE_ROLES } from "@/lib/auth/roles";
import type { UserRole } from "@/types/auth";

export interface RoleDefinition {
  role: UserRole;
  label: string;
  description: string;
  icon: string;
}

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    role: "admin",
    label: "Administrador",
    description: "Configura empresas, alçadas e governança da plataforma.",
    icon: "shield-tick",
  },
  {
    role: "diretor",
    label: "Diretor",
    description: "Acompanha compras e indicadores de todas as áreas.",
    icon: "briefcase-01",
  },
  {
    role: "gerente",
    label: "Gerente",
    description: "Acompanha compras e indicadores das suas unidades.",
    icon: "users-01",
  },
  {
    role: "procurist",
    label: "Comprador(a)",
    description: "Opera solicitações, cotações, pedidos e fornecedores.",
    icon: "shopping-cart-01",
  },
  {
    role: "solicitante",
    label: "Solicitante",
    description: "Abre solicitações rápidas de materiais e serviços.",
    icon: "user-01",
  },
];

export interface AreaDefinition {
  key: keyof typeof ROUTE_ROLES;
  label: string;
}

export const AREA_DEFINITIONS: AreaDefinition[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "compras", label: "Compras" },
  { key: "obras", label: "Obras" },
  { key: "fornecedores", label: "Fornecedores" },
  { key: "solicitacoesRapidas", label: "Solicitação rápida" },
  { key: "admin", label: "Administração" },
];

export function canAccessArea(role: UserRole, area: keyof typeof ROUTE_ROLES): boolean {
  return ROUTE_ROLES[area].includes(role);
}

export function canAccessAdmin(role?: UserRole | null): boolean {
  return !!role && canAccessArea(role, "admin");
}
