"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Badge,
  Icon,
  EmptyState,
  QuickDetailDrawer,
  Select,
  ItemCell,
} from "@/components/ui";
import { extractItemReferenceUrlsFromNotes } from "@/lib/utils/item-description";
import { User } from "@/types/auth";
import { ObraCreationRequest } from "@/lib/api/obras";

import { usePurchaseRequests, usePurchaseRequest } from "@/hooks/useQueries";
import {
  PURCHASE_REQUEST_STATUS_MAP as STATUS_MAP,
  getStatusBadgeVariant,
  formatPriority,
} from "@/lib/constants/status";
import { formatCurrency } from "@/lib/utils/format-display";
import { useToast } from "@/contexts/ToastContext";
import styles from "./MinhasSolicitacoesTab.module.css";

interface MinhasSolicitacoesTabProps {
  user: User | null;
  obraRequests?: ObraCreationRequest[];
  isLoadingObras?: boolean;
  onNewRequestClick: () => void;
  initialSelectedProtocol?: string | null;
  onClearInitialProtocol?: () => void;
}

const STATUS_OPTIONS = [
  { label: "Todos os status", value: "ALL" },
  { label: "Aguardando aprovação", value: "AwaitingApproval" },
  { label: "Aprovada", value: "Approved" },
  { label: "Em Cotação", value: "InQuote" },
  { label: "Atendida", value: "Finished" },
  { label: "Rejeitada", value: "Rejected" },
  { label: "Cancelada", value: "Cancelled" },
];

