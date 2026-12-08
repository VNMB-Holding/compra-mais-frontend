import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { CompanyBranchConfig } from "@/lib/api/admin";
import { useApprovalWorkflow } from "../hooks/useApprovalWorkflow";
import { buildCompanyOptions } from "../components/companyOptions";

const batchSave = vi.fn();

vi.mock("@/lib/api/admin", () => ({
  adminApi: {
    getApprovalRules: vi.fn(async () => [
      {
        id: "m1",
        companyCode: "2313",
        flowType: "solicitacao",
        level: 1,
        order: 1,
        minAmount: 0,
        maxAmount: null,
        approverType: "user",
        approverIdentifier: "ana@x.com",
        approverName: "Ana",
        active: true,
      },
      {
        id: "b1",
        companyCode: "2396",
        flowType: "solicitacao",
        level: 1,
        order: 1,
        minAmount: 0,
        maxAmount: null,
        approverType: "user",
        approverIdentifier: "carla@x.com",
        approverName: "Carla",
        active: true,
      },
    ]),
    batchSaveApprovalRules: (...args: unknown[]) => batchSave(...args),
  },
}));

const companies: CompanyBranchConfig[] = [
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
    name: "VB AGRO",
    acronym: "VBA",
    unitName: "Vargem Grande",
    type: "Filial",
    active: true,
  },
  {
    id: "c3",
    code: "2396",
    name: "VB AGRO",
    acronym: "VBN",
    unitName: "Nova Lacerda",
    type: "Filial",
    active: true,
  },
  {
    id: "c4",
    code: "PURAFE",
    name: "IGREJA PURA FÉ",
    acronym: "IPF",
    unitName: "Sede",
    type: "Matriz",
    active: true,
  },
];

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useApprovalWorkflow(companies), { wrapper });
}

describe("useApprovalWorkflow branch inheritance", () => {
  beforeEach(() => {
    batchSave.mockReset();
    batchSave.mockResolvedValue([]);
  });

  it("shows the matriz rules read-only for a branch without its own rules", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setCompanyCode("2345"));
    expect(result.current.isBranch).toBe(true);
    expect(result.current.inheriting).toBe(true);
    expect(result.current.scopedRules.map((r) => r.id)).toEqual(["m1"]);
  });

  it("customizes a branch by copying the matriz rules and saves under the branch code", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setCompanyCode("2345"));
    act(() => {
      result.current.customizeBranch();
    });
    expect(result.current.inheriting).toBe(false);
    expect(result.current.isDirty).toBe(true);
    expect(result.current.scopedRules[0].approverName).toBe("Ana");
    await act(async () => {
      await result.current.save();
    });
    const [company, rules] = batchSave.mock.calls[0];
    expect(company).toBe("2345");
    expect(rules).toHaveLength(1);
    expect(rules[0].companyCode).toBe("2345");
  });

  it("reverts a customized branch to inherit by saving an empty list", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setCompanyCode("2396"));
    expect(result.current.inheriting).toBe(false);
    act(() => result.current.revertToInherit());
    expect(result.current.inheriting).toBe(true);
    await act(async () => {
      await result.current.save();
    });
    expect(batchSave).toHaveBeenCalledWith("2396", [], "solicitacao");
  });
});

describe("buildCompanyOptions", () => {
  it("lists each matriz followed by its branches", () => {
    const labels = buildCompanyOptions(companies).map((o) => o.value);
    expect(labels).toEqual(["PURAFE", "2313", "2396", "2345"]);
  });
});
