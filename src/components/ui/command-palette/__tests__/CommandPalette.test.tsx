import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import CommandPalette from "../CommandPalette";
import { searchApi } from "@/lib/api/search";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "u1", tenantId: "2313" } }),
}));

vi.mock("@/lib/api/search", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/search")>();
  return {
    ...actual,
    searchApi: {
      globalSearch: vi.fn(),
    },
  };
});

describe("CommandPalette", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders nothing when closed and renders static items when open", () => {
    const { rerender } = render(<CommandPalette isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(<CommandPalette isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Busca Global" })).toBeInTheDocument();
    expect(screen.getByText("Criar Novo Processo de Cotação (RFQ)")).toBeInTheDocument();
  });

  it("searches dynamically and supports keyboard navigation, Enter, and Escape", async () => {
    const onClose = vi.fn();
    vi.mocked(searchApi.globalSearch).mockResolvedValue({
      solicitacoes: [
        {
          id: "s1",
          code: "SC-01",
          description: "Compra Adubo",
          status: "Approved",
          requesterName: "João",
          totalBudget: 1500,
          url: "/compras/solicitacoes/s1",
        },
      ],
      rfqs: [
        {
          id: "r1",
          code: "RFQ-01",
          title: "Cotação Adubo",
          status: "Open",
          closesAt: "2026-12-01",
          url: "/compras/rfqs/r1",
        },
      ],
      pedidos: [
        {
          id: "p1",
          code: "PO-01",
          supplierName: "Agro Ltda",
          status: "Sent",
          totalValue: 1200,
          createdAt: "2026-11-01",
          url: "/compras/pedidos/p1",
        },
      ],
      fornecedores: [
        {
          id: "f1",
          corporateName: "Agro Ltda",
          tradeName: "Agro",
          cnpj: "123",
          segment: "Insumos",
          status: "Active",
          url: "/fornecedores/f1",
        },
      ],
    } as any);

    render(<CommandPalette isOpen={true} onClose={onClose} />);

    const input = screen.getByLabelText("Campo de busca");
    fireEvent.change(input, { target: { value: "Adubo" } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(screen.getByText("SC-01 - Compra Adubo")).toBeInTheDocument();
    expect(screen.getByText("RFQ-01 - Cotação Adubo")).toBeInTheDocument();
    expect(screen.getByText("PO-01 - Agro Ltda")).toBeInTheDocument();
    expect(screen.getByText("Agro")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowDown" });
    fireEvent.keyDown(window, { key: "ArrowUp" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(pushMock).toHaveBeenCalledWith("/compras/solicitacoes/s1");
    expect(onClose).toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("shows empty state when query has no matches", async () => {
    vi.mocked(searchApi.globalSearch).mockRejectedValueOnce(new Error("fail"));
    render(<CommandPalette isOpen={true} onClose={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Campo de busca"), {
      target: { value: "zzzz-no-match-xxxx" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(screen.getByText("Nenhum resultado encontrado")).toBeInTheDocument();
  });
});
