"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorState,
  Icon,
  KpiCard,
  Loading,
  Select,
  Tabs,
} from "@/components/ui";
import ObraApprovalRulesEditor from "@/components/obras/ObraApprovalRulesEditor";
import { adminApi, ApproverOption, CompanyBranchConfig } from "@/lib/api/admin";
import {
  Obra,
  ObraApprovalRule,
  ObraCreationRequest,
  ObraStatus,
  obrasApi,
} from "@/lib/api/obras";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import { ACTION_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { getErrorMessage } from "@/lib/utils/error";
import styles from "./obras.module.css";

const STATUS_BADGE: Record<ObraStatus, { label: string; variant: "primary" | "success" | "warning" | "gray" }> = {
  Planejamento: { label: "Planejamento", variant: "primary" },
  EmAndamento: { label: "Em Andamento", variant: "success" },
  Pausada: { label: "Pausada", variant: "warning" },
  Concluida: { label: "Concluída", variant: "gray" },
};

const REQ_STATUS_BADGE: Record<string, { label: string; variant: "warning" | "success" | "danger" }> = {
  Pending: { label: "Pendente", variant: "warning" },
  Approved: { label: "Aprovada", variant: "success" },
  Rejected: { label: "Recusada", variant: "danger" },
};

const formatCurrency = (val?: number | null) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(val) || 0);

function ObrasPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { user } = useAuth();
  // Alçadas da obra substituem as da empresa: só administradores podem alterá-las.
  const canEditRules = user?.role === "admin";
  const canReviewRequests = hasAnyRole(user, ACTION_ROLES.reviewObraRequest);

  const initialTab = searchParams?.get("tab") === "pendentes" ? "pendentes" : "obras";
  const [activeTab, setActiveTab] = useState<string>(initialTab);

  const [obras, setObras] = useState<Obra[]>([]);
  const [requests, setRequests] = useState<ObraCreationRequest[]>([]);
  const [companies, setCompanies] = useState<CompanyBranchConfig[]>([]);
  const [approvers, setApprovers] = useState<ApproverOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("TODAS");
  const [companyFilter, setCompanyFilter] = useState("TODAS");

  // Modal Criar Obra
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [savingObra, setSavingObra] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCompany, setFormCompany] = useState("");
  const [formStatus, setFormStatus] = useState<ObraStatus>("EmAndamento");
  const [formAddress, setFormAddress] = useState("");
  const [formContact, setFormContact] = useState("");
  const [formManagerId, setFormManagerId] = useState("");
  const [formManagerName, setFormManagerName] = useState("");
  const [formManagerEmail, setFormManagerEmail] = useState("");
  const [formBudget, setFormBudget] = useState("");
  const [formStartDate, setFormStartDate] = useState("");
  const [formEndDate, setFormEndDate] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formRules, setFormRules] = useState<ObraApprovalRule[]>([]);

  // Modal Aprovar Solicitação de Obra
  const [reviewingReq, setReviewingReq] = useState<ObraCreationRequest | null>(null);
  const [rejectingReq, setRejectingReq] = useState<ObraCreationRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [obrasData, reqsData, compsData, approversData] = await Promise.all([
        obrasApi.list(),
        obrasApi.listRequests().catch(() => []),
        adminApi.getCompanies().catch(() => []),
        adminApi.getApprovers().catch(() => []),
      ]);
      setObras(obrasData || []);
      setRequests(reqsData || []);
      setCompanies(compsData || []);
      setApprovers(approversData || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const realCompanies = useMemo(
    () => companies.filter((c) => c.code !== "TODAS"),
    [companies],
  );

  const companyOptions = useMemo(
    () => [
      { label: "Todas as Empresas", value: "TODAS" },
      ...realCompanies.map((c) => ({ label: `${c.name} (${c.code})`, value: c.code })),
    ],
    [realCompanies],
  );

  const companySelectOptions = useMemo(
    () => realCompanies.map((c) => ({ label: `${c.name} (${c.code})`, value: c.code })),
    [realCompanies],
  );

  const approverSelectOptions = useMemo(
    () =>
      approvers.map((a) => ({
        label: a.email ? `${a.name} (${a.email})` : a.name,
        value: a.email || a.id,
      })),
    [approvers],
  );

  const filteredObras = useMemo(() => {
    return obras.filter((o) => {
      if (companyFilter !== "TODAS" && o.companyCode !== companyFilter) return false;
      if (statusFilter !== "TODAS" && o.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${o.code} ${o.name} ${o.deliveryAddress || ""} ${o.managerName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [obras, companyFilter, statusFilter, search]);

  const pendingRequestsCount = useMemo(
    () => requests.filter((r) => r.status === "Pending").length,
    [requests],
  );

  const resetForm = () => {
    setFormName("");
    setFormCompany(realCompanies[0]?.code || "");
    setFormStatus("EmAndamento");
    setFormAddress("");
    setFormContact("");
    setFormManagerId("");
    setFormManagerName("");
    setFormManagerEmail("");
    setFormBudget("");
    setFormStartDate("");
    setFormEndDate("");
    setFormDescription("");
    setFormRules([]);
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openApproveModal = (req: ObraCreationRequest) => {
    setReviewingReq(req);
    setFormName(req.suggestedName);
    setFormCompany(req.companyCode);
    setFormStatus("EmAndamento");
    setFormAddress(req.deliveryAddress);
    setFormContact(req.deliveryContact || "");
    setFormManagerId(req.suggestedManagerEmail || "");
    setFormManagerName(req.suggestedManagerName || "");
    setFormManagerEmail(req.suggestedManagerEmail || "");
    setFormBudget("");
    setFormStartDate(req.expectedStartDate ? String(req.expectedStartDate).split("T")[0] : "");
    setFormEndDate("");
    setFormDescription(req.justification || "");
    setFormRules([]);
  };

  const handleManagerPick = (val: string) => {
    const found = approvers.find((a) => (a.email || a.id) === val);
    setFormManagerId(val);
    setFormManagerName(found?.name || val);
    setFormManagerEmail(found?.email || (val.includes("@") ? val : ""));
  };

  const handleCreateObra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCompany) {
      toast({ variant: "warning", title: "Campos obrigatórios", message: "Informe o nome e a empresa da obra." });
      return;
    }
    try {
      setSavingObra(true);
      await obrasApi.create({
        name: formName.trim(),
        companyCode: formCompany,
        status: formStatus,
        deliveryAddress: formAddress.trim() || undefined,
        deliveryContact: formContact.trim() || undefined,
        managerId: formManagerId || undefined,
        managerName: formManagerName.trim() || undefined,
        managerEmail: formManagerEmail.trim() || undefined,
        estimatedBudget: formBudget ? Number(formBudget) : undefined,
        startDate: formStartDate || undefined,
        expectedEndDate: formEndDate || undefined,
        description: formDescription.trim() || undefined,
        ...(canEditRules ? { approvalRules: formRules } : {}),
      });
      toast({ variant: "success", title: "Obra criada!", message: `${formName} foi cadastrada com sucesso.` });
      setShowCreateModal(false);
      await loadAll();
    } catch (err) {
      toast({ variant: "error", title: "Erro ao criar obra", message: getErrorMessage(err) });
    } finally {
      setSavingObra(false);
    }
  };

  const handleApproveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingReq) return;
    try {
      setSubmittingReview(true);
      await obrasApi.approveRequest(reviewingReq.id, {
        name: formName.trim() || reviewingReq.suggestedName,
        companyCode: formCompany || reviewingReq.companyCode,
        status: formStatus,
        deliveryAddress: formAddress.trim() || reviewingReq.deliveryAddress,
        deliveryContact: formContact.trim() || undefined,
        managerId: formManagerId || undefined,
        managerName: formManagerName.trim() || undefined,
        managerEmail: formManagerEmail.trim() || undefined,
        estimatedBudget: formBudget ? Number(formBudget) : undefined,
        startDate: formStartDate || undefined,
        expectedEndDate: formEndDate || undefined,
        description: formDescription.trim() || undefined,
        ...(canEditRules ? { approvalRules: formRules } : {}),
      });
      toast({
        variant: "success",
        title: "Obra aprovada e criada!",
        message: "O solicitante e o gestor foram notificados por e-mail.",
      });
      setReviewingReq(null);
      await loadAll();
    } catch (err) {
      toast({ variant: "error", title: "Erro ao aprovar obra", message: getErrorMessage(err) });
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleRejectRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingReq) return;
    try {
      setSubmittingReview(true);
      await obrasApi.rejectRequest(rejectingReq.id, rejectionReason);
      toast({ variant: "success", title: "Solicitação recusada", message: "O solicitante foi notificado por e-mail." });
      setRejectingReq(null);
      setRejectionReason("");
      await loadAll();
    } catch (err) {
      toast({ variant: "error", title: "Erro ao recusar", message: getErrorMessage(err) });
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowCreateModal(false);
        setReviewingReq(null);
        setRejectingReq(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (error) {
    return <ErrorState title="Erro ao carregar obras" message={error} onRetry={loadAll} />;
  }

  const hasActiveFilters =
    search.trim().length > 0 || statusFilter !== "TODAS" || companyFilter !== "TODAS";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("TODAS");
    setCompanyFilter("TODAS");
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Obras</h1>
          <p className={styles.subtitle}>
            Organize solicitações, entregas, gestores e aprovadores por obra.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Icon name="plus" size={16} /> Nova Obra
        </Button>
      </div>

      <div className={styles.kpiGrid}>
        <KpiCard title="Total de Obras" value={String(obras.length)} icon="building-05" loading={loading} />
        <KpiCard
          title="Em Andamento"
          value={String(obras.filter((o) => o.status === "EmAndamento").length)}
          icon="check-circle"
          loading={loading}
        />
        <KpiCard
          title="Em Planejamento"
          value={String(obras.filter((o) => o.status === "Planejamento").length)}
          icon="clock"
          loading={loading}
        />
        <KpiCard
          title="Solicitações Pendentes"
          value={String(pendingRequestsCount)}
          icon="bell-01"
          loading={loading}
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "obras", label: "Obras", count: obras.length },
          {
            id: "pendentes",
            label: "Solicitações de Criação",
            count: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
          },
        ]}
      />

      {activeTab === "obras" ? (
        <Card noPadding className={styles.mainListCard}>
          <div className={styles.tableToolbar}>
            <div className={styles.searchBox}>
              <Icon name="search-md" size={16} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome, código, gestor ou endereço..."
              />
            </div>
            <div className={styles.filtersGroup}>
              <div className={styles.filterSelect}>
                <Select
                  icon="filter-lines"
                  options={[
                    { label: "Todos os Status", value: "TODAS" },
                    { label: "Planejamento", value: "Planejamento" },
                    { label: "Em Andamento", value: "EmAndamento" },
                    { label: "Pausada", value: "Pausada" },
                    { label: "Concluída", value: "Concluida" },
                  ]}
                  value={statusFilter}
                  onChange={setStatusFilter}
                />
              </div>
              <div className={styles.filterSelect}>
                <Select
                  icon="building-07"
                  options={companyOptions}
                  value={companyFilter}
                  onChange={setCompanyFilter}
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className={styles.grid}>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : filteredObras.length === 0 ? (
            <EmptyState
              illustration={hasActiveFilters ? "no-search" : "box-empty"}
              title="Nenhuma obra encontrada"
              description={
                hasActiveFilters
                  ? "Nenhuma obra corresponde aos filtros aplicados."
                  : "Crie uma nova obra para organizar solicitações, entregas e aprovadores."
              }
              action={
                hasActiveFilters
                  ? { label: "Limpar Filtros", onClick: clearFilters }
                  : { label: "Nova Obra", onClick: openCreateModal }
              }
            />
          ) : (
            <div className={styles.grid}>
              {filteredObras.map((obra) => {
                const badge = STATUS_BADGE[obra.status] || STATUS_BADGE.EmAndamento;
                return (
                  <div
                    key={obra.id}
                    className={styles.obraCard}
                    onClick={() => router.push(`/obras/${obra.id}`)}
                  >
                    <div className={styles.cardTop}>
                      <div>
                        <span className={styles.codeText}>{obra.code} • {obra.companyCode}</span>
                        <h3 className={styles.obraName}>{obra.name}</h3>
                      </div>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>

                    <div className={styles.metaList}>
                      <div className={styles.metaItem}>
                        <Icon name="user-01" size={14} />
                        <span>Gestor: <strong>{obra.managerName || "Não definido"}</strong></span>
                      </div>
                      <div className={styles.metaItem}>
                        <Icon name="marker-pin-01" size={14} />
                        <span>{obra.deliveryAddress || "Endereço não informado"}</span>
                      </div>
                      <div className={styles.metaItem}>
                        <Icon name="coins-02" size={14} />
                        <span>
                          Comprometido: <strong>{formatCurrency(obra.totalCommitted)}</strong>
                          {obra.estimatedBudget ? ` / ${formatCurrency(obra.estimatedBudget)}` : ""}
                        </span>
                      </div>
                    </div>

                    <div className={styles.cardFooter}>
                      <span>{obra.requestsCount || 0} solicitação(ões)</span>
                      <span>
                        {obra.approvalRulesCount && obra.approvalRulesCount > 0
                          ? `${obra.approvalRulesCount} regra(s) própria(s)`
                          : "Alçada padrão da empresa"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : (
        <div className={styles.requestsList}>
          {requests.length === 0 ? (
            <EmptyState
              illustration="all-done"
              title="Nenhuma solicitação de criação de obra"
              description="Quando alguém pedir uma nova obra pela solicitação externa, ela aparecerá aqui para sua aprovação."
            />
          ) : (
            requests.map((req) => {
              const st = REQ_STATUS_BADGE[req.status] || REQ_STATUS_BADGE.Pending;
              return (
                <div key={req.id} className={styles.requestCard}>
                  <div className={styles.requestInfo}>
                    <div className={styles.requestTitleRow}>
                      <span className={styles.codeText}>{req.code}</span>
                      <strong style={{ fontSize: 16, color: "#0f172a" }}>{req.suggestedName}</strong>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </div>
                    <div style={{ fontSize: 13, color: "#475569" }}>
                      <strong>Empresa:</strong> {req.companyCode} • <strong>Endereço:</strong> {req.deliveryAddress}
                    </div>
                    <div style={{ fontSize: 13, color: "#475569" }}>
                      <strong>Gestor indicado:</strong> {req.suggestedManagerName || req.suggestedManagerEmail || "Não informado"} •{" "}
                      <strong>Solicitante:</strong> {req.requesterName} ({req.requesterEmail})
                    </div>
                    {req.justification && (
                      <div style={{ fontSize: 12.5, color: "#64748b" }}>
                        <strong>Observação:</strong> {req.justification}
                      </div>
                    )}
                    {req.status === "Rejected" && req.rejectionReason && (
                      <div style={{ fontSize: 12.5, color: "#dc2626" }}>
                        <strong>Motivo da recusa:</strong> {req.rejectionReason}
                      </div>
                    )}
                    {req.status === "Approved" && req.obra && (
                      <div>
                        <Button
                          variant="secondary"
                          onClick={() => router.push(`/obras/${req.obra!.id}`)}
                        >
                          Abrir Obra {req.obra.code}
                        </Button>
                      </div>
                    )}
                  </div>

                  {req.status === "Pending" && !canReviewRequests && (
                    <div className={styles.requestActions}>
                      <span className={styles.requestHint}>
                        Aguardando análise da equipe de compras ou de um administrador.
                      </span>
                    </div>
                  )}
                  {req.status === "Pending" && canReviewRequests && (
                    <div className={styles.requestActions}>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setRejectingReq(req);
                          setRejectionReason("");
                        }}
                      >
                        Recusar
                      </Button>
                      <Button onClick={() => openApproveModal(req)}>
                        Revisar e Aprovar
                      </Button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {(showCreateModal || reviewingReq) &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className={styles.modalBackdrop}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowCreateModal(false);
                setReviewingReq(null);
              }
            }}
          >
            <form
              className={styles.modal}
              onSubmit={reviewingReq ? handleApproveRequest : handleCreateObra}
            >
              <div className={styles.modalHeader}>
                <div className={styles.headerIconArea}>
                  <div className={styles.headerIcon}>
                    <Icon name="building-05" size={18} />
                  </div>
                  <div className={styles.headerTexts}>
                    <h3>
                      {reviewingReq
                        ? `Aprovar Solicitação ${reviewingReq.code}`
                        : "Nova Obra"}
                    </h3>
                    <p>
                      {reviewingReq
                        ? "Revise os dados informados antes de aprovar e cadastrar a obra."
                        : "Preencha os dados principais, endereço de entrega e alçada da obra."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={() => {
                    setShowCreateModal(false);
                    setReviewingReq(null);
                  }}
                >
                  <Icon name="x-close" size={18} />
                </button>
              </div>

              <div className={styles.modalBody}>
                <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label>Nome Oficial da Obra *</label>
                <input
                  className={styles.input}
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Residencial Parque Sul"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Empresa / Filial *</label>
                <Select
                  options={companySelectOptions}
                  value={formCompany}
                  onChange={setFormCompany}
                  placeholder="Selecione a empresa"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Status</label>
                <Select
                  options={[
                    { label: "Planejamento", value: "Planejamento" },
                    { label: "Em Andamento", value: "EmAndamento" },
                    { label: "Pausada", value: "Pausada" },
                    { label: "Concluída", value: "Concluida" },
                  ]}
                  value={formStatus}
                  onChange={(v) => setFormStatus(v as ObraStatus)}
                />
              </div>

              <div className={styles.formGroup}>
                <label>Gestor da Obra</label>
                {approverSelectOptions.length > 0 ? (
                  <Select
                    options={approverSelectOptions}
                    value={formManagerId}
                    onChange={handleManagerPick}
                    placeholder="Selecione o gestor"
                  />
                ) : (
                  <input
                    className={styles.input}
                    value={formManagerName}
                    onChange={(e) => setFormManagerName(e.target.value)}
                    placeholder="Nome do gestor"
                  />
                )}
              </div>

              <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                <label>Endereço de Entrega do Canteiro</label>
                <input
                  className={styles.input}
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="Rua, número, bairro, cidade/UF"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Contato / Recebimento no Local</label>
                <input
                  className={styles.input}
                  value={formContact}
                  onChange={(e) => setFormContact(e.target.value)}
                  placeholder="Ex: João (67) 99999-0000 • Seg-Sex 08h-17h"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Orçamento Estimado (R$)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={styles.input}
                  value={formBudget}
                  onChange={(e) => setFormBudget(e.target.value)}
                  placeholder="Opcional"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Data de Início</label>
                <input
                  type="date"
                  className={styles.input}
                  value={formStartDate}
                  onChange={(e) => setFormStartDate(e.target.value)}
                />
              </div>

              <div className={styles.formGroup}>
                <label>Previsão de Término</label>
                <input
                  type="date"
                  className={styles.input}
                  value={formEndDate}
                  onChange={(e) => setFormEndDate(e.target.value)}
                />
              </div>

              <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                <label>Descrição / Observações</label>
                <textarea
                  className={styles.textarea}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Detalhes da obra..."
                />
              </div>
            </div>

                {canEditRules && (
                  <ObraApprovalRulesEditor
                    rules={formRules}
                    onChange={setFormRules}
                    approvers={approvers}
                  />
                )}
              </div>

              <div className={styles.modalFooter}>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setReviewingReq(null);
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={savingObra || submittingReview}>
                  {reviewingReq
                    ? submittingReview
                      ? "Aprovando..."
                      : "Aprovar e Criar Obra"
                    : savingObra
                      ? "Salvando..."
                      : "Criar Obra"}
                </Button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      {rejectingReq &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className={styles.modalBackdrop}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setRejectingReq(null);
              }
            }}
          >
            <form className={styles.modal} style={{ maxWidth: 480 }} onSubmit={handleRejectRequest}>
              <div className={styles.modalHeader}>
                <div className={styles.headerIconArea}>
                  <div className={`${styles.headerIcon} ${styles.headerIconDanger}`}>
                    <Icon name="alert-circle" size={18} />
                  </div>
                  <div className={styles.headerTexts}>
                    <h3>Recusar Solicitação {rejectingReq.code}</h3>
                    <p>Informe o motivo da recusa para o solicitante.</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={() => setRejectingReq(null)}
                >
                  <Icon name="x-close" size={18} />
                </button>
              </div>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label>Motivo da recusa *</label>
                  <textarea
                    className={styles.textarea}
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Ex: Esta obra já existe cadastrada como OBR-0002."
                  />
                </div>
              </div>
              <div className={styles.modalFooter}>
                <Button type="button" variant="secondary" onClick={() => setRejectingReq(null)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="danger" disabled={submittingReview}>
                  {submittingReview ? "Recusando..." : "Confirmar Recusa"}
                </Button>
              </div>
            </form>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default function ObrasPage() {
  return (
    <Suspense fallback={<Loading message="Carregando obras..." />}>
      <ObrasPageContent />
    </Suspense>
  );
}
