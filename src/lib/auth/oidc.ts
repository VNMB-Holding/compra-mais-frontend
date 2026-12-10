import { AUTH_API_URL } from "@/config/env";
import type { IdentityLoginResponse } from "@/lib/auth/api";

/**
 * "Entrar com VNMB": login hospedado no VNMB Identity (OpenID Connect).
 *
 * O Compra+ é um cliente público (sem segredo), então usa PKCE. Depois de receber
 * o `code`, troca por tokens OIDC em /oidc/token e, em seguida, troca o access token
 * OIDC pelo par de tokens antigo em /api/auth/oidc/exchange. Assim o resto do
 * sistema (backend do Compra+ e chamadas à API do Identity) continua igual.
 */

export const OIDC_CLIENT_ID = "compra-mais";
export const OIDC_SCOPE = "openid profile email roles";
export const CALLBACK_PATH = "/login/callback";

const PENDING_KEY = "compra_oidc_pending";
const ID_TOKEN_KEY = "compra_id_token";

interface PendingLogin {
  state: string;
  nonce: string;
  verifier: string;
  redirect: string;
}

function identityUrl(): string {
  return AUTH_API_URL.replace(/\/+$/, "");
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomString(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

export async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

export function redirectUri(): string {
  return `${window.location.origin}${CALLBACK_PATH}`;
}

/** Só aceita caminhos internos, para o retorno do login não levar a outro site. */
export function safeRedirectPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/dashboard";
  }
  if (value === "/login" || value.startsWith("/login/") || value.startsWith("/login?")) {
    return "/dashboard";
  }
  return value;
}

/** Monta a URL da tela de login do Identity e guarda o que o retorno precisa conferir. */
export async function buildAuthorizationUrl(options: {
  redirect?: string | null;
  loginHint?: string | null;
}): Promise<string> {
  const pending: PendingLogin = {
    state: randomString(),
    nonce: randomString(),
    verifier: randomString(),
    redirect: safeRedirectPath(options.redirect),
  };
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));

  const params = new URLSearchParams({
    client_id: OIDC_CLIENT_ID,
    response_type: "code",
    scope: OIDC_SCOPE,
    redirect_uri: redirectUri(),
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: await pkceChallenge(pending.verifier),
    code_challenge_method: "S256",
  });
  if (options.loginHint) params.set("login_hint", options.loginHint);
  return `${identityUrl()}/oidc/auth?${params.toString()}`;
}

export async function startVnmbLogin(
  options: { redirect?: string | null; loginHint?: string | null } = {},
) {
  window.location.assign(await buildAuthorizationUrl(options));
}

export class OidcLoginError extends Error {
  /** Para onde o usuário queria ir, para tentar de novo sem perder o destino. */
  redirect = "/dashboard";

  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "OidcLoginError";
  }
}

const RETRY_KEY = "compra_oidc_retry";

/**
 * Erros técnicos no retorno (código expirado, falha de rede, Identity fora do ar):
 * volta uma vez, sozinho, para a tela do Identity. Na segunda falha seguida,
 * devolve false para a tela mostrar o erro.
 */
export function retryLoginOnce(error: OidcLoginError | null): boolean {
  if (error?.code === "access_denied" || error?.code === "aborted") return false;
  if (sessionStorage.getItem(RETRY_KEY)) return false;
  sessionStorage.setItem(RETRY_KEY, "1");
  void startVnmbLogin({ redirect: error?.redirect });
  return true;
}

export function clearLoginRetry() {
  sessionStorage.removeItem(RETRY_KEY);
}

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Seu usuário não tem acesso ao Compra+. Peça acesso ao administrador.",
  login_required: "Sua sessão expirou. Entre novamente.",
  invalid_state: "O login expirou ou foi aberto em outra aba. Tente entrar novamente.",
  token_error: "O login do VNMB não respondeu como esperado. Tente de novo em alguns minutos.",
  exchange_error: "O login do VNMB não respondeu como esperado. Tente de novo em alguns minutos.",
  server_error:
    "Não conseguimos falar com o login do VNMB. Verifique sua internet e tente de novo.",
};

export function describeOidcError(code: string, fallback?: string): string {
  return ERROR_MESSAGES[code] || fallback || "Não foi possível entrar. Tente novamente.";
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decodeURIComponent(escape(json)));
  } catch {
    return null;
  }
}

/**
 * Trata o retorno do Identity (?code=...&state=...) e devolve a mesma resposta do
 * login antigo, mais o caminho para onde o usuário queria ir.
 */
export async function completeVnmbLogin(
  search: URLSearchParams,
): Promise<{ loginData: IdentityLoginResponse; redirect: string }> {
  const raw = sessionStorage.getItem(PENDING_KEY);
  sessionStorage.removeItem(PENDING_KEY);
  const pending = raw ? (JSON.parse(raw) as PendingLogin) : null;
  try {
    return await finishLogin(search, pending);
  } catch (err) {
    if (err instanceof OidcLoginError && pending) err.redirect = pending.redirect;
    throw err;
  }
}

async function finishLogin(
  search: URLSearchParams,
  pending: PendingLogin | null,
): Promise<{ loginData: IdentityLoginResponse; redirect: string }> {
  const error = search.get("error");
  if (error === "access_denied" && /aborted/i.test(search.get("error_description") || "")) {
    throw new OidcLoginError("Login cancelado.", "aborted");
  }
  if (error) {
    throw new OidcLoginError(
      describeOidcError(error, search.get("error_description") || undefined),
      error,
    );
  }

  const code = search.get("code");
  if (!pending || !code || search.get("state") !== pending.state) {
    throw new OidcLoginError(describeOidcError("invalid_state"), "invalid_state");
  }

  const tokenRes = await fetch(`${identityUrl()}/oidc/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(),
      client_id: OIDC_CLIENT_ID,
      code_verifier: pending.verifier,
    }),
  });
  const tokens = await readJson(tokenRes);
  if (!tokenRes.ok || typeof tokens.access_token !== "string") {
    throw new OidcLoginError(
      describeOidcError(String(tokens.error || "token_error")),
      "token_error",
    );
  }

  const idToken = typeof tokens.id_token === "string" ? tokens.id_token : "";
  if (idToken && decodeJwtPayload(idToken)?.nonce !== pending.nonce) {
    throw new OidcLoginError(describeOidcError("invalid_state"), "invalid_nonce");
  }

  const exchangeRes = await fetch(`${identityUrl()}/api/auth/oidc/exchange`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const loginData = await readJson(exchangeRes);
  if (!exchangeRes.ok || typeof loginData.access_token !== "string") {
    const code = exchangeRes.status === 403 ? "access_denied" : "exchange_error";
    throw new OidcLoginError(describeOidcError(code), code);
  }

  if (idToken) localStorage.setItem(ID_TOKEN_KEY, idToken);
  return { loginData: loginData as unknown as IdentityLoginResponse, redirect: pending.redirect };
}

/**
 * URL que encerra também a sessão no Identity (senão o próximo "Entrar" entra direto).
 * Devolve null quando o login não foi feito pelo Entrar com VNMB.
 */
export function buildLogoutUrl(): string | null {
  if (typeof window === "undefined") return null;
  const idToken = localStorage.getItem(ID_TOKEN_KEY);
  localStorage.removeItem(ID_TOKEN_KEY);
  if (!idToken) return null;
  const params = new URLSearchParams({
    client_id: OIDC_CLIENT_ID,
    id_token_hint: idToken,
    post_logout_redirect_uri: `${window.location.origin}/login`,
  });
  return `${identityUrl()}/oidc/session/end?${params.toString()}`;
}
