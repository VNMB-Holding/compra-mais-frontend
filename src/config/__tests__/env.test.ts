import { describe, it, expect, vi, afterEach } from "vitest";

describe("env config", () => {
  const originalEnv = { ...process.env };
  const originalLocation = window.location;

  afterEach(() => {
    process.env = { ...originalEnv };
    Object.defineProperty(window, "location", {
      value: originalLocation,
      configurable: true,
    });
    vi.resetModules();
  });

  it("resolves URLs in test environment", async () => {
    vi.resetModules();
    const { env, BIZ_API_URL, AUTH_API_URL, GEOAPIFY_API_KEY } = await import("../env");
    expect(BIZ_API_URL).toBeTruthy();
    expect(AUTH_API_URL).toBeTruthy();
    expect(GEOAPIFY_API_KEY).toBeTruthy();
    expect(env.SUPPORT_EMAIL).toBeTruthy();
  });

  it("resolves hml, production, localhost, and fallback URLs when NODE_ENV is production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    Object.defineProperty(window, "location", {
      value: { hostname: "hml-compra-mais.vnmbholding.com" },
      configurable: true,
    });
    vi.resetModules();
    let mod = await import("../env");
    expect(mod.BIZ_API_URL).toBe("https://hml-api-compramais.vnmbholding.com");
    expect(mod.AUTH_API_URL).toBe("https://hml-identity.vnmbholding.com");

    Object.defineProperty(window, "location", {
      value: { hostname: "compra-mais.vnmbholding.com" },
      configurable: true,
    });
    vi.resetModules();
    mod = await import("../env");
    expect(mod.BIZ_API_URL).toBe("https://api-compramais.vnmbholding.com");
    expect(mod.AUTH_API_URL).toBe("https://identity.vnmbholding.com");

    Object.defineProperty(window, "location", {
      value: { hostname: "localhost" },
      configurable: true,
    });
    vi.resetModules();
    mod = await import("../env");
    expect(mod.BIZ_API_URL).toBe("http://localhost:3001");
    expect(mod.AUTH_API_URL).toBe("http://localhost:19842");

    Object.defineProperty(window, "location", {
      value: { hostname: "custom.example.com" },
      configurable: true,
    });
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://custom-api.example.com/");
    vi.stubEnv("NEXT_PUBLIC_AUTH_API_URL", "https://custom-auth.example.com/");
    vi.resetModules();
    mod = await import("../env");
    expect(mod.BIZ_API_URL).toBe("https://custom-api.example.com");
    expect(mod.AUTH_API_URL).toBe("https://custom-auth.example.com");

    vi.unstubAllEnvs();
  });
});
