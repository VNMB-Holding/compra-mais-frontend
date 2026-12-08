import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/contexts/ToastContext";
import AdminPage from "../components/AdminPage";

const batchSave = vi.fn();

vi.mock("@/lib/api/admin", () => ({
  adminApi: {
    getCompanies: vi.fn(async () => [
      {
        id: "c1",
        code: "2313",
        name: "VB AGRO LTDA",
        acronym: "BRD",
        unitName: "Matriz",
        type: "Matriz",
        active: true,
      },
      {
        id: "c2",
        code: "2345",
        name: "VB AGRO FILIAL",
        acronym: "NLC",
        unitName: "Fazenda",
        type: "Filial",
        active: false,
      },
      {
        id: "c3",
        code: "2396",
        name: "VB AGRO NOVA LACERDA",
        acronym: "VBN",
        unitName: "Nova Lacerda",
        type: "Filial",
        active: true,
      },
    ]),
    getApprovalRules: vi.fn(async () => [
      {
        id: "rb",
        companyCode: "2396",
        flowType: "solicitacao",
        level: 1,
        order: 1,
        minAmount: 0,
        maxAmount: null,
        approverType: "user",
        approverIdentifier: "carla@x.com",
        approverName: "Carla Filial",
        active: true,
      },
      {
        id: "r1",
        companyCode: "2313",
        flowType: "solicitacao",
        level: 1,
        order: 1,
        minAmount: 0,
        maxAmount: 10000,
        approverType: "user",
        approverIdentifier: "ana@x.com",
        approverName: "Ana Gerente",
        active: true,
      },
      {
        id: "r2",
        companyCode: "2313",
        flowType: "solicitacao",
        level: 1,
        order: 1,
        minAmount: 10000.01,
        maxAmount: null,
        approverType: "user",
        approverIdentifier: "bia@x.com",
        approverName: "Bia Diretora",
        active: true,
      },
    ]),
    getApprovers: vi.fn(async () => [{ id: "ana@x.com", name: "Ana Gerente", email: "ana@x.com" }]),
    batchSaveApprovalRules: (...args: unknown[]) => batchSave(...args),
  },
}));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AdminPage />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("AdminPage", () => {
  beforeEach(() => {
    batchSave.mockReset();
    batchSave.mockResolvedValue([]);
  });

  it("shows the approval ranges of the default company and the selected range steps", async () => {
    renderPage();
    expect(await screen.findByText("Faixa selecionada")).toBeTruthy();
    expect(screen.getAllByText(/Até R\$/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ana Gerente").length).toBeGreaterThan(0);
    expect(screen.getByText(/Fluxo consistente/)).toBeTruthy();
  });

  it("marks the workflow dirty after toggling a step and saves through the batch endpoint", async () => {
    renderPage();
    await screen.findByText("Faixa selecionada");
    fireEvent.click(screen.getByLabelText("Desativar nível"));
    expect(await screen.findByText("Salvar alterações")).toBeTruthy();
    fireEvent.click(screen.getByText("Salvar alterações"));
    await waitFor(() => expect(batchSave).toHaveBeenCalled());
    const [company, rules, flow] = batchSave.mock.calls[0];
    expect(company).toBe("2313");
    expect(flow).toBe("solicitacao");
    expect(rules).toHaveLength(2);
    expect(rules.find((r: { id: string }) => r.id === "r1").active).toBe(false);
  });

  it("lists companies read-only, sourced from VNMB Identity", async () => {
    renderPage();
    fireEvent.click(await screen.findByText("Empresas e filiais"));
    expect(await screen.findByText("VB AGRO FILIAL")).toBeTruthy();
    expect(screen.getByText("Mostrando 3 de 3 unidades")).toBeTruthy();
    expect(screen.getByText(/vêm do VNMB Identity/)).toBeTruthy();
    expect(screen.queryByText("Nova unidade")).toBeNull();
    expect(screen.queryByText("Desativar")).toBeNull();
  });

  it("shows the access matrix from the real route roles", async () => {
    renderPage();
    fireEvent.click(screen.getByText("Perfis e acessos"));
    expect(screen.getByText("Acesso por perfil")).toBeTruthy();
    expect(screen.getByText("Comprador(a)")).toBeTruthy();
  });

  it("keeps branch-specific rules out of the matriz view and save", async () => {
    renderPage();
    await screen.findByText("Faixa selecionada");
    expect(screen.queryByText("Carla Filial")).toBeNull();
    fireEvent.click(screen.getByLabelText("Desativar nível"));
    fireEvent.click(await screen.findByText("Salvar alterações"));
    await waitFor(() => expect(batchSave).toHaveBeenCalled());
    const [, rules] = batchSave.mock.calls[0];
    expect(rules.map((r: { id: string }) => r.id).sort()).toEqual(["r1", "r2"]);
  });
});
