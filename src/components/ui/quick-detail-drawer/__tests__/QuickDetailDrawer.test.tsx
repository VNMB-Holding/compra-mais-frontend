import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import QuickDetailDrawer from "../QuickDetailDrawer";

describe("QuickDetailDrawer", () => {
  it("renders drawer content, handles Escape key, close button, and primary action", () => {
    const onClose = vi.fn();
    const onPrimaryAction = vi.fn();

    render(
      <QuickDetailDrawer
        open={true}
        onClose={onClose}
        title="Detalhes da Solicitação"
        subtitle="REQ-001"
        badge={<span>Aprovada</span>}
        primaryActionLabel="Abrir"
        onPrimaryAction={onPrimaryAction}
      >
        <div>Conteúdo interno</div>
      </QuickDetailDrawer>,
    );

    expect(screen.getByText("Detalhes da Solicitação")).toBeInTheDocument();
    expect(screen.getByText("REQ-001")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo interno")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Abrir"));
    expect(onPrimaryAction).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText("Fechar painel"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
