import type { ApprovalFlowType, ApprovalRuleConfig } from "@/lib/api/admin";
import { getCanonicalCompanyCode } from "@/lib/constants/companies";
import { formatCurrency } from "@/lib/utils/format-display";

export interface ValueRangeGroup {
  rangeKey: string;
  minAmount: number;
  maxAmount: number | null;
  rules: ApprovalRuleConfig[];
}

export type RangeIssueSeverity = "error" | "warning" | "info";

export interface RangeIssue {
  severity: RangeIssueSeverity;
  message: string;
  /** Range the issue belongs to; undefined for issues about the whole workflow. */
  rangeKey?: string;
}

export function getRangeKey(minAmount: number, maxAmount: number | null): string {
  return `${minAmount}_${maxAmount ?? "inf"}`;
}

export function formatRangeLabel(min: number, max: number | null): string {
  if (max === null) return `Acima de ${formatCurrency(min)}`;
  if (min === 0) return `Até ${formatCurrency(max)}`;
  return `${formatCurrency(min)} a ${formatCurrency(max)}`;
}

export function getFlowType(rule: Pick<ApprovalRuleConfig, "flowType">): ApprovalFlowType {
  return rule.flowType || "solicitacao";
}

/** Filiais da VB Agro que podem ter alçada própria (mesma lista do backend). */
export const BRANCH_SCOPE_CODES = [
  "2345",
  "2346",
  "2363",
  "2364",
  "2394",
  "2395",
  "2396",
  "2397",
  "2419",
];

/**
 * Código sob o qual as regras de uma empresa são gravadas: a própria filial quando
 * for filial com escopo próprio, senão o código canônico da matriz (aliases incluídos).
 */
export function getRuleScope(code?: string | null): string {
  const trimmed = String(code ?? "").trim();
  if (BRANCH_SCOPE_CODES.includes(trimmed)) return trimmed;
  return getCanonicalCompanyCode(code);
}

export function isBranchScope(code?: string | null): boolean {
  return getRuleScope(code) !== getCanonicalCompanyCode(code);
}

export function matchesCompany(ruleCompany: string | undefined, companyCode: string): boolean {
  return getRuleScope(ruleCompany) === getRuleScope(companyCode);
}

export function filterRules(
  rules: ApprovalRuleConfig[],
  companyCode: string,
  flowType: ApprovalFlowType,
): ApprovalRuleConfig[] {
  return rules
    .filter((r) => matchesCompany(r.companyCode, companyCode) && getFlowType(r) === flowType)
    .sort((a, b) => a.minAmount - b.minAmount || a.level - b.level || a.order - b.order);
}

export function sortSteps(rules: ApprovalRuleConfig[]): ApprovalRuleConfig[] {
  return [...rules].sort((a, b) => a.level - b.level || a.order - b.order);
}

export function groupIntoRanges(rules: ApprovalRuleConfig[]): ValueRangeGroup[] {
  const groups = new Map<string, ValueRangeGroup>();
  for (const rule of rules) {
    const key = getRangeKey(rule.minAmount, rule.maxAmount);
    if (!groups.has(key)) {
      groups.set(key, {
        rangeKey: key,
        minAmount: rule.minAmount,
        maxAmount: rule.maxAmount,
        rules: [],
      });
    }
    groups.get(key)!.rules.push(rule);
  }
  return Array.from(groups.values())
    .map((g) => ({ ...g, rules: sortSteps(g.rules) }))
    .sort((a, b) => a.minAmount - b.minAmount);
}

/** Suggested minimum for a new range: one cent above the current highest ceiling. */
export function suggestNextMin(ranges: ValueRangeGroup[]): number {
  if (ranges.length === 0) return 0;
  const last = ranges[ranges.length - 1];
  if (last.maxAmount === null) return Number((last.minAmount + 50000).toFixed(2));
  return Number((last.maxAmount + 0.01).toFixed(2));
}

