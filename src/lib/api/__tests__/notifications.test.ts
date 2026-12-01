import { describe, it, expect, vi, beforeEach } from "vitest";
import { notificationsApi } from "../notifications";
import { apiClient } from "../../api-client";

vi.mock("../../api-client", () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  },
}));

describe("notificationsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists notifications and falls back to empty on error", async () => {
    const payload = { items: [{ id: "1", title: "Hi", desc: "D", type: "info", read: false, createdAt: "" }], unreadCount: 1 };
    vi.mocked(apiClient.get).mockResolvedValueOnce(payload);
    expect(await notificationsApi.list()).toEqual(payload);

    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error("fail"));
    expect(await notificationsApi.list()).toEqual({ items: [], unreadCount: 0 });
  });

  it("marks single notification as read and handles errors", async () => {
    vi.mocked(apiClient.patch).mockResolvedValueOnce(undefined);
    expect(await notificationsApi.markAsRead("n1")).toBe(true);
    expect(apiClient.patch).toHaveBeenCalledWith("/api/notifications/n1/read");

    vi.mocked(apiClient.patch).mockRejectedValueOnce(new Error("fail"));
    expect(await notificationsApi.markAsRead("n1")).toBe(false);
  });

  it("marks all notifications as read and handles errors", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(undefined);
    expect(await notificationsApi.markAllAsRead()).toBe(true);
    expect(apiClient.post).toHaveBeenCalledWith("/api/notifications/read-all");

    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error("fail"));
    expect(await notificationsApi.markAllAsRead()).toBe(false);
  });
});
