import { apiClient, cleanFilterParam, cleanTenantParam } from "@/lib/api-client";
import { ApprovalFlowType, ApproverType } from "./admin";

export type ObraStatus = "Planejamento" | "EmAndamento" | "Pausada" | "Concluida";
export type ObraRequestStatus = "Pending" | "Approved" | "Rejected";

export interface ObraApprovalRule {
  id?: string;
  flowType?: ApprovalFlowType;
  level: number;
  minAmount: number;
  maxAmount: number | null;
  approverType: ApproverType;
  approverIdentifier: string;
  approverName: string;
  active?: boolean;
  order?: number;
}

export interface Obra {
  id: string;
  code: string;
  name: string;
  companyCode: string;
  status: ObraStatus;
  description?: string | null;
  deliveryAddress?: string | null;
  deliveryCity?: string | null;
  deliveryState?: string | null;
  deliveryZipCode?: string | null;
  deliveryContact?: string | null;
  deliveryWindow?: string | null;
  managerId?: string | null;
  managerName?: string | null;
  managerEmail?: string | null;
  estimatedBudget?: number | null;
  startDate?: string | null;
  expectedEndDate?: string | null;
  requestedByName?: string | null;
  requestedByEmail?: string | null;
  approvedByName?: string | null;
  approvedByEmail?: string | null;
  totalCommitted?: number;
  requestsCount?: number;
  approvalRulesCount?: number;
  approvalRules?: ObraApprovalRule[];
  purchaseRequests?: any[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ObraCreationRequest {
  id: string;
  code: string;
  suggestedName: string;
  companyCode: string;
  deliveryAddress: string;
  deliveryCity?: string | null;
  deliveryState?: string | null;
  deliveryZipCode?: string | null;
  deliveryContact?: string | null;
  suggestedManagerName?: string | null;
  suggestedManagerEmail?: string | null;
  expectedStartDate?: string | null;
  justification?: string | null;
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string | null;
  status: ObraRequestStatus;
  rejectionReason?: string | null;
  reviewedByName?: string | null;
  reviewedByEmail?: string | null;
  reviewedAt?: string | null;
  obraId?: string | null;
  obra?: { id: string; code: string; name: string; status: ObraStatus } | null;
  createdAt?: string;
}

export interface CreateObraPayload {
  name: string;
  companyCode: string;
  status?: ObraStatus;
  description?: string;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryState?: string;
  deliveryZipCode?: string;
  deliveryContact?: string;
  deliveryWindow?: string;
  managerId?: string;
  managerName?: string;
  managerEmail?: string;
  estimatedBudget?: number;
  startDate?: string;
  expectedEndDate?: string;
  approvalRules?: ObraApprovalRule[];
}

export interface CreateObraRequestPayload {
  suggestedName: string;
  companyCode: string;
  deliveryAddress: string;
  deliveryCity?: string;
  deliveryState?: string;
  deliveryZipCode?: string;
  deliveryContact?: string;
  suggestedManagerName?: string;
  suggestedManagerEmail?: string;
  expectedStartDate?: string;
  justification?: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string;
}

export interface ApproveObraRequestPayload extends Partial<CreateObraPayload> {}

export const obrasApi = {
  list(params?: { companyCode?: string; status?: string; search?: string; managerId?: string }) {
    const qs = new URLSearchParams();
    const company = cleanTenantParam(params?.companyCode);
    if (company) qs.append("companyCode", company);
    const status = cleanFilterParam(params?.status);
    if (status) qs.append("status", status);
    const search = cleanFilterParam(params?.search);
    if (search) qs.append("search", search);
    if (params?.managerId) qs.append("managerId", params.managerId);
    const q = qs.toString();
    return apiClient.get<Obra[]>(`/api/obras${q ? `?${q}` : ""}`);
  },

  listPublic(companyCode?: string) {
    const qs = new URLSearchParams();
    const company = cleanTenantParam(companyCode);
    if (company) qs.append("companyCode", company);
    const q = qs.toString();
    return apiClient.get<Obra[]>(`/api/obras/public${q ? `?${q}` : ""}`);
  },

  getById(id: string) {
    return apiClient.get<Obra>(`/api/obras/${id}`);
  },

  create(payload: CreateObraPayload) {
    return apiClient.post<Obra>("/api/obras", payload);
  },

  update(id: string, payload: Partial<CreateObraPayload>) {
    return apiClient.patch<Obra>(`/api/obras/${id}`, payload);
  },

  remove(id: string) {
    return apiClient.delete<{ success: boolean }>(`/api/obras/${id}`);
  },

  createExternalRequest(payload: CreateObraRequestPayload) {
    return apiClient.post<ObraCreationRequest>("/api/obras/requests", payload);
  },

  listRequests(status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiClient.get<ObraCreationRequest[]>(`/api/obras/requests${qs}`);
  },

  listPublicRequests(email: string) {
    return apiClient.get<ObraCreationRequest[]>(
      `/api/obras/requests/public?email=${encodeURIComponent(email)}`,
    );
  },

  approveRequest(id: string, payload: ApproveObraRequestPayload) {
    return apiClient.post<{ request: ObraCreationRequest; obra: Obra }>(
      `/api/obras/requests/${id}/approve`,
      payload,
    );
  },

  rejectRequest(id: string, rejectionReason: string) {
    return apiClient.post<ObraCreationRequest>(`/api/obras/requests/${id}/reject`, {
      rejectionReason,
    });
  },
};
