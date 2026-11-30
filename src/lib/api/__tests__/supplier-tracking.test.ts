import { describe, it, expect, beforeEach, vi } from "vitest";
import { supplierTrackingApi } from "@/lib/api/supplier-tracking";
import { apiClient } from "@/lib/api-client";

describe("supplierTrackingApi", () => {
  beforeEach(() => {
    if (typeof localStorage !== "undefined") {
      localStorage.clear();
    }
  });

  it("should generate default events and summary when queried", async () => {
    const summary = await supplierTrackingApi.getSupplierTracking("rfq-123", "sup-456", {
      name: "Fornecedor Teste",
      status: "received",
    });

    expect(summary.supplierId).toBe("sup-456");
    expect(summary.supplierName).toBe("Fornecedor Teste");
    expect(summary.status).toBe("submitted");
    expect(summary.events.length).toBeGreaterThan(0);
    expect(summary.events.some((e) => e.type === "proposal_submitted")).toBe(true);
  });

  it("should record a new event and compute updated status", async () => {
    const rfqId = "rfq-999";
    const supplierId = "sup-999";

    const evt = await supplierTrackingApi.recordEvent(rfqId, supplierId, {
      type: "portal_accessed",
      channel: "portal",
      title: "Portal Acessado",
      description: "Visualizou link",
    });

    expect(evt.type).toBe("portal_accessed");

    const summary = await supplierTrackingApi.getSupplierTracking(rfqId, supplierId);
    expect(summary.status).toBe("accessed");
  });

  it("should deduplicate identical event within 5 minutes and support resendInviteEmail", async () => {
    vi.spyOn(apiClient, "post").mockRejectedValue(new Error("offline"));

    const evt1 = await supplierTrackingApi.recordEvent("rfq-d", "sup-d", {
      type: "email_opened",
      channel: "email",
      title: "Opened",
      description: "Desc",
    });
    const evt2 = await supplierTrackingApi.recordEvent("rfq-d", "sup-d", {
      type: "email_opened",
      channel: "email",
      title: "Opened",
      description: "Desc",
    });
    expect(evt2.id).toBe(evt1.id);

    vi.useFakeTimers();
    const ok = await supplierTrackingApi.resendInviteEmail("rfq-d", "sup-d", "a@b.com", "Sup D");
    expect(ok).toBe(true);
    await vi.advanceTimersByTimeAsync(1600);
    vi.useRealTimers();

    const summary = await supplierTrackingApi.getSupplierTracking("rfq-d", "sup-d");
    expect(summary.events.some((e) => e.type === "email_sent")).toBe(true);
  });

  it("should use remote event when apiClient.post succeeds", async () => {
    const remoteEvt = {
      id: "remote-1",
      rfqId: "rfq-r",
      supplierId: "sup-r",
      timestamp: new Date().toISOString(),
      type: "portal_accessed" as const,
      channel: "portal" as const,
      title: "Remote",
      description: "Remote desc",
    };
    vi.spyOn(apiClient, "post").mockResolvedValueOnce(remoteEvt);

    const res = await supplierTrackingApi.recordEvent("rfq-r", "sup-r", {
      type: "portal_accessed",
      channel: "portal",
      title: "Remote",
      description: "Remote desc",
    });
    expect(res.id).toBe("remote-1");

    vi.spyOn(apiClient, "post").mockResolvedValueOnce({ success: true });
    expect(await supplierTrackingApi.resendInviteEmail("rfq-r", "sup-r", "r@b.com")).toBe(true);
  });
});
