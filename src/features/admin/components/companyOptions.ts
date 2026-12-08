import type { SelectOption } from "@/components/ui/select/Select";
import type { CompanyBranchConfig } from "@/lib/api/admin";
import { getCanonicalCompanyCode } from "@/lib/constants/companies";
import { isBranchScope } from "../utils/approval-ranges";

/**
 * Opções do seletor de empresa das alçadas: cada matriz seguida das filiais que
 * podem ter alçada própria. Empresas sem matriz conhecida aparecem soltas no fim.
 */
export function buildCompanyOptions(companies: CompanyBranchConfig[]): SelectOption[] {
  const branches = companies.filter((c) => isBranchScope(c.code));
  const roots = companies.filter((c) => !isBranchScope(c.code) && c.type === "Matriz");
  const rootList = roots.length > 0 ? roots : companies.filter((c) => !isBranchScope(c.code));
  const used = new Set<string>();
  const options: SelectOption[] = [];

  const byName = (a: CompanyBranchConfig, b: CompanyBranchConfig) =>
    a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });

  for (const root of [...rootList].sort(byName)) {
    used.add(root.code);
    options.push({
      label: `${root.acronym} · ${root.name}`,
      value: root.code,
      icon: "building-07",
    });
    const rootCanonical = getCanonicalCompanyCode(root.code);
    branches
      .filter((b) => getCanonicalCompanyCode(b.code) === rootCanonical)
      .sort((a, b) => a.unitName.localeCompare(b.unitName, "pt-BR", { sensitivity: "base" }))
      .forEach((b) => {
        used.add(b.code);
        options.push({
          label: `↳ ${b.acronym} · ${b.unitName}${b.active ? "" : " (inativa)"}`,
          value: b.code,
          icon: "building-01",
        });
      });
  }

  for (const b of branches.filter((c) => !used.has(c.code))) {
    options.push({ label: `${b.acronym} · ${b.unitName}`, value: b.code, icon: "building-01" });
  }
  return options;
}
