import { describe, it, expect, vi, beforeEach } from "vitest";
import { aprovacoesService } from "../services/aprovacoes.service";
import { purchaseRequestsApi } from "@/lib/api/purchase-requests";

vi.mock("@/lib/api/purchase-requests", () => ({
  purchaseRequestsApi: {
    getApprovalChain: vi.fn(),
    getApprovalByToken: vi.fn(),
    approveByToken: vi.fn(),
    rejectByToken: vi.fn(),
  },
}));

describe("aprovacoesService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns remote approval chain when non-empty and falls back to local chain on empty/error", async () => {
    vi.mocked(purchaseRequestsApi.getApprovalChain).mockResolvedValueOnce([
      { level: 1, role: "Gerente", minAmount: 0, maxAmount: 10000 },
    ]);
    const remote = await aprovacoesService.getApprovalChain("Foz", 5000);
    expect(remote).toHaveLength(1);

    vi.mocked(purchaseRequestsApi.getApprovalChain).mockResolvedValueOnce([]);
    const fallbackEmpty = await aprovacoesService.getApprovalChain("VB AGRO LTDA", 5000);
    expect(Array.isArray(fallbackEmpty)).toBe(true);

    vi.mocked(purchaseRequestsApi.getApprovalChain).mockRejectedValueOnce(new Error("offline"));
    const fallbackErr = await aprovacoesService.getApprovalChain("VB AGRO LTDA", 5000);
    expect(Array.isArray(fallbackErr)).toBe(true);
  });

  it("delegates getByToken, approveByToken, and rejectByToken", async () => {
    vi.mocked(purchaseRequestsApi.getApprovalByToken).mockResolvedValue({ id: "1" });
    vi.mocked(purchaseRequestsApi.approveByToken).mockResolvedValue({ ok: true });
    vi.mocked(purchaseRequestsApi.rejectByToken).mockResolvedValue({ ok: true });

    await aprovacoesService.getByToken("t1");
    await aprovacoesService.approveByToken("t1", "ok");
    await aprovacoesService.rejectByToken("t1", "no");

    expect(purchaseRequestsApi.getApprovalByToken).toHaveBeenCalledWith("t1");
    expect(purchaseRequestsApi.approveByToken).toHaveBeenCalledWith("t1", "ok");
    expect(purchaseRequestsApi.rejectByToken).toHaveBeenCalledWith("t1", "no");
  });
});
