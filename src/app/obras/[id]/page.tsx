"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Icon,
  KpiCard,
  Loading,
  Select,
  Tabs,
} from "@/components/ui";
import ObraApprovalRulesEditor from "@/components/obras/ObraApprovalRulesEditor";
import { adminApi, ApproverOption } from "@/lib/api/admin";
import { Obra, ObraApprovalRule, ObraStatus, obrasApi } from "@/lib/api/obras";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import {
  PURCHASE_REQUEST_STATUS_MAP,
  getStatusBadgeVariant,
  mapRfqStatus,
} from "@/lib/constants/status";
import { getErrorMessage } from "@/lib/utils/error";
import styles from "./obra-detail.module.css";

const STATUS_BADGE: Record<ObraStatus, { label: string; variant: "primary" | "success" | "warning" | "gray" }> = {
  Planejamento: { label: "Planejamento", variant: "primary" },
  EmAndamento: { label: "Em Andamento", variant: "success" },
  Pausada: { label: "Pausada", variant: "warning" },
  Concluida: { label: "Concluída", variant: "gray" },
};

const formatCurrency = (val?: number | null) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(val) || 0);

export default function ObraDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  // Alçadas da obra substituem as da empresa: só administradores podem alterá-las.
  const canEditRules = user?.role === "admin";
  const id = String(params?.id || "");

  const [obra, setObra] = useState<Obra | null>(null);
  const [approvers, setApprovers] = useState<ApproverOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("geral");

  // Edição
  const [saving, setSaving] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<ObraStatus>("EmAndamento");
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [managerId, setManagerId] = useState("");
  const [managerName, setManagerName] = useState("");
  const [managerEmail, setManagerEmail] = useState("");
  const [budget, setBudget] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState<ObraApprovalRule[]>([]);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [obraData, approversData] = await Promise.all([
        obrasApi.getById(id),
        adminApi.getApprovers().catch(() => []),
      ]);
      setObra(obraData);
      setApprovers(approversData || []);
      setName(obraData.name);
      setStatus(obraData.status);
      setAddress(obraData.deliveryAddress || "");
      setContact(obraData.deliveryContact || "");
      setManagerId(obraData.managerId || obraData.managerEmail || "");
      setManagerName(obraData.managerName || "");
      setManagerEmail(obraData.managerEmail || "");
      setBudget(obraData.estimatedBudget ? String(obraData.estimatedBudget) : "");
      setDescription(obraData.description || "");
      setRules(obraData.approvalRules || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rfqs = useMemo(() => {
    if (!obra?.purchaseRequests) return [];
    return obra.purchaseRequests.flatMap((pr: any) =>
      (pr.rfqs || []).map((rfq: any) => ({ ...rfq, requestCode: pr.code })),
    );
  }, [obra]);

  const approverOptions = useMemo(
    () =>
      approvers.map((a) => ({
        label: a.email ? `${a.name} (${a.email})` : a.name,
        value: a.email || a.id,
      })),
    [approvers],
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obra) return;
    try {
      setSaving(true);
      await obrasApi.update(obra.id, {
        name: name.trim(),
        status,
        deliveryAddress: address.trim() || undefined,
        deliveryContact: contact.trim() || undefined,
        managerId: managerId || undefined,
        managerName: managerName.trim() || undefined,
        managerEmail: managerEmail.trim() || undefined,
        estimatedBudget: budget ? Number(budget) : undefined,
        description: description.trim() || undefined,
        ...(canEditRules ? { approvalRules: rules } : {}),
      });
      toast({ variant: "success", title: "Obra atualizada!", message: "Alterações salvas com sucesso." });
      await loadData();
    } catch (err) {
      toast({ variant: "error", title: "Erro ao salvar", message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!obra) return;
    try {
      setDeactivating(true);
      await obrasApi.remove(obra.id);
      toast({
        variant: "success",
        title: "Obra desativada",
        message: `${obra.name} foi desativada com sucesso.`,
      });
      router.push("/obras");
    } catch (err) {
      toast({
        variant: "error",
        title: "Erro ao desativar obra",
        message: getErrorMessage(err),
      });
    } finally {
      setDeactivating(false);
      setConfirmDeactivate(false);
    }
  };

  if (loading) return <Loading message="Carregando detalhes da obra..." />;
  if (error || !obra) {
    return <ErrorState title="Erro ao carregar obra" message={error || "Obra não encontrada."} onRetry={loadData} />;
  }

  const badge = STATUS_BADGE[obra.status] || STATUS_BADGE.EmAndamento;
  const isBlockedForPurchase = obra.status === "Pausada" || obra.status === "Concluida";

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <div>
          <button type="button" className={styles.backLink} onClick={() => router.push("/obras")}>
            <Icon name="arrow-left" size={14} /> Voltar para Obras
          </button>
          <div className={styles.titleRow}>
            <span className={styles.code}>{obra.code}</span>
            <h1 className={styles.title}>{obra.name}</h1>
            <Badge variant={badge.variant}>{badge.label}</Badge>
          </div>
        </div>

        <div className={styles.actions}>
          {!isBlockedForPurchase && (
            <Button onClick={() => router.push(`/compras/solicitacoes/nova?obraId=${obra.id}`)}>
              <Icon name="plus" size={16} /> Nova Solicitação para esta Obra
            </Button>
          )}
          <Button variant="danger" onClick={() => setConfirmDeactivate(true)}>
            <Icon name="trash-01" size={16} /> Desativar Obra
          </Button>
        </div>
      </div>

      <div className={styles.kpiGrid}>
        <KpiCard title="Empresa / Filial" value={obra.companyCode} icon="building-07" />
        <KpiCard
          title="Solicitações"
          value={String(obra.purchaseRequests?.length || 0)}
          icon="clipboard"
        />
        <KpiCard title="Total Comprometido" value={formatCurrency(obra.totalCommitted)} icon="coins-02" />
        <KpiCard
          title="Orçamento Previsto"
          value={obra.estimatedBudget ? formatCurrency(obra.estimatedBudget) : "Não definido"}
          icon="piggy-bank-01"
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "geral", label: "Visão Geral" },
          { id: "solicitacoes", label: "Solicitações", count: obra.purchaseRequests?.length || 0 },
          { id: "cotacoes", label: "Cotações", count: rfqs.length },
          { id: "config", label: "Editar & Aprovadores" },
        ]}
      />

      {activeTab === "geral" && (
        <Card>
          <div className={styles.infoGrid}>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Gestor da Obra</span>
              <span className={styles.infoValue}>
                {obra.managerName || "Não definido"}
                {obra.managerEmail ? ` (${obra.managerEmail})` : ""}
              </span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Endereço de Entrega</span>
              <span className={styles.infoValue}>{obra.deliveryAddress || "Não informado"}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Contato / Recebimento</span>
              <span className={styles.infoValue}>{obra.deliveryContact || "Não informado"}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Alçada de Aprovação</span>
              <span className={styles.infoValue}>
                {obra.approvalRules && obra.approvalRules.length > 0
                  ? `${obra.approvalRules.length} regra(s) específica(s) da obra`
                  : "Herdando regras padrão da empresa"}
              </span>
            </div>
            {obra.description && (
              <div className={`${styles.infoItem} ${styles.fullWidth}`}>
                <span className={styles.infoLabel}>Observações</span>
                <span className={styles.infoValue}>{obra.description}</span>
              </div>
            )}
          </div>
        </Card>
      )}

      {activeTab === "solicitacoes" && (
        <div className={styles.list}>
          {!obra.purchaseRequests || obra.purchaseRequests.length === 0 ? (
            <EmptyState
              illustration="orders-empty"
              title="Nenhuma solicitação vinculada"
              description="As solicitações de compra abertas para esta obra aparecerão aqui."
            />
          ) : (
            obra.purchaseRequests.map((pr: any) => {
              const statusLabel = PURCHASE_REQUEST_STATUS_MAP[pr.status] || pr.status;
              return (
                <div
                  key={pr.id}
                  className={styles.rowCard}
                  onClick={() => router.push(`/compras/solicitacoes/${pr.id}`)}
                >
                  <div>
                    <span className={styles.code}>{pr.code}</span>{" "}
                    <strong style={{ marginLeft: 8 }}>{pr.description}</strong>
                    <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 4 }}>
                      Solicitante: {pr.requesterName || pr.corporateRequester || "—"} • {pr.items?.length || 0} item(ns)
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <strong>{formatCurrency(pr.estimatedBudget)}</strong>
                    <Badge variant={getStatusBadgeVariant(pr.status)}>{statusLabel}</Badge>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "cotacoes" && (
        <div className={styles.list}>
          {rfqs.length === 0 ? (
            <EmptyState
              illustration="box-empty"
              title="Nenhuma cotação vinculada"
              description="Quando as solicitações desta obra virarem cotações (RFQs), elas aparecerão aqui."
            />
          ) : (
            rfqs.map((rfq: any) => {
              const rfqStatusLabel = mapRfqStatus(rfq);
              return (
                <div
                  key={rfq.id}
                  className={styles.rowCard}
                  onClick={() => router.push(`/compras/rfqs/${rfq.id}`)}
                >
                  <div>
                    <span className={styles.code}>{rfq.code}</span>{" "}
                    <strong style={{ marginLeft: 8 }}>{rfq.title}</strong>
                    <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 4 }}>
                      Origem: {rfq.requestCode}
                    </div>
                  </div>
                  <Badge variant={getStatusBadgeVariant(rfqStatusLabel)}>{rfqStatusLabel}</Badge>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "config" && (
        <Card>
          <form onSubmit={handleSave}>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label>Nome da Obra *</label>
                <input
                  className={styles.input}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
                  value={status}
                  onChange={(v) => setStatus(v as ObraStatus)}
                />
              </div>

              <div className={styles.formGroup}>
                <label>Gestor da Obra</label>
                {approverOptions.length > 0 ? (
                  <Select
                    options={approverOptions}
                    value={managerId}
                    onChange={(val) => {
                      const found = approvers.find((a) => (a.email || a.id) === val);
                      setManagerId(val);
                      setManagerName(found?.name || val);
                      setManagerEmail(found?.email || (val.includes("@") ? val : ""));
                    }}
                    placeholder="Selecione o gestor"
                  />
                ) : (
                  <input
                    className={styles.input}
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                  />
                )}
              </div>

              <div className={styles.formGroup}>
                <label>Orçamento Estimado (R$)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={styles.input}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />
              </div>

              <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                <label>Endereço de Entrega</label>
                <input
                  className={styles.input}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                <label>Contato / Recebimento</label>
                <input
                  className={styles.input}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>

              <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                <label>Observações</label>
                <textarea
                  className={styles.textarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>

            {canEditRules && (
              <div style={{ marginTop: 18 }}>
                <ObraApprovalRulesEditor rules={rules} onChange={setRules} approvers={approvers} />
              </div>
            )}

            <div className={styles.saveBar}>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </div>
          </form>
        </Card>
      )}
      <ConfirmDialog
        open={confirmDeactivate}
        title={`Desativar obra ${obra.code}?`}
        message="A obra será desativada e removida da listagem ativa e do formulário de solicitação externa. O histórico de solicitações já vinculadas será preservado."
        confirmLabel={deactivating ? "Desativando..." : "Desativar Obra"}
        cancelLabel="Cancelar"
        variant="danger"
        loading={deactivating}
        onConfirm={handleDeactivate}
        onCancel={() => setConfirmDeactivate(false)}
      />
    </div>
  );
}
