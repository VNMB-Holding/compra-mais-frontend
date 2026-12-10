import { createHash } from "node:crypto";
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import {
  buildAuthorizationUrl,
  buildLogoutUrl,
  completeVnmbLogin,
  OidcLoginError,
  pkceChallenge,
  safeRedirectPath,
} from "@/lib/auth/oidc";

function pending() {
  return JSON.parse(sessionStorage.getItem("compra_oidc_pending") || "null");
}

function idToken(payload: Record<string, unknown>) {
  const enc = (o: unknown) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  return `${enc({ alg: "RS256" })}.${enc(payload)}.sig`;
}

const loginData = {
  access_token: "legacy.jwt.token",
  refresh_token: "r1",
  token_type: "Bearer",
  expires_in: "1h",
  user: { id: "u1", name: "Ana", email: "ana@vnmb.com", roles: ["Comprador"] },
};

describe("Entrar com VNMB (oidc)", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("safeRedirectPath só aceita caminhos internos", () => {
    expect(safeRedirectPath("/compras")).toBe("/compras");
    expect(safeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/login/callback")).toBe("/dashboard");
    expect(safeRedirectPath(null)).toBe("/dashboard");
  });

  it("pkceChallenge é o SHA-256 em base64url (S256)", async () => {
    const verifier = "dBjftJeZ4CVP-mJ92K9qJl6czMFz4AQ2cHE2Pc7qQ2A";
    expect(await pkceChallenge(verifier)).toBe(
      createHash("sha256").update(verifier).digest("base64url"),
    );
  });

  it("monta a URL de login com PKCE e guarda state/nonce", async () => {
    const url = new URL(
      await buildAuthorizationUrl({ redirect: "/compras", loginHint: "ana@vnmb.com" }),
    );
    expect(url.pathname).toBe("/oidc/auth");
    expect(url.searchParams.get("client_id")).toBe("compra-mais");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("redirect_uri")).toBe(`${window.location.origin}/login/callback`);
    expect(url.searchParams.get("login_hint")).toBe("ana@vnmb.com");
    const p = pending();
    expect(url.searchParams.get("state")).toBe(p.state);
    expect(url.searchParams.get("nonce")).toBe(p.nonce);
    expect(url.searchParams.get("code_challenge")).toBe(await pkceChallenge(p.verifier));
    expect(p.redirect).toBe("/compras");
  });

  it("troca o código e o token OIDC pelo login antigo", async () => {
    await buildAuthorizationUrl({ redirect: "/compras" });
    const p = pending();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access_token: "oidc-at", id_token: idToken({ nonce: p.nonce }) }),
          {
            status: 200,
          },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(loginData), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await completeVnmbLogin(new URLSearchParams({ code: "c1", state: p.state }));
    expect(result.redirect).toBe("/compras");
    expect(result.loginData.access_token).toBe("legacy.jwt.token");

    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0];
    expect(tokenUrl).toMatch(/\/oidc\/token$/);
    const body = tokenInit.body as URLSearchParams;
    expect(body.get("code")).toBe("c1");
    expect(body.get("code_verifier")).toBe(p.verifier);
    expect(body.get("client_id")).toBe("compra-mais");

    const [exchangeUrl, exchangeInit] = fetchMock.mock.calls[1];
    expect(exchangeUrl).toMatch(/\/api\/auth\/oidc\/exchange$/);
    expect(exchangeInit.headers.Authorization).toBe("Bearer oidc-at");

    expect(pending()).toBeNull();
    expect(buildLogoutUrl()).toMatch(/\/oidc\/session\/end\?client_id=compra-mais&id_token_hint=/);
    expect(buildLogoutUrl()).toBeNull();
  });

  it("recusa state diferente sem chamar o Identity", async () => {
    await buildAuthorizationUrl({});
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      completeVnmbLogin(new URLSearchParams({ code: "c1", state: "outro" })),
    ).rejects.toThrow(OidcLoginError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("recusa id_token com nonce diferente", async () => {
    await buildAuthorizationUrl({});
    const p = pending();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "a", id_token: idToken({ nonce: "x" }) }), {
          status: 200,
        }),
      ),
    );
    await expect(
      completeVnmbLogin(new URLSearchParams({ code: "c", state: p.state })),
    ).rejects.toMatchObject({
      code: "invalid_nonce",
    });
  });

  it("mostra mensagem amigável quando o usuário não tem acesso", async () => {
    await buildAuthorizationUrl({});
    await expect(
      completeVnmbLogin(
        new URLSearchParams({ error: "access_denied", error_description: "User has no access" }),
      ),
    ).rejects.toThrow(/não tem acesso ao Compra\+/);

    await buildAuthorizationUrl({});
    const p = pending();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "a" }), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({ message: "no" }), { status: 403 })),
    );
    await expect(
      completeVnmbLogin(new URLSearchParams({ code: "c", state: p.state })),
    ).rejects.toMatchObject({
      code: "access_denied",
    });
  });
});

describe("tentativa automática no retorno", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("volta sozinho para o Identity só uma vez em erro técnico", async () => {
    const { retryLoginOnce, clearLoginRetry } = await import("@/lib/auth/oidc");
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign, origin: window.location.origin });
    const err = new OidcLoginError("x", "exchange_error");
    err.redirect = "/compras";
    expect(retryLoginOnce(err)).toBe(true);
    expect(retryLoginOnce(err)).toBe(false);
    clearLoginRetry();
    expect(retryLoginOnce(null)).toBe(true);
    vi.unstubAllGlobals();
  });

  it("não repete quando a conta não tem acesso ou o login foi cancelado", async () => {
    const { retryLoginOnce } = await import("@/lib/auth/oidc");
    expect(retryLoginOnce(new OidcLoginError("x", "access_denied"))).toBe(false);
    expect(retryLoginOnce(new OidcLoginError("x", "aborted"))).toBe(false);
  });

  it("guarda o destino no erro e reconhece o cancelamento", async () => {
    await buildAuthorizationUrl({ redirect: "/compras" });
    await expect(
      completeVnmbLogin(
        new URLSearchParams({
          error: "access_denied",
          error_description: "End-User aborted interaction",
        }),
      ),
    ).rejects.toMatchObject({ code: "aborted", redirect: "/compras" });
  });
});
