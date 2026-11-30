import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  apiClient,
  ApiError,
  setTokenProvider,
  setUnauthorizedHandler,
  setRefreshHandler,
  cleanCompanyParam,
  cleanTenantParam,
  cleanFilterParam,
} from "../api-client";

describe("api-client", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    setTokenProvider(() => null);
    setUnauthorizedHandler(() => {});
    setRefreshHandler(async () => null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
  });

  it("sends GET, POST, PUT, PATCH, DELETE requests with JSON body and auth token", async () => {
    setTokenProvider(() => "my-token");
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    globalThis.fetch = fetchMock;

    const getRes = await apiClient.get<{ ok: boolean }>("/items");
    expect(getRes).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/items$/),
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: "Bearer my-token",
          "Content-Type": "application/json",
        }),
      }),
    );

    await apiClient.post("/items", { name: "A" });
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/items$/),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: "A" }),
      }),
    );

    await apiClient.put("items/1", { name: "B" });
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/items\/1$/),
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ name: "B" }),
      }),
    );

    await apiClient.patch("/items/1", { name: "C" });
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/items\/1$/),
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ name: "C" }),
      }),
    );

    await apiClient.delete("/items/1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/items\/1$/),
      expect.objectContaining({
        method: "DELETE",
      }),
    );
  });

  it("falls back to localStorage token and omits Authorization on /auth/refresh", async () => {
    localStorage.setItem("compra_access_token", "ls-token");
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    globalThis.fetch = fetchMock;

    await apiClient.get("/protected");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer ls-token");

    await apiClient.post("/auth/refresh", {}, { auth: true });
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBeUndefined();
  });

  it("returns undefined on 204 No Content", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const res = await apiClient.delete("/items/1");
    expect(res).toBeUndefined();
  });

  it("throws ApiError with translated error messages and fallback statusText", async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Invalid email or password" }), {
        status: 400,
      }),
    );
    await expect(apiClient.post("/auth/login", {})).rejects.toThrow("E-mail ou senha incorretos.");

    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 400,
      }),
    );
    await expect(apiClient.post("/auth/login", {})).rejects.toThrow("Credenciais inválidas.");

    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response("not-json", { status: 500, statusText: "Internal Server Error" }),
    );
    try {
      await apiClient.get("/fail");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(500);
      expect((err as ApiError).message).toBe("Erro 500: Internal Server Error");
    }
  });

  it("throws TypeError on AbortError timeout", async () => {
    const abortErr = new Error("Aborted");
    abortErr.name = "AbortError";
    globalThis.fetch = vi.fn().mockRejectedValue(abortErr);

    await expect(apiClient.get("/slow", { timeoutMs: 5000 })).rejects.toThrow(
      "Tempo limite da requisição excedido (5s): /slow",
    );
  });

  it("refreshes token on 401 and retries request, queuing concurrent 401s", async () => {
    let resolveRefresh!: (val: string | null) => void;
    const refreshMock = vi.fn(
      () =>
        new Promise<string | null>((res) => {
          resolveRefresh = res;
        }),
    );
    setRefreshHandler(refreshMock);

    const fetchMock = vi
      .fn()
      // first two calls return 401
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      // retries return 200
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 1 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    globalThis.fetch = fetchMock;

    const p1 = apiClient.get("/a");
    const p2 = apiClient.get("/b");

    // Wait a tick for both fetches to hit 401 and enter refreshToken()
    await new Promise((r) => setTimeout(r, 10));
    expect(refreshMock).toHaveBeenCalledTimes(1);
    resolveRefresh("new-token");

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({ id: 1 });
    expect(r2).toBeUndefined();
  });

  it("calls unauthorizedHandler and throws ApiError 401 when refresh returns null", async () => {
    const unauthSpy = vi.fn();
    setUnauthorizedHandler(unauthSpy);
    setRefreshHandler(async () => null);
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 10_000);

    globalThis.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));

    await expect(apiClient.get("/secure")).rejects.toThrow("Sessão expirada. Faça login novamente.");
    expect(unauthSpy).toHaveBeenCalledTimes(1);
  });

  it("getRaw handles normal response, 401 refresh retry, 401 failure, and timeout", async () => {
    setTokenProvider(() => "raw-token");
    setRefreshHandler(async () => "refreshed-raw");

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response("ok", { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response("retried", { status: 200 }));

    const res1 = await apiClient.getRaw("/file");
    expect(res1.status).toBe(200);

    const res2 = await apiClient.getRaw("file2", { auth: true });
    expect(await res2.text()).toBe("retried");

    const abortErr = new Error("Aborted");
    abortErr.name = "AbortError";
    globalThis.fetch = vi.fn().mockRejectedValueOnce(abortErr);
    await expect(apiClient.getRaw("/slow-raw", { timeoutMs: 2000 })).rejects.toThrow(
      "Tempo limite da requisição excedido (2s): /slow-raw",
    );

    setRefreshHandler(async () => {
      throw new Error("boom");
    });
    globalThis.fetch = vi.fn().mockResolvedValueOnce(new Response(null, { status: 401 }));
    await expect(apiClient.getRaw("/unauth-raw")).rejects.toThrow("Sessão expirada");
  });

  it("cleanCompanyParam, cleanTenantParam, and cleanFilterParam normalize empty/sentinel values", () => {
    expect(cleanCompanyParam(undefined)).toBeUndefined();
    expect(cleanCompanyParam("undefined")).toBeUndefined();
    expect(cleanCompanyParam("null")).toBeUndefined();
    expect(cleanCompanyParam("TODAS")).toBeUndefined();
    expect(cleanCompanyParam("EMP01")).toBe("EMP01");
    expect(cleanTenantParam("EMP02")).toBe("EMP02");

    expect(cleanFilterParam(undefined)).toBeUndefined();
    expect(cleanFilterParam("  ")).toBeUndefined();
    expect(cleanFilterParam("Todos")).toBeUndefined();
    expect(cleanFilterParam("TODAS")).toBeUndefined();
    expect(cleanFilterParam("all")).toBeUndefined();
    expect(cleanFilterParam("null")).toBeUndefined();
    expect(cleanFilterParam("undefined")).toBeUndefined();
    expect(cleanFilterParam(" TI ")).toBe("TI");
  });
});
