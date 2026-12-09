import { apiClient, cleanTenantParam, cleanFilterParam } from "@/lib/api-client";

export interface PurchaseRequest {
  id: string;
  tenantId: string;
  code: string;
  description: string;
  requesterId?: string;
  requesterName?: string;
  requesterEmail?: string;
  requesterPhone?: string;
  department?: string;
  branchName?: string;
  justification?: string;
  deliveryLocation?: string;
  deliveryWindow?: string;
  preferredSupplier?: string;
  paymentTerms?: string;
  purchaseType?: string;
  priority?: string;
  notes?: string;
  estimatedBudget: number;
  status:
    | "Draft"
    | "AwaitingApproval"
    | "Approved"
    | "Rejected"
    | "InQuote"
    | "Finished"
    | "Pending"
    | "UnderAnalysis"
    | "Cancelled";
  companyCode?: string;
  filialCode?: string;
  corporateCode?: string;
  corporateColigada?: string;
  corporateFilial?: string;
  corporateCompanyId?: string;
  corporateRequester?: string;
  corporateStockLocation?: string;
  corporateOriginReq?: string;
  corporateIntegration?: string;
  obraId?: string;
  obraName?: string;
  /** Solicitação destinada a uma obra (exige obra vinculada para sair do rascunho) */
  isObra?: boolean;
  /** Solicitação de criação de obra que esta compra aguarda (fluxo externo) */
  pendingObraRequestId?: string | null;
  source?: string;
  rawPayload?: any;
  createdAt: string;
  updatedAt: string;
  items?: RequestItem[];
  approvalHistories?: {
    id: string;
    action?: string;
    status?: "Pending" | "Approved" | "Rejected" | string;
    limitId?: string;
    comments?: string;
    actionDate: string;
    approverId?: string;
  }[];

  rfqs?: {
    id: string;
    code: string;
    status?: string;
    selectedItemIds?: string[];
  }[];
}

export interface RequestItem {
  id: string;
  requestId: string;
  description: string;
  quantity: number;
  unit: string;
  estimatedUnitPrice?: number;
  obraId?: string;
  obraName?: string;
  requiredDate?: string;
  corporateItemCode?: string;
  corporateItemNumber?: number;
  corporateWorkSite?: string;
}

export interface PurchaseRequestKpis {
  total: number;
  awaitingApproval: number;
  approved: number;
  inQuote: number;
  finished: number;
  draft?: number;
}

export interface PurchaseRequestListParams {
  tenantId?: string;
  companyCode?: string;
  status?: string;
  search?: string;
}

export const purchaseRequestsApi = {
  list: (paramsOrTenant?: string | PurchaseRequestListParams) => {
    const params = new URLSearchParams();
    if (typeof paramsOrTenant === "string") {
      const validTenant = cleanTenantParam(paramsOrTenant);
      if (validTenant) params.append("companyCode", validTenant);
    } else if (paramsOrTenant) {
      const code = paramsOrTenant.companyCode || paramsOrTenant.tenantId;
      const validCode = cleanTenantParam(code);
      if (validCode) params.append("companyCode", validCode);

      const status = cleanFilterParam(paramsOrTenant.status);
      if (status) params.append("status", status);

      const search = cleanFilterParam(paramsOrTenant.search);
      if (search) params.append("search", search);
    }
    const qs = params.toString();
    return apiClient.get<PurchaseRequest[]>(`/api/purchase-requests${qs ? `?${qs}` : ""}`);
  },

  getById: (id: string) => apiClient.get<PurchaseRequest>(`/api/purchase-requests/${id}`),

  getKpis: (companyCode?: string) => {
    const validTenant = cleanTenantParam(companyCode);
    const params = new URLSearchParams();
    if (validTenant) params.append("companyCode", validTenant);
    const qs = params.toString();
    return apiClient.get<PurchaseRequestKpis>(`/api/purchase-requests/kpis${qs ? `?${qs}` : ""}`);
  },

  create: (
    data: Omit<Partial<PurchaseRequest>, "items"> & {
      items?: Partial<Omit<RequestItem, "id" | "requestId">>[];
    },
  ) => apiClient.post<PurchaseRequest>("/api/purchase-requests", data),

  update: (
    id: string,
    data: Omit<Partial<PurchaseRequest>, "items"> & {
      items?: Partial<Omit<RequestItem, "id" | "requestId">>[];
    },
  ) => apiClient.put<PurchaseRequest>(`/api/purchase-requests/${id}`, data),

  createPublic: (
    data: Omit<Partial<PurchaseRequest>, "items"> & {
      items?: Partial<Omit<RequestItem, "id" | "requestId">>[];
    },
  ) => apiClient.post<PurchaseRequest>("/api/purchase-requests/public", data),

  updateStatus: (id: string, status: PurchaseRequest["status"], comments?: string) =>
    apiClient.patch<PurchaseRequest>(`/api/purchase-requests/${id}/status`, { status, comments }),

  getApprovalByToken: (token: string) =>
    apiClient.get<any>(`/api/purchase-requests/approval-link/${token}`),

  getApprovalChain: (companyCode?: string, budget?: number, flowType?: string) => {
    const params = new URLSearchParams();
    if (companyCode) params.set("companyCode", companyCode);
    if (budget !== undefined) params.set("budget", String(budget));
    if (flowType) params.set("flowType", flowType);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.get<any[]>(`/api/purchase-requests/approval-chain${qs}`);
  },

  approveByToken: (token: string, comments?: string) =>
    apiClient.post<any>(`/api/purchase-requests/approval-link/${token}/approve`, { comments }),

  rejectByToken: (token: string, comments?: string) =>
    apiClient.post<any>(`/api/purchase-requests/approval-link/${token}/reject`, { comments }),

  generatePdf: (id: string) =>
    apiClient.getRaw(`/api/purchase-requests/${id}/pdf`, {
      headers: { Accept: "application/pdf" },
      timeoutMs: 60_000,
    }),
};
