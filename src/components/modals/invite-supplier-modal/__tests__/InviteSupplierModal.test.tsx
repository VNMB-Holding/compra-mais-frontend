import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import InviteSupplierModal from "../InviteSupplierModal";
import { ToastProvider } from "@/contexts/ToastContext";
import { rfqsApi } from "@/lib/api/rfqs";
import { suppliersApi } from "@/lib/api/suppliers";

vi.mock("@/lib/api/rfqs", () => ({
  rfqsApi: {
    inviteUnregisteredSupplier: vi.fn(),
  },
}));

vi.mock("@/lib/api/suppliers", () => ({
  suppliersApi: {
    create: vi.fn(),
  },
}));

describe("InviteSupplierModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when open is false", () => {
    render(
      <ToastProvider>
        <InviteSupplierModal open={false} onClose={vi.fn()} />
      </ToastProvider>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("invites unregistered supplier for an existing RFQ", async () => {
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    vi.mocked(rfqsApi.inviteUnregisteredSupplier).mockResolvedValue({
      success: true,
      supplier: { id: "s1", corporateName: "Empresa X" },
    });

    render(
      <ToastProvider>
        <InviteSupplierModal open={true} rfqId="rfq-1" onSuccess={onSuccess} onClose={onClose} />
      </ToastProvider>,
    );

    fireEvent.change(screen.getByPlaceholderText("00.000.000/0000-00"), {
      target: { value: "12345678000199" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ex: Comercial Brasileira de Insumos Ltda"), {
      target: { value: "Empresa X" },
    });
    fireEvent.change(screen.getByPlaceholderText("contato@empresa.com.br"), {
      target: { value: "x@empresa.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ex: Roberto Lima"), {
      target: { value: "Roberto" },
    });
    fireEvent.change(screen.getByPlaceholderText("(00) 00000-0000"), {
      target: { value: "11999998888" },
    });

    fireEvent.submit(screen.getByText("Convidar e Adicionar").closest("form")!);

    await waitFor(() => expect(rfqsApi.inviteUnregisteredSupplier).toHaveBeenCalled());
    expect(onSuccess).toHaveBeenCalledWith({ id: "s1", corporateName: "Empresa X" });
    expect(onClose).toHaveBeenCalled();
  });

  it("creates supplier when rfqId is omitted and falls back to temp supplier on error", async () => {
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    vi.mocked(suppliersApi.create).mockRejectedValueOnce(new Error("offline"));

    render(
      <ToastProvider>
        <InviteSupplierModal open={true} onSuccess={onSuccess} onClose={onClose} />
      </ToastProvider>,
    );

    fireEvent.change(screen.getByPlaceholderText("00.000.000/0000-00"), {
      target: { value: "12345678000199" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ex: Comercial Brasileira de Insumos Ltda"), {
      target: { value: "Empresa Y" },
    });
    fireEvent.change(screen.getByPlaceholderText("contato@empresa.com.br"), {
      target: { value: "y@empresa.com" },
    });

    fireEvent.submit(screen.getByText("Convidar e Adicionar").closest("form")!);

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onSuccess.mock.calls[0][0].corporateName).toBe("Empresa Y");
    expect(onClose).toHaveBeenCalled();
  });

  it("handles inviteUnregisteredSupplier error without closing", async () => {
    const onClose = vi.fn();
    vi.mocked(rfqsApi.inviteUnregisteredSupplier).mockRejectedValueOnce(new Error("Erro de rede"));

    render(
      <ToastProvider>
        <InviteSupplierModal open={true} rfqId="rfq-1" onClose={onClose} />
      </ToastProvider>,
    );

    fireEvent.change(screen.getByPlaceholderText("00.000.000/0000-00"), {
      target: { value: "12345678000199" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ex: Comercial Brasileira de Insumos Ltda"), {
      target: { value: "Empresa Z" },
    });
    fireEvent.change(screen.getByPlaceholderText("contato@empresa.com.br"), {
      target: { value: "z@empresa.com" },
    });

    fireEvent.submit(screen.getByText("Convidar e Adicionar").closest("form")!);

    await waitFor(() => expect(rfqsApi.inviteUnregisteredSupplier).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
  });
});