export default function MinhasSolicitacoesTab({
  user,
  obraRequests = [],
  isLoadingObras = false,
  onNewRequestClick,
  initialSelectedProtocol,
  onClearInitialProtocol,
}: MinhasSolicitacoesTabProps) {
  const { toast } = useToast();
  const { data: allRequests = [], isLoading } = usePurchaseRequests();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedObraRequest, setSelectedObraRequest] = useState<ObraCreationRequest | null>(null);

  const { data: selectedRequestDetail, isLoading: isLoadingDetail } = usePurchaseRequest(
    selectedRequestId || "",
  );

  const userRequests = useMemo(() => {
    if (!allRequests || !user) return [];
    const normalizedUserEmail = user.email?.trim().toLowerCase();
    const normalizedUserName = user.name?.trim().toLowerCase();

    return allRequests.filter((pr) => {
      if (pr.requesterId && pr.requesterId === user.id) return true;
      if (normalizedUserEmail && pr.requesterEmail?.trim().toLowerCase() === normalizedUserEmail) {
        return true;
      }
      if (normalizedUserName && pr.requesterName?.trim().toLowerCase() === normalizedUserName) {
        return true;
      }
      if (pr.corporateRequester) {
        const lowerCorp = pr.corporateRequester.toLowerCase();
        if (normalizedUserEmail && lowerCorp.includes(normalizedUserEmail)) return true;
        if (normalizedUserName && lowerCorp.includes(normalizedUserName)) return true;
      }
      return false;
    });
  }, [allRequests, user]);

  useEffect(() => {
    if (initialSelectedProtocol && userRequests.length > 0) {
      const match = userRequests.find(
        (r) =>
          r.code === initialSelectedProtocol ||
          r.corporateCode === initialSelectedProtocol ||
          r.id === initialSelectedProtocol,
      );
      if (match) {
        setSelectedRequestId(match.id);
      }
      onClearInitialProtocol?.();
    }
  }, [initialSelectedProtocol, userRequests, onClearInitialProtocol]);

  const filteredRequests = useMemo(() => {
    return userRequests.filter((pr) => {
      if (statusFilter !== "ALL") {
        if (pr.status !== statusFilter) return false;
      }

      if (search.trim()) {
        const query = search.trim().toLowerCase();
        const code = (pr.code || "").toLowerCase();
        const corpCode = (pr.corporateCode || "").toLowerCase();
        const desc = (pr.description || "").toLowerCase();
        const just = (pr.justification || "").toLowerCase();
        const dept = (pr.obraName || pr.department || "").toLowerCase();
        const hasItem = pr.items?.some((it) => it.description.toLowerCase().includes(query));

        if (
          !code.includes(query) &&
          !corpCode.includes(query) &&
          !desc.includes(query) &&
          !just.includes(query) &&
          !dept.includes(query) &&
          !hasItem
        ) {
          return false;
        }
      }

      return true;
    });
  }, [userRequests, statusFilter, search]);

  const filteredObraRequests = useMemo(() => {
    return obraRequests.filter((req) => {
      if (statusFilter !== "ALL") {
        const mappedStatus =
          req.status === "Pending"
            ? "AwaitingApproval"
            : req.status === "Approved"
              ? "Approved"
              : "Rejected";
        if (mappedStatus !== statusFilter) return false;
      }

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matches =
          (req.code || "").toLowerCase().includes(q) ||
          (req.suggestedName || "").toLowerCase().includes(q) ||
          (req.companyCode || "").toLowerCase().includes(q) ||
          (req.deliveryAddress || "").toLowerCase().includes(q) ||
          (req.justification || "").toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [obraRequests, statusFilter, search]);

  const OBRA_REQ_STATUS: Record<
    string,
    { label: string; variant: "warning" | "success" | "danger" }
  > = {
    Pending: { label: "Aguardando aprovação", variant: "warning" },
    Approved: { label: "Obra aprovada", variant: "success" },
    Rejected: { label: "Rejeitada", variant: "danger" },
  };

  const handleCopyCode = (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    toast({
      variant: "success",
      title: "Protocolo copiado",
      message: `${code} copiado para a área de transferência.`,
    });
  };

  const getTimelineStatus = (status: string) => {
    const s = status.toLowerCase();
    const isApprovedOrAhead = [
      "approved",
      "aprovada",
      "inquote",
      "finished",
      "atendida",
    ].includes(s);
    const isInQuoteOrAhead = ["inquote", "finished", "atendida"].includes(s);
    const isFinished = ["finished", "atendida"].includes(s);
    const isRejected = ["rejected", "rejeitada"].includes(s);

    return {
      created: true,
      approval: isRejected ? "rejected" : isApprovedOrAhead ? "done" : "active",
      quote: isInQuoteOrAhead ? (isFinished ? "done" : "active") : "pending",
      finished: isFinished ? "done" : "pending",
    };
  };

  const activeRequest = selectedRequestDetail || userRequests.find((r) => r.id === selectedRequestId);

  return (
    <div className={styles.container}>
      <div className={styles.filtersBar}>
        <div className={styles.searchWrap}>
          <Icon name="search-lg" size={18} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Buscar por código, título ou item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className={styles.selectWrap}>
          <Select
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            triggerClassName={styles.selectTrigger}
            searchable={false}
          />
        </div>
      </div>

      {isLoading && isLoadingObras ? (
        <div className={styles.requestsGrid}>
          {[1, 2, 3].map((n) => (
            <div key={n} className={styles.skeletonCard}>
              <div className={styles.skeletonLine} style={{ width: "30%" }} />
              <div className={styles.skeletonLine} style={{ width: "70%", height: 20 }} />
              <div className={styles.skeletonLine} style={{ width: "90%" }} />
            </div>
          ))}
        </div>
      ) : filteredRequests.length === 0 && filteredObraRequests.length === 0 ? (
        <EmptyState
          illustration={search || statusFilter !== "ALL" ? "no-search" : "orders-empty"}
          title={
            search || statusFilter !== "ALL"
              ? "Nenhuma solicitação encontrada"
              : "Você ainda não possui solicitações"
          }
          description={
            search || statusFilter !== "ALL"
              ? "Tente ajustar seus termos de pesquisa ou remover os filtros."
              : "Envie sua primeira necessidade de compra ou solicitação de obra para aprovação."
          }
          action={{
            label: "Solicitar Nova Compra",
            icon: "plus",
            onClick: onNewRequestClick,
          }}
        />
      ) : (
        <div className={styles.requestsGrid}>
          {filteredObraRequests.map((req) => {
            const st = OBRA_REQ_STATUS[req.status] || OBRA_REQ_STATUS.Pending;
            const dateStr = req.createdAt
              ? new Date(req.createdAt).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "—";
            return (
              <div
                key={`obra-${req.id}`}
                className={styles.requestCard}
                onClick={() => setSelectedObraRequest(req)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setSelectedObraRequest(req);
                }}
              >
                <div className={styles.cardHeader}>
                  <div className={styles.cardHeaderLeft}>
                    <span
                      className={styles.protocolBadge}
                      title="Clique para copiar o protocolo"
                      onClick={(e) => handleCopyCode(e, req.code)}
                    >
                      {req.code}
                    </span>
                    <Badge variant="primary">
                      <Icon name="building-05" size={12} /> Nova Obra
                    </Badge>
                    <span className={styles.cardDate}>
                      <Icon name="calendar" size={14} /> {dateStr}
                    </span>
                  </div>
                  <Badge variant={st.variant}>{st.label}</Badge>
                </div>

                <h3 className={styles.cardTitle}>{req.suggestedName}</h3>

                <div className={styles.cardMetaGrid}>
                  <div className={styles.metaItem}>
                    <span className={styles.metaLabel}>Empresa:</span>
                    <span className={styles.metaValue}>{req.companyCode}</span>
                  </div>
                  <div className={styles.metaItem}>
                    <span className={styles.metaLabel}>Gestor:</span>
                    <span className={styles.metaValue}>
                      {req.suggestedManagerName || req.suggestedManagerEmail || "Não informado"}
                    </span>
                  </div>
                  <div className={styles.metaItem} style={{ gridColumn: "1 / -1" }}>
                    <span className={styles.metaLabel}>Endereço:</span>
                    <span className={styles.metaValue}>{req.deliveryAddress}</span>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredRequests.map((pr) => {
            const displayCode = pr.code || pr.corporateCode || `#${pr.id.slice(0, 8)}`;
            const awaitingObra = pr.status === "Draft" && !!pr.pendingObraRequestId;
            const statusLabel = awaitingObra
              ? "Aguardando obra"
              : STATUS_MAP[pr.status] || pr.status;
            const badgeVariant = awaitingObra ? "warning" : getStatusBadgeVariant(pr.status);
            const dateStr = pr.createdAt
              ? new Date(pr.createdAt).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "—";

            const timeline = getTimelineStatus(pr.status);

            return (
              <div
                key={pr.id}
                className={styles.requestCard}
                onClick={() => setSelectedRequestId(pr.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setSelectedRequestId(pr.id);
                }}
              >
                <div className={styles.cardHeader}>
                  <div className={styles.cardHeaderLeft}>
                    <span
                      className={styles.protocolBadge}
                      title="Clique para copiar o protocolo"
                      onClick={(e) => handleCopyCode(e, displayCode)}
                    >
                      {displayCode}
                    </span>
                    <span className={styles.cardDate}>
                      <Icon name="calendar" size={14} /> {dateStr}
                    </span>
                  </div>
                  <Badge variant={badgeVariant}>{statusLabel}</Badge>
                </div>

                <h3 className={styles.cardTitle}>
                  {pr.description || "Solicitação de Compras & Suprimentos"}
                </h3>

                <div className={styles.cardMetaGrid}>
                  <div className={styles.metaItem}>
                    <span className={styles.metaLabel}>Unidade:</span>
                    <span className={styles.metaValue}>{pr.branchName || "Matriz"}</span>
                  </div>
                  <div className={styles.metaItem}>
                    <span className={styles.metaLabel}>Setor:</span>
                    <span className={styles.metaValue}>
                      {pr.obraName || pr.department || "Geral"}
                    </span>
                  </div>
                  <div className={styles.metaItem}>
                    <span className={styles.metaLabel}>Itens:</span>
                    <span className={styles.metaValue}>
                      {pr.items?.length || 1} item(ns)
                    </span>
                  </div>
                  {Number(pr.estimatedBudget) > 0 && (
                    <div className={styles.metaItem}>
                      <span className={styles.metaLabel}>Valor Estimado:</span>
                      <span className={styles.metaValueHighlight}>
                        {formatCurrency(Number(pr.estimatedBudget))}
                      </span>
                    </div>
                  )}
                  {pr.priority && (
                    <div className={styles.metaItem}>
                      <span className={styles.metaLabel}>Prioridade:</span>
                      <span className={styles.metaValue}>{formatPriority(pr.priority)}</span>
                    </div>
                  )}
                </div>

                <div className={styles.timelineCompact}>
                  <div className={styles.timelineCompactStep}>
                    <div
                      className={`${styles.timelineDot} ${
                        timeline.created ? styles.timelineDotDone : ""
                      }`}
                    />
                    <span className={styles.timelineStepTextDone}>Criada</span>
                  </div>
                  <div
                    className={`${styles.timelineLine} ${
                      timeline.approval === "done" ? styles.timelineLineDone : ""
                    }`}
                  />
                  <div className={styles.timelineCompactStep}>
                    <div
                      className={`${styles.timelineDot} ${
                        timeline.approval === "done"
                          ? styles.timelineDotDone
                          : timeline.approval === "active"
                            ? styles.timelineDotActive
                            : ""
                      }`}
                    />
                    <span
                      className={
                        timeline.approval === "done"
                          ? styles.timelineStepTextDone
                          : timeline.approval === "active"
                            ? styles.timelineStepTextActive
                            : ""
                      }
                    >
                      Aprovação
                    </span>
                  </div>
                  <div
                    className={`${styles.timelineLine} ${
                      timeline.quote === "done" ? styles.timelineLineDone : ""
                    }`}
                  />
                  <div className={styles.timelineCompactStep}>
                    <div
                      className={`${styles.timelineDot} ${
                        timeline.quote === "done"
                          ? styles.timelineDotDone
                          : timeline.quote === "active"
                            ? styles.timelineDotActive
                            : ""
                      }`}
                    />
                    <span
                      className={
                        timeline.quote === "done"
                          ? styles.timelineStepTextDone
                          : timeline.quote === "active"
                            ? styles.timelineStepTextActive
                            : ""
                      }
                    >
                      Cotação
                    </span>
                  </div>
                  <div
                    className={`${styles.timelineLine} ${
                      timeline.finished === "done" ? styles.timelineLineDone : ""
                    }`}
                  />
                  <div className={styles.timelineCompactStep}>
                    <div
                      className={`${styles.timelineDot} ${
                        timeline.finished === "done" ? styles.timelineDotDone : ""
                      }`}
                    />
                    <span
                      className={
                        timeline.finished === "done" ? styles.timelineStepTextDone : ""
                      }
                    >
                      Atendida
                    </span>
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <span className={styles.viewDetailsLink}>
                    Ver detalhes e histórico completo <Icon name="arrow-right" size={14} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeRequest && (
        <QuickDetailDrawer
          open={!!selectedRequestId}
          onClose={() => setSelectedRequestId(null)}
          title={`Solicitação ${activeRequest.code || activeRequest.corporateCode || ""}`}
          subtitle={`Registrada em ${new Date(activeRequest.createdAt).toLocaleDateString("pt-BR")}`}
          badge={
            <Badge variant={getStatusBadgeVariant(activeRequest.status)}>
              {STATUS_MAP[activeRequest.status] || activeRequest.status}
            </Badge>
          }
          primaryActionLabel="Copiar Protocolo"
          onPrimaryAction={() => {
            const c = activeRequest.code || activeRequest.corporateCode || activeRequest.id;
            navigator.clipboard.writeText(c);
            toast({
              variant: "success",
              title: "Protocolo copiado",
              message: `${c} copiado com sucesso.`,
            });
          }}
          secondaryActionLabel="Fechar"
        >
          <div className={styles.drawerContent}>
            <div className={styles.drawerSection}>
              <h4 className={styles.drawerSectionTitle}>
                <Icon name="clock-fast-forward" size={16} /> Linha do Tempo & Andamento
              </h4>
              <div className={styles.verticalTimeline}>
                <div className={styles.verticalStep}>
                  <div className={`${styles.verticalStepIcon} ${styles.verticalStepIconDone}`}>
                    <Icon name="check" size={13} />
                  </div>
                  <div className={styles.verticalStepHeader}>
                    <span className={styles.verticalStepTitle}>Solicitação Registrada</span>
                    <span className={styles.verticalStepDate}>
                      {new Date(activeRequest.createdAt).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <p className={styles.verticalStepDesc}>
                    Demanda cadastrada com sucesso e enviada para a esteira de suprimentos.
                  </p>
                </div>

                <div className={styles.verticalStep}>
                  <div
                    className={`${styles.verticalStepIcon} ${
                      ["approved", "aprovada", "inquote", "finished", "atendida"].includes(
                        activeRequest.status.toLowerCase(),
                      )
                        ? styles.verticalStepIconDone
                        : ["rejected", "rejeitada"].includes(activeRequest.status.toLowerCase())
                          ? styles.verticalStepIconRejected
                          : styles.verticalStepIconActive
                    }`}
                  >
                    <Icon
                      name={
                        ["approved", "aprovada", "inquote", "finished", "atendida"].includes(
                          activeRequest.status.toLowerCase(),
                        )
                          ? "check"
                          : ["rejected", "rejeitada"].includes(activeRequest.status.toLowerCase())
                            ? "x"
                            : "clock"
                      }
                      size={13}
                    />
                  </div>
                  <div className={styles.verticalStepHeader}>
                    <span className={styles.verticalStepTitle}>Validação & Aprovação</span>
                  </div>
                  <p className={styles.verticalStepDesc}>
                    {["approved", "aprovada", "inquote", "finished", "atendida"].includes(
                      activeRequest.status.toLowerCase(),
                    )
                      ? "Solicitação aprovada pela alçada competente para cotação de mercado."
                      : ["rejected", "rejeitada"].includes(activeRequest.status.toLowerCase())
                        ? "A solicitação foi recusada no processo de aprovação."
                        : "Aguardando validação dos gestores de compras e alçada de aprovação."}
                  </p>
                </div>

                <div className={styles.verticalStep}>
                  <div
                    className={`${styles.verticalStepIcon} ${
                      ["finished", "atendida"].includes(activeRequest.status.toLowerCase())
                        ? styles.verticalStepIconDone
                        : activeRequest.status.toLowerCase() === "inquote"
                          ? styles.verticalStepIconActive
                          : ""
                    }`}
                  >
                    <Icon
                      name={
                        ["finished", "atendida"].includes(activeRequest.status.toLowerCase())
                          ? "check"
                          : "file-06"
                      }
                      size={13}
                    />
                  </div>
                  <div className={styles.verticalStepHeader}>
                    <span className={styles.verticalStepTitle}>Cotação com Fornecedores</span>
                  </div>
                  <p className={styles.verticalStepDesc}>
                    {activeRequest.status.toLowerCase() === "inquote"
                      ? "A equipe de suprimentos está cotando com fornecedores para equalização de propostas."
                      : ["finished", "atendida"].includes(activeRequest.status.toLowerCase())
                        ? "Cotação finalizada e propostas aprovadas."
                        : "Inicia após aprovação da alçada."}
                  </p>
                </div>

                <div className={styles.verticalStep}>
                  <div
                    className={`${styles.verticalStepIcon} ${
                      ["finished", "atendida"].includes(activeRequest.status.toLowerCase())
                        ? styles.verticalStepIconDone
                        : ""
                    }`}
                  >
                    <Icon name="shopping-bag-01" size={13} />
                  </div>
                  <div className={styles.verticalStepHeader}>
                    <span className={styles.verticalStepTitle}>Atendimento & Pedido de Compra</span>
                  </div>
                  <p className={styles.verticalStepDesc}>
                    {["finished", "atendida"].includes(activeRequest.status.toLowerCase())
                      ? "Pedido formalizado e solicitação atendida."
                      : "Geração de pedido de compra após equalização da cotação."}
                  </p>
                </div>
              </div>
            </div>

            <div className={styles.drawerSection}>
              <h4 className={styles.drawerSectionTitle}>
                <Icon name="info-circle" size={16} /> Informações Gerais
              </h4>
              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Unidade / Empresa</span>
                  <span className={styles.infoValue}>
                    {activeRequest.branchName || activeRequest.companyCode || "Matriz"}
                  </span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Área / Centro de Custo</span>
                  <span className={styles.infoValue}>
                    {activeRequest.obraName || activeRequest.department || "Geral"}
                  </span>
                </div>
                {activeRequest.justification && (
                  <div className={styles.infoItem} style={{ gridColumn: "1 / -1" }}>
                    <span className={styles.infoLabel}>Justificativa</span>
                    <span className={styles.infoValue}>{activeRequest.justification}</span>
                  </div>
                )}
                {activeRequest.deliveryLocation && (
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Local de Entrega</span>
                    <span className={styles.infoValue}>{activeRequest.deliveryLocation}</span>
                  </div>
                )}
                {activeRequest.priority && (
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Prioridade</span>
                    <span className={styles.infoValue}>
                      {formatPriority(activeRequest.priority)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className={styles.drawerSection}>
              <h4 className={styles.drawerSectionTitle}>
                <Icon name="package" size={16} /> Itens da Demanda ({activeRequest.items?.length || 0})
              </h4>
              {isLoadingDetail ? (
                <div className={styles.skeletonLine} style={{ height: 40 }} />
              ) : activeRequest.items && activeRequest.items.length > 0 ? (
                <div className={styles.itemsTableWrap}>
                  <table className={styles.itemsTable}>
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Qtd.</th>
                        <th>Unidade</th>
                        <th>Valor Est.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeRequest.items.map((it, idx) => {
                        const notesRefUrls = extractItemReferenceUrlsFromNotes(activeRequest.notes);
                        const resolvedRefUrl =
                          (it as any).referenceUrl ||
                          notesRefUrls.get(it.description?.trim().toLowerCase());

                        return (
                          <tr key={it.id || idx}>
                            <td>
                              <ItemCell
                                description={it.description}
                                referenceUrl={resolvedRefUrl}
                              />
                            </td>
                            <td>{it.quantity}</td>
                            <td>{it.unit || "UN"}</td>
                            <td>
                              {it.estimatedUnitPrice
                                ? formatCurrency(it.estimatedUnitPrice * it.quantity)
                                : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
                  Nenhum item discriminado nesta solicitação.
                </p>
              )}
            </div>

            {activeRequest.approvalHistories && activeRequest.approvalHistories.length > 0 && (
              <div className={styles.drawerSection}>
                <h4 className={styles.drawerSectionTitle}>
                  <Icon name="shield-tick" size={16} /> Registro de Aprovações
                </h4>
                <div className={styles.verticalTimeline}>
                  {activeRequest.approvalHistories.map((hist, idx) => (
                    <div key={hist.id || idx} className={styles.verticalStep}>
                      <div
                        className={`${styles.verticalStepIcon} ${
                          hist.status === "Approved"
                            ? styles.verticalStepIconDone
                            : hist.status === "Rejected"
                              ? styles.verticalStepIconRejected
                              : ""
                        }`}
                      >
                        <Icon
                          name={
                            hist.status === "Approved"
                              ? "check"
                              : hist.status === "Rejected"
                                ? "x"
                                : "clock"
                          }
                          size={12}
                        />
                      </div>
                      <div className={styles.verticalStepHeader}>
                        <span className={styles.verticalStepTitle}>
                          {hist.action ||
                            (hist.status === "Approved"
                              ? "Solicitação Aprovada"
                              : hist.status === "Rejected"
                                ? "Solicitação Rejeitada"
                                : hist.status === "Pending"
                                  ? "Aguardando Aprovação"
                                  : STATUS_MAP[hist.status || ""] || hist.status || "Em Análise")}
                        </span>
                        <span className={styles.verticalStepDate}>
                          {new Date(hist.actionDate).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                      {hist.comments && (
                        <p className={styles.verticalStepDesc}>&quot;{hist.comments}&quot;</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </QuickDetailDrawer>
      )}

      {selectedObraRequest && (
        <QuickDetailDrawer
          open={Boolean(selectedObraRequest)}
          onClose={() => setSelectedObraRequest(null)}
          title={selectedObraRequest.suggestedName}
          subtitle={`Solicitação de Nova Obra • ${selectedObraRequest.code}`}
          badge={
            <Badge
              variant={(OBRA_REQ_STATUS[selectedObraRequest.status] || OBRA_REQ_STATUS.Pending).variant}
            >
              {(OBRA_REQ_STATUS[selectedObraRequest.status] || OBRA_REQ_STATUS.Pending).label}
            </Badge>
          }
        >
          <div className={styles.drawerContent}>
            <div className={styles.drawerSection}>
              <h4>Dados da Obra Solicitada</h4>
              <p>
                <strong>Empresa / Filial:</strong> {selectedObraRequest.companyCode}
              </p>
              <p>
                <strong>Endereço do Canteiro:</strong> {selectedObraRequest.deliveryAddress}
              </p>
              {selectedObraRequest.deliveryContact && (
                <p>
                  <strong>Contato no Local:</strong> {selectedObraRequest.deliveryContact}
                </p>
              )}
              {(selectedObraRequest.suggestedManagerName ||
                selectedObraRequest.suggestedManagerEmail) && (
                <p>
                  <strong>Gestor Indicado:</strong>{" "}
                  {selectedObraRequest.suggestedManagerName ||
                    selectedObraRequest.suggestedManagerEmail}
                </p>
              )}
              {selectedObraRequest.justification && (
                <p>
                  <strong>Justificativa / Observação:</strong> {selectedObraRequest.justification}
                </p>
              )}
              {selectedObraRequest.status === "Approved" && selectedObraRequest.obra && (
                <p style={{ color: "#059669", fontWeight: 600 }}>
                  Obra cadastrada como {selectedObraRequest.obra.code} (
                  {selectedObraRequest.obra.name}) e já disponível para compras.
                </p>
              )}
              {selectedObraRequest.status === "Rejected" && selectedObraRequest.rejectionReason && (
                <p style={{ color: "#dc2626" }}>
                  <strong>Motivo da recusa:</strong> {selectedObraRequest.rejectionReason}
                </p>
              )}
            </div>
          </div>
        </QuickDetailDrawer>
      )}
    </div>
  );
}