export function diagnoseRanges(ranges: ValueRangeGroup[]): RangeIssue[] {
  const issues: RangeIssue[] = [];

  if (ranges.length === 0) {
    issues.push({
      severity: "warning",
      message:
        "Nenhuma faixa de valor configurada. Solicitações deste fluxo não terão aprovadores.",
    });
    return issues;
  }

  if (ranges[0].minAmount > 0) {
    issues.push({
      severity: "warning",
      rangeKey: ranges[0].rangeKey,
      message: `Valores abaixo de ${formatCurrency(ranges[0].minAmount)} não são cobertos por nenhuma faixa.`,
    });
  }

  for (const r of ranges) {
    const active = r.rules.filter((s) => s.active);
    if (active.length === 0) {
      issues.push({
        severity: "error",
        rangeKey: r.rangeKey,
        message: `A faixa ${formatRangeLabel(r.minAmount, r.maxAmount)} não tem nenhum aprovador ativo.`,
      });
    }
    for (const st of r.rules) {
      if (!st.approverIdentifier?.trim()) {
        issues.push({
          severity: "error",
          rangeKey: r.rangeKey,
          message: `O nível ${st.level} da faixa ${formatRangeLabel(r.minAmount, r.maxAmount)} está sem aprovador definido.`,
        });
      }
    }
    const levels = r.rules.map((s) => s.level);
    const duplicated = levels.filter((lvl, i) => levels.indexOf(lvl) !== i);
    if (duplicated.length > 0) {
      issues.push({
        severity: "warning",
        rangeKey: r.rangeKey,
        message: `A faixa ${formatRangeLabel(r.minAmount, r.maxAmount)} tem mais de um aprovador no nível ${duplicated[0]}.`,
      });
    }
    if (r.rules.length > 0 && !r.rules.some((s) => s.level === 1)) {
      issues.push({
        severity: "info",
        rangeKey: r.rangeKey,
        message: `A faixa ${formatRangeLabel(r.minAmount, r.maxAmount)} não tem nível 1, então herda os níveis das faixas anteriores.`,
      });
    }
  }

  for (let i = 0; i < ranges.length - 1; i++) {
    const cur = ranges[i];
    const next = ranges[i + 1];
    if (cur.maxAmount === null) {
      issues.push({
        severity: "error",
        rangeKey: cur.rangeKey,
        message: `A faixa ${formatRangeLabel(cur.minAmount, cur.maxAmount)} não tem teto e se sobrepõe às faixas seguintes.`,
      });
    } else if (cur.maxAmount >= next.minAmount) {
      issues.push({
        severity: "error",
        rangeKey: next.rangeKey,
        message: `Sobreposição: a faixa até ${formatCurrency(cur.maxAmount)} invade a faixa que começa em ${formatCurrency(next.minAmount)}.`,
      });
    } else if (next.minAmount - cur.maxAmount > 0.05) {
      issues.push({
        severity: "warning",
        rangeKey: next.rangeKey,
        message: `Lacuna: valores entre ${formatCurrency(cur.maxAmount)} e ${formatCurrency(next.minAmount)} não têm alçada.`,
      });
    }
  }

  return issues;
}

export interface SimulationResult {
  range: ValueRangeGroup | null;
  /** Steps that would be required, in order. Mirrors the backend resolution logic. */
  chain: ApprovalRuleConfig[];
  inherited: boolean;
}

/**
 * Resolves which approvers a given amount would need, mirroring
 * purchase-requests.service (backend): picks the matching range (or the last one
 * when the amount is above every range) and, when that range has no level 1,
 * inherits lower levels from the previous ranges.
 */
export function simulateApproval(ranges: ValueRangeGroup[], amount: number): SimulationResult {
  const activeRanges = ranges
    .map((r) => ({ ...r, rules: r.rules.filter((s) => s.active) }))
    .filter((r) => r.rules.length > 0);

  if (isNaN(amount) || amount < 0 || activeRanges.length === 0) {
    return { range: null, chain: [], inherited: false };
  }

  let idx = activeRanges.findIndex(
    (r) => amount >= r.minAmount && (r.maxAmount === null || amount <= r.maxAmount),
  );
  if (idx === -1) {
    const last = activeRanges[activeRanges.length - 1];
    if (amount >= last.minAmount) idx = activeRanges.length - 1;
    else return { range: null, chain: [], inherited: false };
  }

  const target = activeRanges[idx];
  const original = ranges.find((r) => r.rangeKey === target.rangeKey) ?? null;

  if (target.rules.some((s) => s.level === 1)) {
    return { range: original, chain: sortSteps(target.rules), inherited: false };
  }

  const levelMap = new Map<number, ApprovalRuleConfig>();
  for (const rg of activeRanges.slice(0, idx + 1)) {
    for (const s of rg.rules) {
      if (!levelMap.has(s.level)) levelMap.set(s.level, s);
    }
  }
  return { range: original, chain: sortSteps(Array.from(levelMap.values())), inherited: true };
}

/** Normalizes the rules of one company/flow before sending them to the batch endpoint. */
export function normalizeRulesForSave(
  rules: ApprovalRuleConfig[],
  companyCode: string,
  flowType: ApprovalFlowType,
): ApprovalRuleConfig[] {
  const scope = getRuleScope(companyCode);
  return rules
    .filter((r) => matchesCompany(r.companyCode, companyCode) && getFlowType(r) === flowType)
    .map((r) => ({
      ...r,
      companyCode: scope,
      flowType,
      level: Number(r.level) || 1,
      order: Number(r.order) || Number(r.level) || 1,
      minAmount: Number(r.minAmount) || 0,
      maxAmount: r.maxAmount === null || r.maxAmount === undefined ? null : Number(r.maxAmount),
      approverType: r.approverType || "user",
      approverIdentifier: String(r.approverIdentifier || "").trim(),
      approverName: String(r.approverName || r.approverIdentifier || "").trim(),
      department: r.department || undefined,
      active: r.active !== false,
    }));
}

let idCounter = 0;
export function newRuleId(): string {
  idCounter += 1;
  return `rule-${Date.now()}-${idCounter}`;
}
