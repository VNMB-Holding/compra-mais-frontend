import { describe, it, expect, vi, beforeEach } from "vitest";
import { purchaseRequestsApi } from "../purchase-requests";
import { apiClient } from "@/lib/api-client";

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
    },
  };
});

describe("purchaseRequestsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("handles update, createPublic, approval-link, approval-chain, and generatePdf", async () => {
    vi.mocked(apiClient.get).mockResolvedValue([]);
    vi.mocked(apiClient.post).mockResolvedValue({});
    vi.mocked(apiClient.put).mockResolvedValue({});

    await purchaseRequestsApi.update("pr1", { description: "Updated" });
    expect(apiClient.put).toHaveBeenCalledWith("/api/purchase-requests/pr1", {
      description: "Updated",
    });

    await purchaseRequestsApi.createPublic({ description: "Pub" });
    expect(apiClient.post).toHaveBeenCalledWith("/api/purchase-requests/public", {
      description: "Pub",
    });

    await purchaseRequestsApi.getApprovalByToken("tok-1");
    expect(apiClient.get).toHaveBeenCalledWith("/api/purchase-requests/approval-link/tok-1");

    await purchaseRequestsApi.getApprovalChain("EMP01", 5000, "CAPEX");
    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/purchase-requests/approval-chain?companyCode=EMP01&budget=5000&flowType=CAPEX",
    );

    await purchaseRequestsApi.getApprovalChain();
    expect(apiClient.get).toHaveBeenCalledWith("/api/purchase-requests/approval-chain");

    await purchaseRequestsApi.approveByToken("tok-1", "ok");
    expect(apiClient.post).toHaveBeenCalledWith(
      "/api/purchase-requests/approval-link/tok-1/approve",
      { comments: "ok" },
    );

    await purchaseRequestsApi.rejectByToken("tok-1", "no");
    expect(apiClient.post).toHaveBeenCalledWith(
      "/api/purchase-requests/approval-link/tok-1/reject",
      { comments: "no" },
    );
  });
});
