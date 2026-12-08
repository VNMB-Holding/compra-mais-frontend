import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminApi,
  type ApprovalFlowType,
  type ApprovalRuleConfig,
  type CompanyBranchConfig,
} from "@/lib/api/admin";
import { COMPANIES_QUERY_KEY, useCompanies } from "@/hooks/useCompanies";

export const ADMIN_QUERY_KEYS = {
  companies: COMPANIES_QUERY_KEY,
  approvalRules: ["admin", "approval-rules"] as const,
  approvers: ["admin", "approvers"] as const,
};

export { useCompanies };

export function useApprovalRules() {
  return useQuery<ApprovalRuleConfig[]>({
    queryKey: ADMIN_QUERY_KEYS.approvalRules,
    queryFn: () => adminApi.getApprovalRules(),
    staleTime: 60 * 1000,
  });
}

export function useApprovers() {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.approvers,
    queryFn: () => adminApi.getApprovers(),
    staleTime: 5 * 60 * 1000,
  });
}

export type CompanyFormData = Omit<CompanyBranchConfig, "id">;

export function useSaveCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: CompanyFormData }) =>
      id ? adminApi.updateCompany(id, data) : adminApi.createCompany(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.companies }),
  });
}

export function useToggleCompanyStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      adminApi.toggleCompanyStatus(id, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.companies }),
  });
}

export function useSaveApprovalRules() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      companyCode,
      flowType,
      rules,
    }: {
      companyCode: string;
      flowType: ApprovalFlowType;
      rules: ApprovalRuleConfig[];
    }) => adminApi.batchSaveApprovalRules(companyCode, rules, flowType),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.approvalRules }),
  });
}
