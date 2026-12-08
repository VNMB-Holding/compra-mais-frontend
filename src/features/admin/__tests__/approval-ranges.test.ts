import { describe, it, expect } from "vitest";
import type { ApprovalRuleConfig } from "@/lib/api/admin";
import {
  diagnoseRanges,
  filterRules,
  formatRangeLabel,
  getRuleScope,
  groupIntoRanges,
  isBranchScope,
  normalizeRulesForSave,
  simulateApproval,
  suggestNextMin,
} from "../utils/approval-ranges";

let n = 0;
function rule(partial: Partial<ApprovalRuleConfig>): ApprovalRuleConfig {
  n += 1;
  return {
    id: `r${n}`,
    companyCode: "2313",
    flowType: "solicitacao",
    level: 1,
    order: 1,
    minAmount: 0,
    maxAmount: 10000,
    approverType: "user",
    approverIdentifier: `user${n}@x.com`,
    approverName: `User ${n}`,
    active: true,
    ...partial,
  };
}

describe("formatRangeLabel", () => {
  it("formats the three kinds of range", () => {
    expect(formatRangeLabel(0, 1000)).toMatch(/^Até R\$/);
    expect(formatRangeLabel(1000, null)).toMatch(/^Acima de R\$/);
    expect(formatRangeLabel(1000, 5000)).toMatch(/ a R\$/);
  });
});

describe("getRuleScope", () => {
  it("keeps branch codes and folds matriz aliases", () => {
    expect(getRuleScope("2345")).toBe("2345");
    expect(getRuleScope("vb-agro")).toBe("2313");
    expect(getRuleScope("2313")).toBe("2313");
    expect(getRuleScope(undefined)).toBe("TODAS");
    expect(isBranchScope("2345")).toBe(true);
    expect(isBranchScope("2313")).toBe(false);
  });
});

describe("filterRules", () => {
  it("separates matriz (with aliases) from branch-specific rules", () => {
    const rules = [
      rule({ companyCode: "2313" }),
      rule({ companyCode: "vb-agro" }),
      rule({ companyCode: "2345" }),
      rule({ companyCode: "VNMB" }),
      rule({ companyCode: "2313", flowType: "pedido" }),
    ];
    expect(filterRules(rules, "2313", "solicitacao").map((r) => r.companyCode)).toEqual([
      "2313",
      "vb-agro",
    ]);
    expect(filterRules(rules, "2345", "solicitacao").map((r) => r.companyCode)).toEqual(["2345"]);
  });

  it("treats missing flowType as solicitacao", () => {
    const rules = [rule({ flowType: undefined })];
    expect(filterRules(rules, "2313", "solicitacao")).toHaveLength(1);
    expect(filterRules(rules, "2313", "pedido")).toHaveLength(0);
  });
});

describe("groupIntoRanges", () => {
  it("groups by limits and sorts ranges and steps", () => {
    const rules = [
      rule({ minAmount: 10000.01, maxAmount: null, level: 2 }),
      rule({ minAmount: 0, maxAmount: 10000, level: 2 }),
      rule({ minAmount: 0, maxAmount: 10000, level: 1 }),
    ];
    const ranges = groupIntoRanges(rules);
    expect(ranges).toHaveLength(2);
    expect(ranges[0].minAmount).toBe(0);
    expect(ranges[0].rules.map((r) => r.level)).toEqual([1, 2]);
  });
});

describe("suggestNextMin", () => {
  it("starts at zero and continues one cent above the last ceiling", () => {
    expect(suggestNextMin([])).toBe(0);
    const ranges = groupIntoRanges([rule({ minAmount: 0, maxAmount: 5000 })]);
    expect(suggestNextMin(ranges)).toBe(5000.01);
  });
});

describe("diagnoseRanges", () => {
  it("reports no issues for a continuous configuration", () => {
    const ranges = groupIntoRanges([
      rule({ minAmount: 0, maxAmount: 10000 }),
      rule({ minAmount: 10000.01, maxAmount: null }),
    ]);
    expect(diagnoseRanges(ranges)).toEqual([]);
  });

  it("detects gaps, overlaps, missing approvers and inactive ranges", () => {
    const ranges = groupIntoRanges([
      rule({ minAmount: 0, maxAmount: 10000 }),
      rule({ minAmount: 9000, maxAmount: 20000 }),
      rule({ minAmount: 30000, maxAmount: 40000, approverIdentifier: "" }),
      rule({ minAmount: 50000, maxAmount: null, active: false }),
    ]);
    const messages = diagnoseRanges(ranges).map((i) => `${i.severity}:${i.message}`);
    expect(messages.some((m) => m.startsWith("error:Sobreposição"))).toBe(true);
    expect(messages.some((m) => m.startsWith("warning:Lacuna"))).toBe(true);
    expect(messages.some((m) => m.includes("sem aprovador"))).toBe(true);
    expect(messages.some((m) => m.includes("nenhum aprovador ativo"))).toBe(true);
  });

  it("flags inherited levels as info", () => {
    const ranges = groupIntoRanges([
      rule({ minAmount: 0, maxAmount: 10000 }),
      rule({ minAmount: 10000.01, maxAmount: null, level: 2 }),
    ]);
    const issues = diagnoseRanges(ranges);
    expect(issues).toHaveLength(1);
    expect(issues[0].severity).toBe("info");
  });
});

describe("simulateApproval", () => {
  const base = [
    rule({ minAmount: 0, maxAmount: 10000, level: 1, approverName: "Gerente" }),
    rule({ minAmount: 10000.01, maxAmount: 50000, level: 2, approverName: "Diretor" }),
    rule({ minAmount: 50000.01, maxAmount: 100000, level: 1, approverName: "CFO" }),
  ];

  it("returns the matching range chain", () => {
    const result = simulateApproval(groupIntoRanges(base), 5000);
    expect(result.chain.map((s) => s.approverName)).toEqual(["Gerente"]);
    expect(result.inherited).toBe(false);
  });

  it("inherits lower levels when the range has no level 1", () => {
    const result = simulateApproval(groupIntoRanges(base), 20000);
    expect(result.chain.map((s) => s.approverName)).toEqual(["Gerente", "Diretor"]);
    expect(result.inherited).toBe(true);
  });

  it("falls back to the last range above every ceiling", () => {
    const result = simulateApproval(groupIntoRanges(base), 999999);
    expect(result.chain.map((s) => s.approverName)).toEqual(["CFO"]);
  });

  it("ignores inactive steps and returns empty for invalid amounts", () => {
    const ranges = groupIntoRanges([rule({ active: false })]);
    expect(simulateApproval(ranges, 100).range).toBeNull();
    expect(simulateApproval(groupIntoRanges(base), NaN).range).toBeNull();
  });
});

describe("normalizeRulesForSave", () => {
  it("keeps only the scoped rules and canonicalizes matriz aliases", () => {
    const rules = [
      rule({ companyCode: "vb-agro", approverIdentifier: "  a@x.com ", approverName: "" }),
      rule({ companyCode: "2345" }),
      rule({ companyCode: "VNMB" }),
    ];
    const result = normalizeRulesForSave(rules, "2313", "solicitacao");
    expect(result).toHaveLength(1);
    expect(result[0].companyCode).toBe("2313");
    expect(result[0].approverIdentifier).toBe("a@x.com");
    expect(result[0].approverName).toBe("a@x.com");
  });
});
