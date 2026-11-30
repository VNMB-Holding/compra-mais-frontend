import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Topbar from "../Topbar";
import { notificationsApi } from "@/lib/api/notifications";
import { purchaseRequestsApi } from "@/lib/api/purchase-requests";

const pushMock = vi.fn();
const logoutMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: {
      id: "u1",
      name: "Carlos Silva",
      email: "carlos@empresa.com",
      role: "admin",
      roles: ["Admin"],
      tenantName: "VB AGRO LTDA",
    },
    logout: logoutMock,
    isAuthenticated: true,
  }),
}));

vi.mock("@/lib/api/notifications", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/notifications")>();
  return {
    ...actual,
    notificationsApi: {
      list: vi.fn(),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn(),
    },
  };
});

vi.mock("@/lib/api/purchase-requests", () => ({
  purchaseRequestsApi: {
    list: vi.fn(),
  },
}));

describe("Topbar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(notificationsApi.list).mockResolvedValue({
      items: [
        {
          id: "n1",
          title: "Nova RFQ",
          desc: "Cotação aberta",
          type: "rfq",
          read: false,
          createdAt: "2026-11-01T10:00:00Z",
          actionUrl: "/compras/rfqs/1",
        },
      ],
      unreadCount: 1,
    });
    vi.mocked(notificationsApi.markAsRead).mockResolvedValue(true);
    vi.mocked(notificationsApi.markAllAsRead).mockResolvedValue(true);
    vi.mocked(purchaseRequestsApi.list).mockResolvedValue([
      {
        id: "pr1",
        code: "SC-100",
        description: "Diesel",
        status: "AwaitingApproval",
        createdAt: "2026-11-01T10:00:00Z",
      } as any,
    ]);
  });

  it("renders user info, toggles sidebar, and opens command palette with Ctrl+K", async () => {
    const onToggleSidebar = vi.fn();
    render(<Topbar isSidebarCollapsed={false} onToggleSidebar={onToggleSidebar} />);

    await waitFor(() => expect(notificationsApi.list).toHaveBeenCalled());

    expect(screen.getByTitle("Carlos Silva")).toBeInTheDocument();
    expect(screen.getByText("CS")).toBeInTheDocument();

    fireEvent.click(screen.getByTitle("Recolher menu"));
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.getByRole("dialog", { name: "Busca Global" })).toBeInTheDocument();
  });

  it("opens notifications, marks read, marks all read, opens messages and user menu to logout", async () => {
    render(<Topbar isSidebarCollapsed={true} onToggleSidebar={vi.fn()} />);

    await waitFor(() => expect(notificationsApi.list).toHaveBeenCalled());

    // Open notifications popup
    fireEvent.click(screen.getAllByText("1")[0].closest("div")!);
    expect(screen.getByText("Nova RFQ")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Nova RFQ"));
    expect(notificationsApi.markAsRead).toHaveBeenCalledWith("n1");

    // Mark all read if button exists
    const markAllBtn = screen.queryByText(/Marcar todas/i);
    if (markAllBtn) {
      fireEvent.click(markAllBtn);
      expect(notificationsApi.markAllAsRead).toHaveBeenCalled();
    }

    // Open messages popup
    fireEvent.click(screen.getAllByText("1")[0].closest("div")!);

    // Open user menu and click logout
    fireEvent.click(screen.getByTitle("Carlos Silva"));
    expect(screen.getByText("Administrador")).toBeInTheDocument();
    const logoutBtn = screen.getByText(/Sair/i);
    fireEvent.click(logoutBtn);
    expect(logoutMock).toHaveBeenCalled();
    expect(pushMock).toHaveBeenCalledWith("/login");
  });
});
