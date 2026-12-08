import { useCallback, useEffect, useMemo, useState } from "react";
import type { ApprovalFlowType, ApprovalRuleConfig, CompanyBranchConfig } from "@/lib/api/admin";
import {
  diagnoseRanges,
  filterRules,
  getFlowType,
  getRangeKey,
  getRuleScope,
  groupIntoRanges,
  matchesCompany,
  newRuleId,
  normalizeRulesForSave,
  type ValueRangeGroup,
} from "../utils/approval-ranges";
import { getCanonicalCompanyCode } from "@/lib/constants/companies";
import { useApprovalRules, useSaveApprovalRules } from "./useAdminData";

export interface StepInput {
  level: number;
  approverIdentifier: string;
  approverName: string;
  active: boolean;
}

function pickDefaultCompany(companies: CompanyBranchConfig[], rules: ApprovalRuleConfig[]): string {
  const matrizes = companies.filter((c) => c.type === "Matriz");
  const pool = matrizes.length > 0 ? matrizes : companies;
  const withRules = pool.find((c) => rules.some((r) => matchesCompany(r.companyCode, c.code)));
  return (withRules ?? pool[0])?.code ?? "";
}

export function useApprovalWorkflow(companies: CompanyBranchConfig[]) {
  const rulesQuery = useApprovalRules();
  const saveMutation = useSaveApprovalRules();

  const [draft, setDraft] = useState<ApprovalRuleConfig[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [companyCode, setCompanyCode] = useState("");
  const [flowType, setFlowType] = useState<ApprovalFlowType>("solicitacao");

  useEffect(() => {
    if (rulesQuery.data && !isDirty) setDraft(rulesQuery.data);
  }, [rulesQuery.data, isDirty]);

  useEffect(() => {
    if (companies.length === 0) return;
    if (companyCode && companies.some((c) => c.code === companyCode)) return;
    setCompanyCode(pickDefaultCompany(companies, rulesQuery.data ?? []));
  }, [companies, companyCode, rulesQuery.data]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const parentCode = getCanonicalCompanyCode(companyCode);
  const isBranch = !!companyCode && getRuleScope(companyCode) !== parentCode;
  const ownRules = useMemo(
    () => filterRules(draft, companyCode, flowType),
    [draft, companyCode, flowType],
  );
  /** Filial sem regras próprias neste fluxo: mostra (só leitura) as alçadas da matriz. */
  const inheriting = isBranch && ownRules.length === 0;
  const scopedRules = useMemo(
    () => (inheriting ? filterRules(draft, parentCode, flowType) : ownRules),
    [inheriting, draft, parentCode, flowType, ownRules],
  );
  const ranges = useMemo(() => groupIntoRanges(scopedRules), [scopedRules]);
  const issues = useMemo(() => diagnoseRanges(ranges), [ranges]);

  const mutate = useCallback((fn: (prev: ApprovalRuleConfig[]) => ApprovalRuleConfig[]) => {
    setDraft(fn);
    setIsDirty(true);
  }, []);

  const buildRule = useCallback(
    (min: number, max: number | null, step: StepInput): ApprovalRuleConfig => ({
      id: newRuleId(),
      companyCode,
      flowType,
      level: step.level,
      order: step.level,
      minAmount: min,
      maxAmount: max,
      approverType: "user",
      approverIdentifier: step.approverIdentifier,
      approverName: step.approverName,
      department: undefined,
      active: step.active,
    }),
    [companyCode, flowType],
  );

  const createRange = useCallback(
    (min: number, max: number | null, firstStep: StepInput) => {
      mutate((prev) => [...prev, buildRule(min, max, firstStep)]);
      return getRangeKey(min, max);
    },
    [mutate, buildRule],
  );

  const updateRangeLimits = useCallback(
    (range: ValueRangeGroup, min: number, max: number | null) => {
      const ids = new Set(range.rules.map((r) => r.id));
      mutate((prev) =>
        prev.map((r) => (ids.has(r.id) ? { ...r, minAmount: min, maxAmount: max } : r)),
      );
      return getRangeKey(min, max);
    },
    [mutate],
  );

  const deleteRange = useCallback(
    (range: ValueRangeGroup) => {
      const ids = new Set(range.rules.map((r) => r.id));
      mutate((prev) => prev.filter((r) => !ids.has(r.id)));
    },
    [mutate],
  );

  const duplicateRange = useCallback(
    (range: ValueRangeGroup, min: number, max: number | null) => {
      mutate((prev) => [
        ...prev,
        ...range.rules.map((r) => ({ ...r, id: newRuleId(), minAmount: min, maxAmount: max })),
      ]);
      return getRangeKey(min, max);
    },
    [mutate],
  );

  const addStep = useCallback(
    (range: ValueRangeGroup, step: StepInput) => {
      mutate((prev) => [...prev, buildRule(range.minAmount, range.maxAmount, step)]);
    },
    [mutate, buildRule],
  );

  const updateStep = useCallback(
    (ruleId: string, step: StepInput) => {
      mutate((prev) =>
        prev.map((r) =>
          r.id === ruleId
            ? {
                ...r,
                level: step.level,
                order: r.level === step.level ? r.order : step.level,
                approverType: "user",
                approverIdentifier: step.approverIdentifier,
                approverName: step.approverName,
                active: step.active,
              }
            : r,
        ),
      );
    },
    [mutate],
  );

  const toggleStep = useCallback(
    (ruleId: string) => {
      mutate((prev) => prev.map((r) => (r.id === ruleId ? { ...r, active: !r.active } : r)));
    },
    [mutate],
  );

  const deleteStep = useCallback(
    (ruleId: string) => {
      mutate((prev) => prev.filter((r) => r.id !== ruleId));
    },
    [mutate],
  );

  const moveStep = useCallback(
    (range: ValueRangeGroup, index: number, direction: "up" | "down") => {
      const targetIdx = direction === "up" ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= range.rules.length) return;
      const current = range.rules[index];
      const neighbor = range.rules[targetIdx];
      mutate((prev) =>
        prev.map((r) => {
          if (r.id === current.id) return { ...r, level: neighbor.level, order: neighbor.order };
          if (r.id === neighbor.id) return { ...r, level: current.level, order: current.order };
          return r;
        }),
      );
    },
    [mutate],
  );

  const copyFromCompany = useCallback(
    (sourceCompany: string) => {
      const source = filterRules(draft, sourceCompany, flowType);
      if (source.length === 0) return 0;
      mutate((prev) => [
        ...prev.filter(
          (r) => !(matchesCompany(r.companyCode, companyCode) && getFlowType(r) === flowType),
        ),
        ...source.map((r) => ({ ...r, id: newRuleId(), companyCode, flowType })),
      ]);
      return source.length;
    },
    [draft, flowType, companyCode, mutate],
  );

  /** Copia as alçadas da matriz para a filial, que passa a ter fluxo próprio. */
  const customizeBranch = useCallback(() => {
    if (!isBranch) return 0;
    const source = filterRules(draft, parentCode, flowType);
    mutate((prev) => [
      ...prev,
      ...source.map((r) => ({ ...r, id: newRuleId(), companyCode, flowType })),
    ]);
    return source.length;
  }, [isBranch, draft, parentCode, flowType, companyCode, mutate]);

  /** Remove as regras próprias da filial para que ela volte a herdar da matriz. */
  const revertToInherit = useCallback(() => {
    if (!isBranch) return;
    mutate((prev) =>
      prev.filter(
        (r) => !(matchesCompany(r.companyCode, companyCode) && getFlowType(r) === flowType),
      ),
    );
  }, [isBranch, companyCode, flowType, mutate]);

  const discard = useCallback(() => {
    setDraft(rulesQuery.data ?? []);
    setIsDirty(false);
  }, [rulesQuery.data]);

  const save = useCallback(async () => {
    const canonicalRules = normalizeRulesForSave(draft, companyCode, flowType);
    await saveMutation.mutateAsync({
      companyCode: getRuleScope(companyCode),
      flowType,
      rules: canonicalRules,
    });
    setIsDirty(false);
  }, [draft, companyCode, flowType, saveMutation]);

  const companiesWithRules = useMemo(
    () =>
      companies.filter(
        (c) =>
          getRuleScope(c.code) !== getRuleScope(companyCode) &&
          filterRules(draft, c.code, flowType).length > 0,
      ),
    [companies, companyCode, draft, flowType],
  );

  return {
    loading: rulesQuery.isLoading,
    error: rulesQuery.error,
    refetch: rulesQuery.refetch,
    companyCode,
    setCompanyCode: (code: string) => {
      setCompanyCode(code);
      setIsDirty(false);
      setDraft(rulesQuery.data ?? []);
    },
    flowType,
    isBranch,
    parentCode,
    inheriting,
    customizeBranch,
    revertToInherit,
    setFlowType: (type: ApprovalFlowType) => {
      setFlowType(type);
      setIsDirty(false);
      setDraft(rulesQuery.data ?? []);
    },
    ranges,
    scopedRules,
    issues,
    isDirty,
    saving: saveMutation.isPending,
    companiesWithRules,
    createRange,
    updateRangeLimits,
    deleteRange,
    duplicateRange,
    addStep,
    updateStep,
    toggleStep,
    deleteStep,
    moveStep,
    copyFromCompany,
    discard,
    save,
  };
}

export type ApprovalWorkflow = ReturnType<typeof useApprovalWorkflow>;
