import { describe, it, expect, vi, beforeEach } from "vitest";
import { rfqsApi, rfqsService } from "@/features/rfqs";
import { apiClient } from "@/lib/api-client";

describe("RFQs Service", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("deve listar RFQs montando query string com filtros", async () => {
    const mockRfqs = [
      { id: "rfq-1", code: "RFQ-001", title: "Cotação de Fertilizantes", status: "Open" },
    ];

    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue(mockRfqs as any);

    const result = await rfqsApi.list({ status: "Open", category: "Agro", search: "Fertilizante" });

    expect(getSpy).toHaveBeenCalledWith("/api/rfqs?status=Open&category=Agro&search=Fertilizante");
    expect(result).toEqual(mockRfqs);
  });

  it("deve buscar RFQ detalhada por ID", async () => {
    const mockRfq = {
      id: "rfq-99",
      code: "RFQ-99",
      title: "Cotação Combustível",
      status: "Closed",
    };
    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue(mockRfq as any);

    const result = await rfqsApi.getById("rfq-99");

    expect(getSpy).toHaveBeenCalledWith("/api/rfqs/rfq-99");
    expect(result).toEqual(mockRfq);
  });

  it("deve delegar métodos adicionais de rfqsService", async () => {
    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue({} as any);
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({} as any);
    const patchSpy = vi.spyOn(apiClient, "patch").mockResolvedValue({} as any);

    await rfqsService.getPublicRfq("r1");
    await rfqsService.getKpis("EMP01");
    await rfqsService.create({ requestId: "req1", title: "T", closesAt: "2026-12-01" });
    await rfqsService.createProposal("r1", { supplierId: "s1", unitPrice: 10 });
    await rfqsService.submitPublicProposal("r1", { supplierId: "s1", unitPrice: 10 } as any);
    await rfqsService.selectWinner("r1", "p1");
    await rfqsService.createPo("r1", "b1");
    await rfqsService.updateStatus("r1", "Closed");
    await rfqsService.inviteUnregisteredSupplier("r1", {
      cnpj: "123",
      corporateName: "X",
      contactEmail: "x@y.com",
    });

    expect(getSpy).toHaveBeenCalledTimes(2);
    expect(postSpy).toHaveBeenCalledTimes(5);
    expect(patchSpy).toHaveBeenCalledTimes(2);
  });
});
