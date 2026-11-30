import { describe, it, expect } from "vitest";
import {
  isVnmbUser,
  isPuraFeUser,
  getCompanyFilterOptions,
  getPrimaryCompanyOptions,
  getBranchCompanyOptions,
  getTenantDisplayName,
  formatCorporateBranch,
  resolvePurchaseRequestBranch,
} from "@/lib/utils/tenant";

describe("Tenant Utilities", () => {
  describe("isVnmbUser", () => {
    it("deve retornar true por padrão", () => {
      expect(isVnmbUser(null)).toBe(true);
    });
  });

  describe("getCompanyFilterOptions", () => {
    const mockCompanies = [
      {
        id: "1",
        code: "2313",
        name: "VB AGRO LTDA",
        acronym: "BRD",
        unitName: "Matriz",
        type: "Matriz" as const,
        active: true,
      },
      {
        id: "2",
        code: "2345",
        name: "VB AGRO LTDA - Vargem Grande",
        acronym: "VBA",
        unitName: "Vargem Grande",
        type: "Filial" as const,
        active: true,
      },
    ];

    it("deve incluir a opção TODAS no início", () => {
      const options = getCompanyFilterOptions(undefined, mockCompanies);
      expect(options.length).toBeGreaterThan(1);
      expect(options[0]).toEqual({
        label: "Unidade: Todas as Unidades",
        value: "TODAS",
      });
    });

    it("não deve retornar unidades hardcoded quando a API ainda não retornou empresas", () => {
      const options = getCompanyFilterOptions(undefined, []);
      expect(options).toEqual([
        { label: "Unidade: Todas as Unidades", value: "TODAS" },
      ]);
    });

    it("todas as opções devem conter label e value válidos", () => {
      const options = getCompanyFilterOptions(undefined, mockCompanies);
      options.forEach((opt) => {
        expect(opt.label).toBeDefined();
        expect(opt.value).toBeDefined();
      });
    });
  });

  describe("getPrimaryCompanyOptions", () => {
    it("deve identificar a matriz pelo código 2313", () => {
      const options = getPrimaryCompanyOptions();
      const matriz = options.find((opt) => opt.code === "2313");
      expect(matriz).toBeDefined();
      expect(matriz?.type).toBe("Matriz");
    });

    it("as demais unidades devem ser filiais", () => {
      const options = getPrimaryCompanyOptions();
      const filiais = options.filter((opt) => opt.code !== "2313");
      expect(filiais.length).toBeGreaterThan(0);
      filiais.forEach((f) => {
        expect(f.type).toBe("Filial");
      });
    });
  });

  describe("getBranchCompanyOptions", () => {
    it("deve filtrar pela empresa selecionada quando informada", () => {
      const options = getBranchCompanyOptions(null, "01");
      expect(options.every((opt) => opt.code === "01")).toBe(true);
    });

    it("não deve incluir a matriz quando sem seleção específica", () => {
      const options = getBranchCompanyOptions();
      expect(options.some((opt) => opt.code === "2313")).toBe(false);
    });
  });

  describe("getTenantDisplayName", () => {
    it("deve retornar Todas as Unidades para tenant vazio ou TODAS", () => {
      expect(getTenantDisplayName()).toBe("Todas as Unidades");
      expect(getTenantDisplayName("TODAS")).toBe("Todas as Unidades");
    });

    it("deve retornar VB AGRO LTDA quando o ID contiver VNMB", () => {
      expect(getTenantDisplayName("VNMB-HOLDING")).toBe("VB AGRO LTDA");
    });
  });

  describe("formatCorporateBranch", () => {
    it("deve retornar fallback padrão quando nenhum parâmetro é passado", () => {
      expect(formatCorporateBranch()).toBe("VB AGRO LTDA");
    });

    it("deve formatar coligada e filial quando não encontrar branch mapeado", () => {
      expect(formatCorporateBranch(999, 888)).toBe("Coligada 999 / Filial 888");
    });

    it("deve formatar corretamente por código da filial", () => {
      expect(formatCorporateBranch(undefined, "2345")).toBe("VB AGRO LTDA - Vargem Grande (VBA)");
    });

    it("deve formatar corretamente por nome da unidade/filial sem acento", () => {
      expect(formatCorporateBranch(undefined, "Vargem Grande")).toBe(
        "VB AGRO LTDA - Vargem Grande (VBA)",
      );
      expect(formatCorporateBranch(undefined, "Juina")).toBe("VB AGRO LTDA - JUINA (VBJ)");
      expect(formatCorporateBranch(undefined, "Terenos")).toBe("VB AGRO LTDA - TERENOS (VMS)");
    });

    it("deve formatar corretamente por sigla da filial", () => {
      expect(formatCorporateBranch(undefined, "VBT")).toBe("VB AGRO LTDA - CASTANHEIRA (VBT)");
    });

    it("deve resolver via tenantId e filialStr não mapeado", () => {
      expect(formatCorporateBranch(undefined, undefined, "2345")).toBe(
        "VB AGRO LTDA - Vargem Grande (VBA)",
      );
      expect(formatCorporateBranch(undefined, undefined, "custom-tenant")).toBe("custom-tenant");
      expect(formatCorporateBranch(undefined, "Filial XYZ")).toBe("Filial XYZ");
    });
  });

  describe("isPuraFeUser e fluxos Pura Fé", () => {
    const puraUser = {
      id: "u1",
      name: "Pura",
      email: "admin@purafe.org",
      role: "ADMIN" as const,
      tenantId: "PURAFE",
      tenantName: "Igreja Pura Fé",
    };

    it("deve identificar usuário Pura Fé", () => {
      expect(isPuraFeUser(puraUser as any)).toBe(true);
      expect(isVnmbUser(puraUser as any)).toBe(false);
    });

    it("deve retornar apenas opção PURAFE nos filtros e opções primárias", () => {
      const opts = getCompanyFilterOptions(puraUser as any, [
        { code: "PURAFE", name: "IGREJA PURA FÉ", acronym: "IPF" } as any,
      ]);
      expect(opts).toEqual([{ label: "IGREJA PURA FÉ (IPF)", value: "PURAFE" }]);

      const prim = getPrimaryCompanyOptions(puraUser as any);
      expect(prim).toHaveLength(1);
      expect(prim[0].code).toBe("PURAFE");
    });
  });

  describe("getTenantDisplayName com availableTenants", () => {
    it("deve resolver pelo availableTenants do usuário ou retornar o próprio tenantId", () => {
      const user = {
        availableTenants: [
          { id: "t1", name: "VBA" },
          { id: "t2", name: "Unidade Custom" },
        ],
      } as any;
      expect(getTenantDisplayName("t1", user)).toBe("VB AGRO LTDA - Vargem Grande (VBA)");
      expect(getTenantDisplayName("t2", user)).toBe("Unidade Custom");
      expect(getTenantDisplayName("desconhecido", user)).toBe("desconhecido");
    });
  });

  describe("resolvePurchaseRequestBranch", () => {
    it("deve resolver por branchName, notes, companyCode, filialCode, corporateFilial, tenantId e null", () => {
      expect(resolvePurchaseRequestBranch(null)).toBe("VB AGRO LTDA");
      expect(resolvePurchaseRequestBranch({ branchName: "2345" })).toBe(
        "VB AGRO LTDA - Vargem Grande (VBA)",
      );
      expect(resolvePurchaseRequestBranch({ branchName: "Fazenda Sul" })).toBe("Fazenda Sul");
      expect(
        resolvePurchaseRequestBranch({ notes: "Obs\nEmpresa/Unidade: 2346\nMais" }),
      ).toBe("VB AGRO LTDA - Colina (VBB)");
      expect(
        resolvePurchaseRequestBranch({ notes: "Empresa/Unidade: Unidade Especial" }),
      ).toBe("Unidade Especial");
      expect(resolvePurchaseRequestBranch({ companyCode: "2363" })).toBe(
        "VB AGRO LTDA - CASTANHEIRA (VBT)",
      );
      expect(resolvePurchaseRequestBranch({ filialCode: "2364" })).toBe(
        "VB AGRO LTDA - TERENOS (VMS)",
      );
      expect(resolvePurchaseRequestBranch({ corporateFilial: "2394" })).toBe(
        "VB AGRO LTDA - JUINA (VBJ)",
      );
      expect(resolvePurchaseRequestBranch({ tenantId: "2397" })).toBe(
        "VB AGRO LTDA - TAPURAH (VBC)",
      );
      expect(resolvePurchaseRequestBranch({ corporateColigada: 1, corporateFilial: 99 })).toBe(
        "Coligada 1 / Filial 99",
      );
    });
  });
});
