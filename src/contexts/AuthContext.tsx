"use client";

import React, { createContext, useState, useCallback, useEffect, useRef } from "react";
import { User, AuthContextType, UserRole } from "@/types/auth";
import { saveSession, loadStoredSession, clearSession } from "@/lib/auth/session";
import {
  loginApi,
  faceLoginApi,
  getTenantsApi,
  getUserByIdApi,
  logoutApi,
  refreshTokenApi,
} from "@/lib/auth/api";
import { mapApiRole } from "@/lib/auth/roles";
import { buildLogoutUrl } from "@/lib/auth/oidc";
import { setTokenProvider, setUnauthorizedHandler, setRefreshHandler } from "@/lib/api-client";
import { logError } from "@/lib/utils/error";

export const AuthContext = createContext<AuthContextType | null>(null);

function parseJwtExp(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length === 3) {
      const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join(""),
      );
      const payload = JSON.parse(jsonPayload);
      if (payload && typeof payload.exp === "number") {
        return payload.exp * 1000;
      }
    }
  } catch {}
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshTokenRef = useRef<string | null>(null);
  useEffect(() => {
    refreshTokenRef.current = refreshToken;
  }, [refreshToken]);

  const userRef = useRef<User | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    setTokenProvider(() => accessToken);
  }, [accessToken]);

  const activeRefreshPromiseRef = useRef<Promise<string | null> | null>(null);
  // Refresh token that the Identity last refused, and a counter bumped by every
  // login/logout so that work started for an older session can tell it is stale.
  const failedRefreshRef = useRef<string | null>(null);
  const sessionGenRef = useRef(0);

  const doRefreshToken = useCallback(async (): Promise<string | null> => {
    if (activeRefreshPromiseRef.current) {
      return activeRefreshPromiseRef.current;
    }

    // O Identity troca o refresh token a cada renovação e invalida o anterior.
    // Com várias abas abertas, a mais recente fica no localStorage: usa ela,
    // e se outra aba já renovou há pouco, aproveita o access token dela.
    const stored = loadStoredSession();
    const storedExp = stored ? parseJwtExp(stored.accessToken) : null;
    if (
      stored &&
      stored.refreshToken &&
      stored.refreshToken !== refreshTokenRef.current &&
      storedExp &&
      storedExp - Date.now() > 5 * 60 * 1000
    ) {
      setAccessToken(stored.accessToken);
      setRefreshToken(stored.refreshToken);
      refreshTokenRef.current = stored.refreshToken;
      setTokenProvider(() => stored.accessToken);
      return stored.accessToken;
    }

    const currentRefresh = stored?.refreshToken || refreshTokenRef.current;

    if (!currentRefresh) return null;

    const refreshPromise = (async () => {
      try {
        const res = await refreshTokenApi(currentRefresh);
        const newAccess = res.access_token;
        const newRefresh = res.refresh_token || currentRefresh;

        setAccessToken(newAccess);
        setRefreshToken(newRefresh);
        refreshTokenRef.current = newRefresh;
        setTokenProvider(() => newAccess);

        if (userRef.current) {
          saveSession(newAccess, newRefresh, userRef.current);
        }

        return newAccess;
      } catch (err) {
        failedRefreshRef.current = currentRefresh;
        logError("AuthContext/refreshSession", err);
        return null;
      } finally {
        activeRefreshPromiseRef.current = null;
      }
    })();

    activeRefreshPromiseRef.current = refreshPromise;
    return refreshPromise;
  }, []);

  useEffect(() => {
    if (!accessToken) return;

    const expMs = parseJwtExp(accessToken);
    let delayMs = 45 * 60 * 1000;

    if (expMs) {
      const timeUntilExp = expMs - Date.now();
      delayMs = Math.max(5000, timeUntilExp - 5 * 60 * 1000);
    }

    const timer = setTimeout(() => {
      doRefreshToken();
    }, delayMs);

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        const currentExpMs = parseJwtExp(accessToken);
        if (currentExpMs && currentExpMs - Date.now() < 5 * 60 * 1000) {
          doRefreshToken();
        }
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      clearTimeout(timer);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [accessToken, doRefreshToken]);

  useEffect(() => {
    setRefreshHandler(() => doRefreshToken());
  }, [doRefreshToken]);

  const logoutRef = useRef<() => void>(() => {});

  useEffect(() => {
    setUnauthorizedHandler(() => {
      // A request made with an OLD session failed (e.g. a stale session left in the
      // browser while "Entrar com VNMB" was finishing). If a newer, still valid session
      // is already stored, keep it: logging out here would revoke the session the user
      // has just opened and send them back to "sessão expirada" in a loop.
      const stored = loadStoredSession();
      const storedExp = stored ? parseJwtExp(stored.accessToken) : null;
      if (
        stored &&
        stored.refreshToken &&
        stored.refreshToken !== failedRefreshRef.current &&
        storedExp &&
        storedExp > Date.now()
      ) {
        setAccessToken(stored.accessToken);
        setRefreshToken(stored.refreshToken);
        refreshTokenRef.current = stored.refreshToken;
        setTokenProvider(() => stored.accessToken);
        setUser(stored.user);
        return;
      }
      // The refused token is not the one of the current session (a login replaced it
      // while that request was in flight): nothing to log out.
      if (
        failedRefreshRef.current &&
        refreshTokenRef.current &&
        failedRefreshRef.current !== refreshTokenRef.current
      ) {
        return;
      }
      logoutRef.current();
      // Do not leave /login/callback in the middle of the code exchange.
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login?reason=session_expired";
      }
    });
  }, []);

  useEffect(() => {
    async function restore() {
      const gen = sessionGenRef.current;
      try {
        const stored = loadStoredSession();
        if (stored) {
          setAccessToken(stored.accessToken);
          setRefreshToken(stored.refreshToken);
          setTokenProvider(() => stored.accessToken);

          let updatedUser = stored.user;

          try {
            let tenantId = updatedUser.tenantId;
            const meRoles = updatedUser.roles || [];
            const meScopes = updatedUser.scopes || [];

            let refreshedAvatar: string | undefined = updatedUser.avatar;
            if (updatedUser.id) {
              const userData = await getUserByIdApi(updatedUser.id).catch(() => null);
              if (userData && userData.tenant_id) {
                tenantId = userData.tenant_id;
              }
              if (userData && userData.avatar_url) {
                refreshedAvatar = userData.avatar_url;
              }
            }

            let availableTenants = updatedUser.availableTenants || [];
            if (!availableTenants || availableTenants.length === 0) {
              const tenantsData = await getTenantsApi().catch(() => []);
              if (tenantsData && tenantsData.length > 0) {
                availableTenants = tenantsData.map((t) => ({
                  id: t.id,
                  name: t.name,
                  type: t.type,
                }));
              }
            }

            let tenantName = updatedUser.tenantName;
            const currentTenantObj = availableTenants.find((t: any) => t.id === tenantId);

            if (!tenantName && currentTenantObj) {
              tenantName = currentTenantObj.name;
            }

            const enrichedUser: User = {
              ...updatedUser,
              avatar: refreshedAvatar,
              tenantId: tenantId || updatedUser.tenantId,
              tenantName: tenantName || updatedUser.tenantName,
              availableTenants:
                availableTenants.length > 0 ? availableTenants : updatedUser.availableTenants,
              roles: meRoles.length > 0 ? meRoles : updatedUser.roles,
              scopes: meScopes.length > 0 ? meScopes : updatedUser.scopes,
            };

            updatedUser = enrichedUser;
            if (sessionGenRef.current === gen) {
            saveSession(stored.accessToken, stored.refreshToken, enrichedUser);
          }
          } catch (e) {
            logError("AuthContext/restoreEnrichment", e);
          }

          // A login finished meanwhile: keep the new session, not this old one.
          if (sessionGenRef.current !== gen) return;
          setUser(updatedUser);
        } else {
          if (sessionGenRef.current !== gen) return;
          setUser(null);
        }
      } catch {
        if (sessionGenRef.current !== gen) return;
        setUser(null);
        clearSession();
      } finally {
        setIsLoading(false);
      }
    }
    restore();
  }, []);

  const completeLogin = useCallback(async (loginData: Awaited<ReturnType<typeof loginApi>>) => {
    const backendUser = loginData.user || {};

    const token = loginData.access_token;
    // Replace any old session at once, before the first API call: requests made
    // with the old tokens must not be able to log the new session out.
    sessionGenRef.current += 1;
    failedRefreshRef.current = null;
    clearSession();
    setAccessToken(token);
    setRefreshToken(loginData.refresh_token);
    refreshTokenRef.current = loginData.refresh_token;
    setTokenProvider(() => token);

    let meRoles: string[] = backendUser.roles || [];
    let meScopes: string[] = backendUser.scopes || [];
    let tenantId: string | undefined = backendUser.tenant_id;
    const userId = backendUser.id;

    let avatarUrl: string | undefined = backendUser.avatar_url || undefined;

    if (userId) {
      try {
        const userData = await getUserByIdApi(userId);
        if (userData && userData.tenant_id) {
          tenantId = userData.tenant_id;
        }
        if (userData && userData.avatar_url) {
          avatarUrl = userData.avatar_url;
        }
      } catch (err) {
        logError("AuthContext/getUserByIdApi", err);
      }
    }

    // Sem papéis no Identity o usuário fica como solicitante (mapApiRole), nunca como admin.
    if (!meRoles) meRoles = [];
    if (!meScopes) meScopes = [];

    let tenantName: string | undefined = backendUser.tenant_name;
    let availableTenants =
      (
        backendUser as {
          availableTenants?: { id: string; name: string; type?: "Matriz" | "Filial" }[];
        }
      ).availableTenants || [];

    if (!availableTenants || availableTenants.length === 0) {
      try {
        const tenantsData = await getTenantsApi();
        if (tenantsData && tenantsData.length > 0) {
          availableTenants = tenantsData.map((t) => ({
            id: t.id,
            name: t.name,
            type: t.type,
          }));
        }
      } catch {}
    }

    const currentTenantObj = availableTenants.find((t) => t.id === tenantId);

    if (!tenantName && currentTenantObj) {
      tenantName = currentTenantObj.name;
    }

    const role = mapApiRole(meRoles);

    const loggedInUser: User = {
      id: backendUser.id || loginData.user?.id,
      name: backendUser.name || loginData.user?.name,
      email: backendUser.email || loginData.user?.email,
      role,
      roles: meRoles,
      scopes: meScopes,
      tenantId,
      tenantName,
      availableTenants: availableTenants.length > 0 ? availableTenants : undefined,
      accessToken: token,
      refreshToken: loginData.refresh_token,
      avatar:
        avatarUrl ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(backendUser.name || "User")}`,
    };

    setAccessToken(loginData.access_token);
    setRefreshToken(loginData.refresh_token);
    setUser(loggedInUser);

    saveSession(loginData.access_token, loginData.refresh_token, loggedInUser);
    return loggedInUser;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      try {
        const loginData = await loginApi(email, password);
        return await completeLogin(loginData);
      } finally {
        setIsLoading(false);
      }
    },
    [completeLogin],
  );

  const faceLogin = useCallback(
    async (faceImage: string, email?: string) => {
      setIsLoading(true);
      try {
        const loginData = await faceLoginApi(faceImage, email);
        return await completeLogin(loginData);
      } finally {
        setIsLoading(false);
      }
    },
    [completeLogin],
  );

  const completeVnmbLogin = useCallback(
    async (loginData: Awaited<ReturnType<typeof loginApi>>) => {
      setIsLoading(true);
      try {
        return await completeLogin(loginData);
      } finally {
        setIsLoading(false);
      }
    },
    [completeLogin],
  );

  const logout = useCallback(() => {
    // O refresh token mais novo pode ter sido gravado por outra aba.
    const latestRefresh = loadStoredSession()?.refreshToken || refreshToken;
    if (latestRefresh) {
      logoutApi(latestRefresh).catch((err) => logError("logout", err));
    }
    sessionGenRef.current += 1;
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
    clearSession();
  }, [refreshToken]);

  useEffect(() => {
    logoutRef.current = logout;
  }, [logout]);

  // Sair pelo menu: encerra também a sessão no VNMB Identity, senão o próximo "Entrar" entra direto.
  const signOut = useCallback(() => {
    logout();
    if (typeof window !== "undefined") {
      window.location.assign(buildLogoutUrl() ?? "/login");
    }
  }, [logout]);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    faceLogin,
    completeVnmbLogin,
    logout,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
