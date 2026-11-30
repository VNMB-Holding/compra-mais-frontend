import { describe, it, expect, vi, beforeEach } from "vitest";
import { suppliersApi, homologacaoApi } from "../suppliers";
import { apiClient } from "@/lib/api-client";

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  };
});

describe("suppliersApi & homologacaoApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls suppliersApi create, update, remove, and list filters", async () => {
    vi.mocked(apiClient.get).mockResolvedValue([]);
    vi.mocked(apiClient.post).mockResolvedValue({ id: "s1" });
    vi.mocked(apiClient.patch).mockResolvedValue({ id: "s1" });
    vi.mocked(apiClient.delete).mockResolvedValue(undefined);

    await suppliersApi.list({
      companyCode: "EMP01",
      status: "Active",
      state: "SP",
      city: "São Paulo",
      segment: "TI",
      search: "tech",
    });
    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/suppliers?companyCode=EMP01&status=Active&state=SP&city=S%C3%A3o+Paulo&segment=TI&search=tech",
    );

    await suppliersApi.create({ corporateName: "Fornecedor X" });
    expect(apiClient.post).toHaveBeenCalledWith("/api/suppliers", {
      corporateName: "Fornecedor X",
    });

    await suppliersApi.update("s1", { tradeName: "Forn X" });
    expect(apiClient.patch).toHaveBeenCalledWith("/api/suppliers/s1", { tradeName: "Forn X" });

    await suppliersApi.remove("s1");
    expect(apiClient.delete).toHaveBeenCalledWith("/api/suppliers/s1");
  });

  it("calls homologacaoApi screen, getStatus, and updateStatus", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ score: 90 });
    vi.mocked(apiClient.get).mockResolvedValue({ status: "done" });
    vi.mocked(apiClient.patch).mockResolvedValue({ id: "s1", status: "Active" });

    await homologacaoApi.screen("Empresa", "12345678000199");
    expect(apiClient.post).toHaveBeenCalledWith("/api/homologacao-scraper/screen", {
      companyName: "Empresa",
      cnpj: "12345678000199",
    });

    await homologacaoApi.getStatus("job-1");
    expect(apiClient.get).toHaveBeenCalledWith("/api/homologacao-scraper/status/job-1");

    await homologacaoApi.updateStatus("s1", "Active", 95, { ok: true });
    expect(apiClient.patch).toHaveBeenCalledWith("/api/suppliers/s1", {
      status: "Active",
      isActive: true,
      performanceScore: 95,
      rawPayload: { ok: true },
    });
  });
});
