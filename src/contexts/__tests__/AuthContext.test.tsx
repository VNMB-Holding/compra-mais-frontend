import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import { AuthProvider } from "../AuthContext";
import { useAuth } from "@/hooks/useAuth";
import * as authApi from "@/lib/auth/api";
import * as sessionMod from "@/lib/auth/session";
import * as apiClientMod from "@/lib/api-client";

vi.mock("@/lib/auth/api", () => ({
  loginApi: vi.fn(),
  faceLoginApi: vi.fn(),
  getTenantsApi: vi.fn(),
  getUserByIdApi: vi.fn(),
  logoutApi: vi.fn(),
  refreshTokenApi: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  saveSession: vi.fn(),
  loadStoredSession: vi.fn(),
  clearSession: vi.fn(),
}));

function makeJwt(expSecondsFromNow: number): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }),
  );
  return `${header}.${payload}.sig`;
}

function TestConsumer() {
  const { user, isAuthenticated, isLoading, login, faceLogin, logout } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="auth">{String(isAuthenticated)}</span>
      <span data-testid="user">{user ? `${user.name}|${user.tenantName}` : "none"}</span>
      <span data-testid="role">{user?.role ?? "none"}</span>
      <button onClick={() => login("a@b.com", "123")}>Login</button>
      <button onClick={() => faceLogin("img-data", "a@b.com")}>FaceLogin</button>
      <button onClick={() => logout()}>Logout</button>
    </div>
  );
}

describe("AuthContext & useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(sessionMod.loadStoredSession).mockReturnValue(null);
    vi.mocked(authApi.getUserByIdApi).mockResolvedValue({
      id: "u1",
      tenant_id: "t1",
      avatar_url: "https://example.com/a.png",
    } as any);
    vi.mocked(authApi.getTenantsApi).mockResolvedValue([
      { id: "t1", name: "Unidade 1", type: "Matriz" },
    ] as any);
    vi.mocked(authApi.logoutApi).mockResolvedValue(undefined as any);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("throws when useAuth is used outside AuthProvider", () => {
    const Bad = () => {
      useAuth();
      return null;
    };
    expect(() => render(<Bad />)).toThrow("useAuth must be used within an AuthProvider");
  });

  it("restores stored session and enriches user data", async () => {
    const token = makeJwt(3600);
    vi.mocked(sessionMod.loadStoredSession).mockReturnValue({
      accessToken: token,
      refreshToken: "ref-1",
      user: {
        id: "u1",
        name: "Maria",
        email: "m@b.com",
        role: "ADMIN",
        roles: ["Admin"],
        scopes: ["read"],
        tenantId: "t1",
      } as any,
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("auth").textContent).toBe("true");
    expect(screen.getByTestId("user").textContent).toBe("Maria|Unidade 1");
    expect(sessionMod.saveSession).toHaveBeenCalled();
  });

  it("handles login, faceLogin, and logout", async () => {
    const token = makeJwt(3600);
    vi.mocked(authApi.loginApi).mockResolvedValue({
      access_token: token,
      refresh_token: "ref-login",
      user: {
        id: "u1",
        name: "João",
        email: "j@b.com",
        roles: [],
        scopes: [],
        tenant_id: "t1",
      },
    } as any);
    vi.mocked(authApi.faceLoginApi).mockResolvedValue({
      access_token: token,
      refresh_token: "ref-face",
      user: {
        id: "u2",
        name: "Ana",
        email: "a@b.com",
        roles: ["Buyer"],
        scopes: ["read"],
        tenant_id: "t1",
      },
    } as any);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("auth").textContent).toBe("false");

    await act(async () => {
      screen.getByText("Login").click();
    });
    expect(screen.getByTestId("user").textContent).toBe("João|Unidade 1");
    expect(screen.getByTestId("auth").textContent).toBe("true");
    // Usuário sem papéis no Identity não pode virar admin.
    expect(screen.getByTestId("role").textContent).toBe("solicitante");

    await act(async () => {
      screen.getByText("FaceLogin").click();
    });
    expect(screen.getByTestId("user").textContent).toBe("Ana|Unidade 1");

    await act(async () => {
      screen.getByText("Logout").click();
    });
    expect(authApi.logoutApi).toHaveBeenCalledWith("ref-face");
    expect(sessionMod.clearSession).toHaveBeenCalled();
    expect(screen.getByTestId("auth").textContent).toBe("false");
  });

  it("refreshes token via registered refreshHandler and visibilitychange", async () => {
    const refreshSpy = vi.spyOn(apiClientMod, "setRefreshHandler");
    const expiringToken = makeJwt(60); // < 5 min
    vi.mocked(sessionMod.loadStoredSession).mockReturnValue({
      accessToken: expiringToken,
      refreshToken: "ref-exp",
      user: { id: "u1", name: "Maria", email: "m@b.com", role: "ADMIN" } as any,
    });
    vi.mocked(authApi.refreshTokenApi).mockResolvedValue({
      access_token: makeJwt(3600),
      refresh_token: "ref-new",
    } as any);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));

    // Trigger visibilitychange while token is close to expiry
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await waitFor(() => expect(authApi.refreshTokenApi).toHaveBeenCalledWith("ref-exp"));
    expect(refreshSpy).toHaveBeenCalled();
  });

  it("uses the refresh token another tab already rotated instead of the stale one", async () => {
    const expiringToken = makeJwt(60);
    const freshFromOtherTab = makeJwt(3600);
    vi.mocked(sessionMod.loadStoredSession).mockReturnValue({
      accessToken: expiringToken,
      refreshToken: "ref-tab-a",
      user: { id: "u1", name: "Maria", email: "m@b.com", role: "ADMIN" } as any,
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));

    // Another tab refreshed: storage now holds a new pair.
    vi.mocked(sessionMod.loadStoredSession).mockReturnValue({
      accessToken: freshFromOtherTab,
      refreshToken: "ref-tab-b",
      user: { id: "u1", name: "Maria", email: "m@b.com", role: "ADMIN" } as any,
    });
    vi.mocked(authApi.refreshTokenApi).mockClear();

    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    // Adopts the other tab's tokens without spending the old refresh token.
    expect(authApi.refreshTokenApi).not.toHaveBeenCalled();

    await act(async () => {
      screen.getByText("Logout").click();
    });
    expect(authApi.logoutApi).toHaveBeenCalledWith("ref-tab-b");
  });
});
