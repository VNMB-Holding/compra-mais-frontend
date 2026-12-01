import { describe, it, expect, vi, beforeEach } from "vitest";
import { suppliersApi, fornecedoresService } from "@/features/fornecedores";
import { apiClient } from "@/lib/api-client";

describe("Fornecedores Service", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("deve listar fornecedores com parâmetros de busca", async () => {
    const mockSuppliers = [
      {
        id: "sup-1",
        corporateName: "Fornecedor Alpha",
        cnpj: "12.345.678/0001-90",
        status: "Active",
      },
    ];

    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue(mockSuppliers as any);

    const result = await suppliersApi.list({ status: "Active", search: "Alpha" });

    expect(getSpy).toHaveBeenCalledWith("/api/suppliers?status=Active&search=Alpha");
    expect(result).toEqual(mockSuppliers);
  });

  it("deve buscar fornecedor por ID", async () => {
    const mockSupplier = {
      id: "sup-1",
      corporateName: "Fornecedor Alpha",
      cnpj: "12.345.678/0001-90",
    };
    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue(mockSupplier as any);

    const result = await suppliersApi.getById("sup-1");

    expect(getSpy).toHaveBeenCalledWith("/api/suppliers/sup-1");
    expect(result).toEqual(mockSupplier);
  });

  it("deve buscar KPIs dos fornecedores", async () => {
    const mockKpis = { total: 50, active: 45, withPix: 30, withBank: 40 };
    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue(mockKpis as any);

    const result = await suppliersApi.getKpis();

    expect(getSpy).toHaveBeenCalledWith("/api/suppliers/kpis");
    expect(result).toEqual(mockKpis);
  });

  it("deve delegar todos os métodos de fornecedoresService", async () => {
    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue([] as any);
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({ id: "1" } as any);
    const patchSpy = vi.spyOn(apiClient, "patch").mockResolvedValue({ id: "1" } as any);
    const delSpy = vi.spyOn(apiClient, "delete").mockResolvedValue(undefined as any);

    await fornecedoresService.list("EMP01");
    await fornecedoresService.getById("s1");
    await fornecedoresService.getKpis("EMP01");
    await fornecedoresService.create({ corporateName: "A" });
    await fornecedoresService.update("s1", { tradeName: "B" });
    await fornecedoresService.remove("s1");
    await fornecedoresService.updateStatus("s1", "Active", 90);
    await fornecedoresService.screen("A", "123");
    await fornecedoresService.getScreenStatus("job-1");

    expect(getSpy).toHaveBeenCalledTimes(4);
    expect(postSpy).toHaveBeenCalledTimes(2);
    expect(patchSpy).toHaveBeenCalledTimes(2);
    expect(delSpy).toHaveBeenCalledTimes(1);
  });
});
