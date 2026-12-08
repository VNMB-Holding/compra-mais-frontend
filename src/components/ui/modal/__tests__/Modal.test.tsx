import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Modal from "../Modal";

describe("Modal", () => {
  it("does not render when closed", () => {
    render(
      <Modal open={false} title="Título" onClose={() => {}}>
        conteúdo
      </Modal>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders title, description and content when open", () => {
    render(
      <Modal open title="Nova faixa" description="Defina os limites" onClose={() => {}}>
        conteúdo
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Nova faixa")).toBeTruthy();
    expect(screen.getByText("Defina os limites")).toBeTruthy();
    expect(screen.getByText("conteúdo")).toBeTruthy();
  });

  it("closes on Escape and on the close button", () => {
    const onClose = vi.fn();
    render(
      <Modal open title="T" onClose={onClose}>
        x
      </Modal>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByLabelText("Fechar"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("does not close on Escape while busy", () => {
    const onClose = vi.fn();
    render(
      <Modal open busy title="T" onClose={onClose}>
        x
      </Modal>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("wraps content in a form when onSubmit is given", () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(
      <Modal
        open
        title="T"
        onClose={() => {}}
        onSubmit={onSubmit}
        footer={<button type="submit">Salvar</button>}
      >
        x
      </Modal>,
    );
    fireEvent.click(screen.getByText("Salvar"));
    expect(onSubmit).toHaveBeenCalled();
  });
});
