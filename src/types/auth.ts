import type { IdentityLoginResponse } from "@/lib/auth/api";

export type UserRole = "procurist" | "solicitante" | "gerente" | "diretor" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roles?: string[];
  scopes?: string[];
  department?: string;
  avatar?: string;
  accessToken?: string;
  refreshToken?: string;
  tenantId?: string;
  tenantName?: string;
  availableTenants?: { id: string; name: string; type?: "Matriz" | "Filial" }[];
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<User>;
  faceLogin: (faceImage: string, email?: string) => Promise<User>;
  /** Conclui o "Entrar com VNMB" com a resposta de /api/auth/oidc/exchange. */
  completeVnmbLogin: (loginData: IdentityLoginResponse) => Promise<User>;
  logout: () => void;
  /** Sai do Compra+ e do VNMB Identity (volta para /login). */
  signOut: () => void;
}
