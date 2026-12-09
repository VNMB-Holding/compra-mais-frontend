import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ObraQuestion from "../ObraQuestion";
import QuickCreateObraModal from "../QuickCreateObraModal";

const createMock = vi.fn();
vi.mock("@/lib/api/obras", () => ({
  obrasApi: { create: (...args: unknown[]) => createMock(...args) },
}));

describe("ObraQuestion", () => {
  it("reports the chosen answer", () => {
    const onChange = vi.fn();
    render(<ObraQuestion value={null} onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: "Sim" }));
    fireEvent.click(screen.getByRole("radio", { name: "Não" }));
    expect(onChange).toHaveBeenNthCalledWith(1, true);
    expect(onChange).toHaveBeenNthCalledWith(2, false);
  });

  it("explains that an obra is required when answered yes", () => {
    render(<ObraQuestion value onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: "Sim" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText(/precisam estar vinculadas a uma obra/)).toBeTruthy();
  });
});

describe("QuickCreateObraModal", () => {
  beforeEach(() => createMock.mockReset());

  it("validates required fields before creating", async () => {
    render(
      <QuickCreateObraModal open companyCode="2313" onClose={() => {}} onCreated={() => {}} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Cadastrar obra/ }));
    expect(await screen.findByText("Informe o nome da obra.")).toBeTruthy();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("creates the obra in the request company and returns it", async () => {
    const obra = { id: "o1", code: "OBR-0001", name: "Residencial Aurora", companyCode: "2313", status: "EmAndamento" };
    createMock.mockResolvedValue(obra);
    const onCreated = vi.fn();
    render(
      <QuickCreateObraModal
        open
        companyCode="2313"
        defaultAddress="Rua A, 10"
        onClose={() => {}}
        onCreated={onCreated}
      />,
    );
    fireEvent.change(screen.getByLabelText(/Nome da obra/), { target: { value: "Residencial Aurora" } });
    fireEvent.click(screen.getByRole("button", { name: /Cadastrar obra/ }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(obra));
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Residencial Aurora", companyCode: "2313", deliveryAddress: "Rua A, 10" }),
    );
  });
});
