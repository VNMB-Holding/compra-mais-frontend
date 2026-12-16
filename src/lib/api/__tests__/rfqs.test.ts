import { describe, it, expect, vi, beforeEach } from "vitest";
import { rfqsApi } from "../rfqs";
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

describe("rfqsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists rfqs with string or object params", async () => {
    vi.mocked(apiClient.get).mockResolvedValue([]);
    await rfqsApi.list("EMP01");
    expect(apiClient.get).toHaveBeenCalledWith("/api/rfqs?companyCode=EMP01");

    await rfqsApi.list({ companyCode: "EMP02", status: "Open", search: "cabo" });
    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/rfqs?companyCode=EMP02&status=Open&search=cabo",
    );
  });

  it("getById falls back to list and public rfq when direct endpoint fails", async () => {
    vi.mocked(apiClient.get)
      .mockRejectedValueOnce(new Error("404"))
      .mockResolvedValueOnce([{ id: "r1", code: "RFQ-1" }]);

    const found = await rfqsApi.getById("r1");
    expect(found).toEqual({ id: "r1", code: "RFQ-1" });

    vi.mocked(apiClient.get)
      .mockRejectedValueOnce(new Error("404"))
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce({
        id: "r2",
        code: "RFQ-2",
        title: "Public RFQ",
        closesAt: "2026-12-01",
        status: "Open",
        createdAt: "2026-11-01",
        invitedSuppliers: [{ id: "s1", name: "Sup 1", corporateName: "Sup 1 Ltda", cnpj: "123" }],
        items: [],
      });

    const pubAdapted = await rfqsApi.getById("r2");
    expect(pubAdapted.id).toBe("r2");
    expect(pubAdapted.rfqSuppliers).toHaveLength(1);

    vi.mocked(apiClient.get).mockRejectedValue(new Error("fail"));
    await expect(rfqsApi.getById("missing")).rejects.toThrow("fail");
  });

  it("calls kpis, create, proposals, winner, po, status, and invite endpoints", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({});
    vi.mocked(apiClient.post).mockResolvedValue({});
    vi.mocked(apiClient.patch).mockResolvedValue({});
    vi.mocked(apiClient.delete).mockResolvedValue({ success: true });

    await rfqsApi.getPublicRfq("r1");
    expect(apiClient.get).toHaveBeenCalledWith("/api/rfqs/public/r1");
    await rfqsApi.getPublicRfq("r1", "sup 1");
    expect(apiClient.get).toHaveBeenCalledWith("/api/rfqs/public/r1?supId=sup%201");

    await rfqsApi.submitPublicProposal("r1", { supplierId: "s1", unitPrice: 10 } as any);
    expect(apiClient.post).toHaveBeenCalledWith("/api/rfqs/public/r1/proposal", {
      supplierId: "s1",
      unitPrice: 10,
    });

    await rfqsApi.getKpis("EMP01");
    expect(apiClient.get).toHaveBeenCalledWith("/api/rfqs/kpis?companyCode=EMP01");

    await rfqsApi.create({ requestId: "req1", title: "T", closesAt: "2026-12-01" });
    expect(apiClient.post).toHaveBeenCalledWith("/api/rfqs", {
      requestId: "req1",
      title: "T",
      closesAt: "2026-12-01",
    });

    await rfqsApi.createProposal("r1", { supplierId: "s1", unitPrice: 50 });
    expect(apiClient.post).toHaveBeenCalledWith("/api/rfqs/r1/proposals", {
      supplierId: "s1",
      unitPrice: 50,
    });

    await rfqsApi.deleteProposal("r1", "p1");
    expect(apiClient.delete).toHaveBeenCalledWith("/api/rfqs/r1/proposals/p1");

    await rfqsApi.selectWinner("r1", "p1");
    expect(apiClient.patch).toHaveBeenCalledWith("/api/rfqs/r1/winner", { proposalId: "p1" });

    await rfqsApi.createPo("r1", "buyer1");
    expect(apiClient.post).toHaveBeenCalledWith("/api/rfqs/r1/create-po", { buyerId: "buyer1" });

    await rfqsApi.createPo("r1");
    expect(apiClient.post).toHaveBeenCalledWith("/api/rfqs/r1/create-po", {});

    await rfqsApi.updateStatus("r1", "Closed", "done");
    expect(apiClient.patch).toHaveBeenCalledWith("/api/rfqs/r1/status", {
      status: "Closed",
      reason: "done",
    });

    await rfqsApi.inviteUnregisteredSupplier("r1", {
      cnpj: "123",
      corporateName: "ABC",
      contactEmail: "a@b.com",
    });
    expect(apiClient.post).toHaveBeenCalledWith("/api/rfqs/r1/invite-unregistered", {
      cnpj: "123",
      corporateName: "ABC",
      contactEmail: "a@b.com",
    });
  });
});
