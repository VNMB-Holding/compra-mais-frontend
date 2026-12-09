"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/contexts/ToastContext";
import {
  GeoapifyGeocoderAutocomplete,
  GeoapifyContext,
} from "@geoapify/react-geocoder-autocomplete";
import "@geoapify/geocoder-autocomplete/styles/minimal.css";
import { Card, Button, Icon, Select, Badge, MarketplaceLogo } from "@/components/ui";
import styles from "./solicitacoes-new.module.css";
import { logError, getErrorMessage } from "@/lib/utils/error";
import { formatCurrency } from "@/lib/utils/format-display";
import { useCreatePurchaseRequest } from "@/hooks/useQueries";
import { purchaseRequestsApi } from "@/lib/api/purchase-requests";
import { obrasApi, Obra } from "@/lib/api/obras";
import { COMPANY_BRANCHES, findCompanyBranch } from "@/lib/constants/companies";
import { isPuraFeUser } from "@/lib/utils/tenant";
import { CATEGORY_LABEL_MAP } from "@/lib/utils/category-icon";
import { ApprovalModal } from "@/components";
import ObraQuestion from "@/components/obras/ObraQuestion";
import QuickCreateObraModal from "@/components/obras/QuickCreateObraModal";
import { itemsApi, CatalogItem } from "@/lib/api/items";
import { GEOAPIFY_API_KEY } from "@/config/env";
import { parseItemDescription, detectMarketplaceFromUrl } from "@/lib/utils/item-description";

type Priority = "Baixa" | "Media" | "Alta" | "Critica";

interface RequestItem {
  id: number;
  description: string;
  category: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  requiredDate: string;
  referenceUrl?: string;
  baseSupplierName?: string;
  baseSupplierCnpj?: string;
  lastPurchasePrice?: number;
  lastPurchaseDate?: string;
  catalogItemId?: string;
}

const priorityLabels: Record<Priority, string> = {
  Baixa: "Baixa",
  Media: "Média",
  Alta: "Alta",
  Critica: "Crítica",
};

const PRIORITY_BADGE_CONFIG: Record<
  Priority,
  { variant: "gray" | "warning" | "danger" | "dark"; icon: string }
> = {
  Critica: { variant: "dark", icon: "zap" },
  Alta: { variant: "danger", icon: "alert-triangle" },
  Media: { variant: "warning", icon: "clock" },
  Baixa: { variant: "gray", icon: "info-circle" },
};

const ITEM_CATEGORY_OPTIONS = Object.values(CATEGORY_LABEL_MAP).map((name) => ({
  label: name,
  value: name,
}));

export default function NovaSolicitacaoPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [createdCode, setCreatedCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  const [currentStep, setCurrentStep] = useState(1);

  const [expandedItemId, setExpandedItemId] = useState<number | null>(1);

  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [requester, setRequester] = useState(user?.name || "");
  const [department, setDepartment] = useState(user?.department || "");
  const [priority, setPriority] = useState<Priority>("Media");

  const searchParams = useSearchParams();
  const editId = searchParams?.get("editId");
  const initialObraId = searchParams?.get("obraId") || "";

  const [loadingEdit, setLoadingEdit] = useState(false);

  useEffect(() => {
    if (!editId) return;
    const currentId = editId;
    let active = true;
    async function loadDraft() {
      try {
        setLoadingEdit(true);
        const data = await purchaseRequestsApi.getById(currentId);
        if (!active) return;
        if (data.description) setTitle(data.description);
        if (data.requesterName) setRequester(data.requesterName);
        if (data.obraName) setDepartment(data.obraName);
        if (data.obraId) setObraId(data.obraId);
        setIsObra(Boolean(data.obraId || data.isObra));
        if (data.notes) setJustification(data.notes);
        if (data.companyCode) setTargetTenantId(data.companyCode);
        if (data.corporateStockLocation) setDeliveryLocation(data.corporateStockLocation);
        if (data.items && data.items.length > 0) {
          setItems(
            data.items.map((item, idx) => ({
              id: idx + 1,
              description: parseItemDescription(item.description, (item as any).referenceUrl).cleanDescription || item.description || "",
              category: (item as any).category || "MRO / Pecas",
              quantity: Number(item.quantity) || 1,
              unit: item.unit || "UN",
              unitPrice: Number(item.estimatedUnitPrice) || 0,
              requiredDate: item.requiredDate
                ? new Date(item.requiredDate).toISOString().split("T")[0]
                : "",
              catalogItemId: (item as any).catalogItemId,
              referenceUrl: parseItemDescription(item.description, (item as any).referenceUrl).referenceUrl || "",
            })),
          );
        }
      } catch (err) {
        logError("solicitacoes/nova/loadDraft", err);
        toast({
          variant: "error",
          title: "Erro ao carregar rascunho",
          message: getErrorMessage(err),
        });
      } finally {
        if (active) setLoadingEdit(false);
      }
    }
    loadDraft();
    return () => {
      active = false;
    };
  }, [editId]);

  useEffect(() => {
    if (!editId) {
      if (user?.name) setRequester(user.name);
      if (user?.department) setDepartment(user.department);
    }
  }, [user, editId]);

  const isPuraFe = useMemo(() => isPuraFeUser(user), [user]);

  const [targetTenantId, setTargetTenantId] = useState<string>(() => {
    if (isPuraFeUser(user)) return "PURAFE";
    return user?.tenantId || COMPANY_BRANCHES[0]?.code || "";
  });

  useEffect(() => {
    if (isPuraFe) {
      setTargetTenantId("PURAFE");
    }
  }, [isPuraFe]);

  const tenantOptions = useMemo(() => {
    if (isPuraFe) {
      return [{ label: "IGREJA PURA FÉ (IPF)", value: "PURAFE" }];
    }
    return COMPANY_BRANCHES.map((b) => ({
      label: `${b.name} (${b.acronym})`,
      value: b.code,
    }));
  }, [isPuraFe]);

  const selectedTenantName = useMemo(() => {
    const fromBranch = findCompanyBranch(targetTenantId);
    if (fromBranch) return `${fromBranch.name} (${fromBranch.acronym})`;
    return targetTenantId || "Selecione a empresa";
  }, [targetTenantId]);

  const [purchaseType, setPurchaseType] = useState("Material recorrente");
  const [justification, setJustification] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [obrasList, setObrasList] = useState<Obra[]>([]);
  const [obraId, setObraId] = useState(initialObraId);
  const [isObra, setIsObra] = useState<boolean | null>(initialObraId ? true : null);
  const [showQuickObra, setShowQuickObra] = useState(false);

  const obraOptions = useMemo(
    () =>
      obrasList
        .filter((o) => o.status !== "Pausada" && o.status !== "Concluida")
        .map((o) => ({ label: `${o.code} — ${o.name}`, value: o.id })),
    [obrasList],
  );

  const handleSelectObra = (val: string, list: Obra[] = obrasList) => {
    setObraId(val);
    const found = list.find((o) => o.id === val);
    if (found?.deliveryAddress) {
      setDeliveryLocation((prev) => (prev.trim() ? prev : found.deliveryAddress || ""));
    }
  };

  const handleObraCreated = (obra: Obra) => {
    const next = [obra, ...obrasList.filter((o) => o.id !== obra.id)];
    setObrasList(next);
    handleSelectObra(obra.id, next);
    setShowQuickObra(false);
    toast({
      variant: "success",
      title: "Obra cadastrada",
      message: `${obra.code ? `${obra.code} — ` : ""}${obra.name} foi criada e vinculada à solicitação.`,
    });
  };

  useEffect(() => {
    obrasApi
      .list()
      .then((list) => {
        setObrasList(list || []);
        if (initialObraId) {
          const found = (list || []).find((o) => o.id === initialObraId);
          if (found?.deliveryAddress) {
            setDeliveryLocation((prev) => prev || found.deliveryAddress || "");
          }
        }
      })
      .catch(() => {});
  }, [initialObraId]);
  const [deliveryWindow, setDeliveryWindow] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [preferredSupplier, setPreferredSupplier] = useState("");
  const [notes, setNotes] = useState("");

  const [items, setItems] = useState<RequestItem[]>([
    {
      id: 1,
      description: "",
      category: "",
      quantity: 1,
      unit: "UN",
      unitPrice: 0,
      requiredDate: "",
    },
  ]);

  const totalEstimated = useMemo(
    () => items.reduce((total, item) => total + item.quantity * item.unitPrice, 0),
    [items],
  );

  const updateItem = <K extends keyof RequestItem>(id: number, field: K, value: RequestItem[K]) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const [activeSearchItemId, setActiveSearchItemId] = useState<number | null>(null);
  const [suggestedItems, setSuggestedItems] = useState<CatalogItem[]>([]);

  const handleDescriptionChange = async (itemId: number, text: string) => {
    updateItem(itemId, "description", text);
    if (text.trim().length >= 2) {
      setActiveSearchItemId(itemId);
      try {
        const results = await itemsApi.search(text.trim(), targetTenantId);
        setSuggestedItems(results || []);
      } catch {
        setSuggestedItems([]);
      }
    } else {
      setSuggestedItems([]);
      setActiveSearchItemId(null);
    }
  };

  const handleSelectCatalogItem = (itemId: number, catalogItem: CatalogItem) => {
    const supName = catalogItem.lastSupplier?.tradeName || catalogItem.lastSupplier?.corporateName;
    const supCnpj = catalogItem.lastSupplier?.cnpj;
    const lastPrice = catalogItem.lastUnitPrice ? Number(catalogItem.lastUnitPrice) : 0;

    setItems((current) =>
      current.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          description: catalogItem.description,
          category: catalogItem.category || item.category || "MRO / Peças",
          unit: catalogItem.unit || item.unit,
          unitPrice: lastPrice > 0 ? lastPrice : item.unitPrice,
          baseSupplierName: supName,
          baseSupplierCnpj: supCnpj,
          lastPurchasePrice: lastPrice,
          lastPurchaseDate: catalogItem.lastPurchaseDate,
          catalogItemId: catalogItem.id,
        };
      }),
    );

    if (supName && !preferredSupplier) {
      setPreferredSupplier(supName);
    }

    setActiveSearchItemId(null);
    setSuggestedItems([]);
  };

  const addItem = () => {
    const nextId = Math.max(...items.map((item) => item.id), 0) + 1;
    setItems((current) => [
      ...current,
      {
        id: nextId,
        description: "",
        category: "MRO / Pecas",
        quantity: 1,
        unit: "UN",
        unitPrice: 0,
        requiredDate: "",
        referenceUrl: "",
      },
    ]);
    setExpandedItemId(nextId);
  };

  const removeItem = (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const uniqueCategoryOptions = ITEM_CATEGORY_OPTIONS;

  const createMutation = useCreatePurchaseRequest();

  const handleSubmit = async (asDraft = false) => {
    if (!asDraft && isObra && !obraId) {
      toast({
        variant: "warning",
        title: "Obra obrigatória",
        message: "Compras de obra precisam estar vinculadas a uma obra. Selecione ou cadastre a obra.",
      });
      setCurrentStep(1);
      return;
    }
    if (asDraft) {
      setSavingDraft(true);
    } else {
      setIsSubmitting(true);
    }
    try {
      const validDates = items
        .map((i) => (i.requiredDate ? new Date(i.requiredDate).getTime() : 0))
        .filter((t) => t > 0 && !isNaN(t));

      const derivedDeadline =
        validDates.length > 0
          ? new Date(Math.min(...validDates)).toISOString()
          : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      const selectedCompanyCode = targetTenantId || user?.tenantId || COMPANY_BRANCHES[0]?.code;
      if (!selectedCompanyCode) {
        toast({
          variant: "error",
          title: "Empresa obrigatória",
          message: "Selecione a empresa / unidade de faturamento para continuar.",
        });
        return;
      }

      const payload = {
        tenantId: selectedCompanyCode,
        companyCode: selectedCompanyCode,
        isObra: isObra === true,
        obraId: isObra ? obraId || null : null,
        obraName: isObra ? obrasList.find((o) => o.id === obraId)?.name || undefined : undefined,
        description: title,
        requesterId: user?.id,
        requesterName: requester || user?.name || user?.email,
        department: department,
        purchaseType: purchaseType,
        paymentTerms: paymentTerms || undefined,
        preferredSupplier: preferredSupplier || undefined,
        notes: notes?.trim() || undefined,
        justification: justification?.trim() || undefined,
        deliveryWindow: deliveryWindow || undefined,
        estimatedBudget: totalEstimated,
        deliveryLocation: deliveryLocation,
        deadline: derivedDeadline,
        priority:
          priority === "Critica"
            ? "Critical"
            : priority === "Alta"
              ? "High"
              : priority === "Media"
                ? "Medium"
                : "Low",
        status: asDraft ? "Draft" : "AwaitingApproval",
        items: items
          .filter((i) => i.description.trim())
          .map((i) => ({
            description: parseItemDescription(i.description, i.referenceUrl).cleanDescription,
            quantity: Number(i.quantity) || 1,
            unit: i.unit || "UN",
            estimatedUnitPrice: Number(i.unitPrice) || 0,
            category: i.category || "Geral",
            requiredDate: i.requiredDate || undefined,
            catalogItemId: i.catalogItemId || undefined,
            referenceUrl: parseItemDescription(i.description, i.referenceUrl).referenceUrl || undefined,
          })),
      };

      let data: any;
      if (editId) {
        data = await purchaseRequestsApi.update(editId, payload as any);
      } else {
        data = await createMutation.mutateAsync(payload as any);
      }

      if (asDraft) {
        toast({
          variant: "success",
          title: "Salvo",
          message: `Rascunho ${data.code || ""} salvo com sucesso!`,
        });
        router.push("/compras/solicitacoes");
      } else {
        setCreatedCode(data.code || "");
        setShowApprovalModal(true);
      }
    } catch (err) {
      logError("solicitacoes/nova/createOrUpdate", err);
      toast({
        variant: "error",
        title: "Erro",
        message: getErrorMessage(err),
      });
    } finally {
      setIsSubmitting(false);
      setSavingDraft(false);
    }
  };

  return (
    <div className={styles.formContainer}>
      {showApprovalModal && (
        <ApprovalModal
          title={title}
          code={createdCode}
          totalValue={totalEstimated}
          priority={priority}
          priorityLabel={priorityLabels[priority]}
          onGoToList={() => router.push("/compras/solicitacoes")}
          onClose={() => setShowApprovalModal(false)}
        />
      )}

      <QuickCreateObraModal
        open={showQuickObra}
        companyCode={targetTenantId}
        companyLabel={selectedTenantName}
        defaultAddress={deliveryLocation}
        onClose={() => setShowQuickObra(false)}
        onCreated={handleObraCreated}
      />

      <button className={styles.backBtn} onClick={() => router.push("/compras/solicitacoes")}>
        <Icon name="chevron-left" /> Voltar para Solicitações
      </button>

      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>
            {editId ? "Edição de rascunho" : "Compras internas"}
          </span>
          <h1>{editId ? "Editar Rascunho da Solicitação" : "Nova Solicitação de Compra"}</h1>
          <p>
            {editId
              ? "Revise os itens, valores e prazos antes de enviar para aprovação."
              : "Monte uma demanda completa, com escopo, orçamento, recebimento e requisitos para cotação."}
          </p>
        </div>
      </div>

      <div className={styles.stepperNav}>
        <div
          className={`${styles.stepIndicator} ${currentStep === 1 ? styles.stepActive : currentStep > 1 ? styles.stepCompleted : ""}`}
          onClick={() => setCurrentStep(1)}
        >
          <div className={styles.stepNumber}>
            {currentStep > 1 ? <Icon name="check" size={16} /> : "1"}
          </div>
          <span className={styles.stepLabel}>Identificação</span>
        </div>
        <div className={styles.stepConnectorLine} />
        <div
          className={`${styles.stepIndicator} ${currentStep === 2 ? styles.stepActive : currentStep > 2 ? styles.stepCompleted : ""} ${currentStep < 2 ? styles.stepDisabled : ""}`}
          onClick={() => (currentStep >= 2 ? setCurrentStep(2) : undefined)}
        >
          <div className={styles.stepNumber}>
            {currentStep > 2 ? <Icon name="check" size={16} /> : "2"}
          </div>
          <span className={styles.stepLabel}>Itens da Demanda</span>
        </div>
        <div className={styles.stepConnectorLine} />
        <div
          className={`${styles.stepIndicator} ${currentStep === 3 ? styles.stepActive : ""} ${currentStep < 3 ? styles.stepDisabled : ""}`}
          onClick={() => (currentStep >= 3 ? setCurrentStep(3) : undefined)}
        >
          <div className={styles.stepNumber}>3</div>
          <span className={styles.stepLabel}>Entrega e Condições</span>
        </div>
      </div>

      <div className={styles.workspaceGrid}>
        <div className={styles.mainColumn}>
          <Card className={styles.formCard}>
            {currentStep === 1 && (
              <section className={styles.formSection}>
                <div className={styles.sectionHeader}>
                  <div className={styles.sectionIcon}>
                    <Icon name="edit-01" />
                  </div>
                  <div>
                    <h2>1. Identificação da demanda</h2>
                    <p>Contexto executivo para aprovar rápido e cotar sem retrabalho.</p>
                  </div>
                </div>

                <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                  <label>
                    Título da solicitação <span className="required-asterisk">*</span>
                  </label>
                  <input
                    className={styles.formControl}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </div>

                {tenantOptions.length > 0 && (
                  <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                    <label>
                      Empresa / Unidade Destino <span className="required-asterisk">*</span>
                      {isPuraFe && (
                        <span style={{ marginLeft: 8, fontSize: "12px", color: "#007d79", fontWeight: "normal" }}>
                          (Exclusivo Igreja Pura Fé)
                        </span>
                      )}
                    </label>
                    <Select
                      options={tenantOptions}
                      value={targetTenantId}
                      onChange={setTargetTenantId}
                      disabled={isPuraFe}
                      icon="building-01"
                      placeholder="Selecione a empresa para a qual a compra se destina..."
                    />
                  </div>
                )}

                <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                  <ObraQuestion
                    value={isObra}
                    onChange={(val) => {
                      setIsObra(val);
                      if (!val) setObraId("");
                    }}
                  />
                </div>

                {isObra && (
                  <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                    <label>
                      Obra <span className="required-asterisk">*</span>
                    </label>
                    <div className={styles.obraRow}>
                      <Select
                        options={obraOptions}
                        value={obraId}
                        onChange={(val) => handleSelectObra(val)}
                        icon="building-05"
                        placeholder={
                          obraOptions.length > 0
                            ? "Selecione a obra..."
                            : "Nenhuma obra ativa cadastrada. Cadastre uma nova obra."
                        }
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          if (!targetTenantId) {
                            toast({
                              variant: "warning",
                              title: "Atenção",
                              message: "Selecione a empresa destino antes de cadastrar a obra.",
                            });
                            return;
                          }
                          setShowQuickObra(true);
                        }}
                      >
                        <Icon name="plus" size={16} /> Nova obra
                      </Button>
                    </div>
                  </div>
                )}

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Solicitante</label>
                    <input
                      className={styles.formControl}
                      value={requester}
                      onChange={(event) => setRequester(event.target.value)}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>
                      Área requisitante <span className="required-asterisk">*</span>
                    </label>
                    <Select
                      options={[
                        { label: "Operações", value: "Operacoes" },
                        { label: "Manutenção", value: "Manutencao" },
                        { label: "Administrativo", value: "Administrativo" },
                        { label: "Facilities", value: "Facilities" },
                        { label: "TI", value: "TI" },
                      ]}
                      value={department}
                      onChange={setDepartment}
                      placeholder="Selecione a área requisitante..."
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Prioridade</label>
                    <div
                      className={styles.segmentedControl}
                      role="group"
                      aria-label="Prioridade da solicitação"
                    >
                      {(["Baixa", "Media", "Alta", "Critica"] as Priority[]).map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={priority === option ? styles.segmentActive : ""}
                          onClick={() => setPriority(option)}
                        >
                          {priorityLabels[option]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={styles.formGroup}>
                    <label>
                      Tipo de compra <span className="required-asterisk">*</span>
                    </label>
                    <Select
                      options={[
                        { label: "Material recorrente", value: "Material recorrente" },
                        { label: "Compra spot", value: "Compra spot" },
                        { label: "Compra via Link / E-commerce (Mercado Livre, etc.)", value: "Compra via Link / E-commerce" },
                        { label: "Compra Local / Presencial", value: "Compra Local / Presencial" },
                        { label: "Serviço técnico", value: "Serviço técnico" },
                        { label: "Contrato recorrente", value: "Contrato recorrente" },
                        { label: "Projeto especial", value: "Projeto especial" },
                      ]}
                      value={purchaseType}
                      onChange={setPurchaseType}
                    />
                  </div>
                </div>

                <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                  <label>
                    Justificativa de negócio <span className="required-asterisk">*</span>
                  </label>
                  <textarea
                    className={styles.formControl}
                    rows={4}
                    value={justification}
                    onChange={(event) => setJustification(event.target.value)}
                    placeholder="Explique impacto operacional, risco de não comprar, ganho esperado e urgência."
                  />
                </div>
              </section>
            )}

            {currentStep === 2 && (
              <section className={styles.formSection}>
                <div className={styles.sectionHeader}>
                  <div className={styles.sectionIcon}>
                    <Icon name="shopping-cart-01" />
                  </div>
                  <div>
                    <h2>2. Itens da Demanda</h2>
                    <p>Inclua todos os itens que devem seguir no mesmo pacote de aprovação.</p>
                  </div>
                </div>

                <div className={styles.itemsList}>
                  {items.map((item, index) => {
                    const isExpanded = expandedItemId === item.id;
                    const itemTotalValue = item.quantity * item.unitPrice;
                    const isCatalogItem = Boolean(item.catalogItemId);

                    return (
                      <div className={styles.itemPanel} key={item.id}>
                        <div
                          className={styles.itemSummaryRow}
                          onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                        >
                          <div className={styles.itemSummaryLeft}>
                            <span className={styles.itemSummaryBadge}>Item {index + 1}</span>
                            <div className={styles.itemSummaryText}>
                              <span className={styles.itemSummaryTitle}>
                                {parseItemDescription(item.description, item.referenceUrl).cleanDescription}
                              </span>
                              <span className={styles.itemSummaryMeta}>
                                {item.quantity} {item.unit}{" "}
                                {item.unitPrice > 0 ? `x ${formatCurrency(item.unitPrice)}` : ""}
                              </span>
                            </div>
                          </div>

                          <div className={styles.itemSummaryRight}>
                            <strong
                              className={styles.modalValueHighlight}
                              style={{ marginRight: "8px" }}
                            >
                              {formatCurrency(itemTotalValue)}
                            </strong>
                            <button
                              type="button"
                              className={styles.actionIconBtn}
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedItemId(isExpanded ? null : item.id);
                              }}
                              title={isExpanded ? "Recolher detalhes" : "Editar detalhes"}
                            >
                              <Icon
                                name="chevron-down"
                                size={18}
                                className={`${styles.chevronRotate} ${isExpanded ? styles.chevronRotateActive : ""}`}
                              />
                            </button>
                            <button
                              type="button"
                              className={`${styles.actionIconBtn} ${styles.actionDeleteBtn}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                removeItem(item.id);
                              }}
                              disabled={items.length === 1}
                              title="Remover item"
                            >
                              <Icon name="x-close" size={18} />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className={styles.accordionExpandable}>
                            <div className={styles.gridCol12}>
                              <div className={`${styles.formGroup} ${styles.col8}`}>
                                <label>
                                  Descrição do item/serviço{" "}
                                  <span className="required-asterisk">*</span>
                                </label>
                                <div className={styles.itemAutocompleteWrapper}>
                                  <input
                                    className={styles.formControl}
                                    value={item.description}
                                    onChange={(event) =>
                                      handleDescriptionChange(item.id, event.target.value)
                                    }
                                    placeholder="Ex: Filtro de ar motor X1 (digite para sugestões do catálogo...)"
                                    readOnly={isCatalogItem}
                                  />
                                  {activeSearchItemId === item.id && suggestedItems.length > 0 && (
                                    <div className={styles.autocompleteDropdown}>
                                      {suggestedItems.map((sug) => (
                                        <div
                                          key={sug.id}
                                          className={styles.autocompleteItem}
                                          onClick={() => handleSelectCatalogItem(item.id, sug)}
                                        >
                                          <div className={styles.autocompleteItemMain}>
                                            <span className={styles.autocompleteItemTitle}>
                                              {sug.description}
                                            </span>
                                            <span className={styles.autocompleteItemSub}>
                                              {sug.lastSupplier ? (
                                                <span className={styles.autocompleteItemSupplier}>
                                                  Fornecedor Base:{" "}
                                                  {sug.lastSupplier.tradeName ||
                                                    sug.lastSupplier.corporateName}
                                                </span>
                                              ) : (
                                                <span>Sem fornecedor base</span>
                                              )}
                                              <span>• {sug.category || "Geral"}</span>
                                              <span>• {sug.unit}</span>
                                            </span>
                                          </div>
                                          {sug.lastUnitPrice && (
                                            <div className={styles.autocompleteItemPrice}>
                                              {formatCurrency(Number(sug.lastUnitPrice))}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                {isCatalogItem && (
                                  <div className={styles.baseSupplierNotice}>
                                    <div className={styles.baseSupplierNoticeLeft}>
                                      <Icon name="lock-01" size={14} />
                                      <span>
                                        Item cadastrado selecionado. Descrição, categoria, unidade e valor base foram bloqueados.
                                      </span>
                                    </div>
                                  </div>
                                )}
                                {item.baseSupplierName && (
                                  <div className={styles.baseSupplierNotice}>
                                    <div className={styles.baseSupplierNoticeLeft}>
                                      <Icon name="check-circle" size={14} />
                                      <span>
                                        Fornecedor de Base Auditado:{" "}
                                        <strong>{item.baseSupplierName}</strong>
                                      </span>
                                      {item.baseSupplierCnpj && (
                                        <small>({item.baseSupplierCnpj})</small>
                                      )}
                                    </div>
                                    {Boolean(item.lastPurchasePrice) && (
                                      <span>
                                        última compra:{" "}
                                        <strong>
                                          {formatCurrency(Number(item.lastPurchasePrice))}
                                        </strong>
                                        {item.lastPurchaseDate &&
                                          ` em ${new Date(item.lastPurchaseDate).toLocaleDateString("pt-BR")}`}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div className={`${styles.formGroup} ${styles.col4}`}>
                                <label>
                                  Categoria <span className="required-asterisk">*</span>
                                </label>
                                <Select
                                  options={uniqueCategoryOptions}
                                  value={item.category}
                                  onChange={(value) => updateItem(item.id, "category", value)}
                                  disabled={isCatalogItem}
                                />
                              </div>

                              <div className={`${styles.formGroup} ${styles.col3}`}>
                                <label>
                                  Quantidade <span className="required-asterisk">*</span>
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  className={styles.formControl}
                                  value={item.quantity}
                                  onChange={(event) =>
                                    updateItem(item.id, "quantity", Number(event.target.value))
                                  }
                                />
                              </div>
                              <div className={`${styles.formGroup} ${styles.col3}`}>
                                <label>
                                  Unidade <span className="required-asterisk">*</span>
                                </label>
                                <Select
                                  options={[
                                    { label: "L", value: "L" },
                                    { label: "UN", value: "UN" },
                                    { label: "KG", value: "KG" },
                                    { label: "M", value: "M" },
                                    { label: "H", value: "H" },
                                    { label: "Pacote", value: "Pacote" },
                                  ]}
                                  value={item.unit}
                                  onChange={(value) => updateItem(item.id, "unit", value)}
                                  disabled={isCatalogItem}
                                />
                              </div>
                              <div className={`${styles.formGroup} ${styles.col3}`}>
                                <label>Valor unitário</label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  className={styles.formControl}
                                  value={item.unitPrice}
                                  onChange={(event) =>
                                    updateItem(item.id, "unitPrice", Number(event.target.value))
                                  }
                                  readOnly={isCatalogItem}
                                />
                              </div>
                              <div
                                className={`${styles.itemTotal} ${styles.col3}`}
                                style={{ minHeight: "auto", height: "44px", marginTop: "22px" }}
                              >
                                <span style={{ fontSize: "10px", fontWeight: "800" }}>
                                  Total do item
                                </span>
                                <strong style={{ fontSize: "14px" }}>
                                  {formatCurrency(itemTotalValue)}
                                </strong>
                              </div>

                              <div className={`${styles.formGroup} ${styles.col6}`}>
                                <label>
                                  Necessário até <span className="required-asterisk">*</span>
                                </label>
                                <input
                                  type="date"
                                  className={styles.formControl}
                                  value={item.requiredDate}
                                  onChange={(event) =>
                                    updateItem(item.id, "requiredDate", event.target.value)
                                  }
                                />
                              </div>

                              <div className={`${styles.formGroup} ${styles.col6}`}>
                                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                                  <span>Link do anúncio / Referência (Mercado Livre, E-commerce, etc.)</span>
                                  {(() => {
                                    const mp = detectMarketplaceFromUrl(item.referenceUrl || item.description);
                                    if (!mp) return null;
                                    return (
                                      <span
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: 6,
                                          padding: "3px 8px",
                                          borderRadius: 6,
                                          background: mp.isMercadoLivre ? "#fef3c7" : "#f0fdfa",
                                          border: `1px solid ${mp.isMercadoLivre ? "#fcd34d" : "#99f6e4"}`,
                                          color: mp.isMercadoLivre ? "#92400e" : "#0f766e",
                                          fontSize: 11.5,
                                          fontWeight: 700,
                                        }}
                                      >
                                        <MarketplaceLogo source={mp} size="sm" />
                                        {mp.label}
                                      </span>
                                    );
                                  })()}
                                </label>
                                <input
                                  type="url"
                                  placeholder="https://produto.mercadolivre.com.br/..."
                                  className={styles.formControl}
                                  value={item.referenceUrl || ""}
                                  onChange={(event) => {
                                    const val = event.target.value;
                                    updateItem(item.id, "referenceUrl", val);
                                    const mp = detectMarketplaceFromUrl(val);
                                    if (mp && purchaseType === "Material recorrente") {
                                      setPurchaseType("Compra via Link / E-commerce");
                                    }
                                  }}
                                />
                                {targetTenantId === "PURAFE" && detectMarketplaceFromUrl(item.referenceUrl || item.description)?.isMercadoLivre && (
                                  <small style={{ color: "#007d79", fontSize: 11.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                                    <Icon name="check-circle" size={13} /> Link do Mercado Livre identificado — A Igreja Pura Fé possui acesso direto para realizar a compra após cotação/aprovação.
                                  </small>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button type="button" className={styles.addItemButton} onClick={addItem}>
                  <Icon name="plus" /> Adicionar item
                </button>
              </section>
            )}

            {currentStep === 3 && (
              <section className={styles.formSection}>
                <div className={styles.sectionHeader}>
                  <div className={styles.sectionIcon}>
                    <Icon name="truck-01" />
                  </div>
                  <div>
                    <h2>3. Entrega, condições e fornecedores</h2>
                    <p>Informações que Compras precisa para equalizar propostas corretamente.</p>
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup} style={{ flex: 2 }}>
                    <label>
                      Local de entrega / Planta <span className="required-asterisk">*</span>
                    </label>
                    <div
                      className="geoapify-autocomplete-wrapper"
                      style={{ position: "relative", zIndex: 10 }}
                    >
                      <GeoapifyContext apiKey={GEOAPIFY_API_KEY}>
                        <GeoapifyGeocoderAutocomplete
                          placeholder="Digite o local de entrega..."
                          lang="pt"
                          filterByCountryCode={["br"]}
                          value={deliveryLocation}
                          onUserInput={(input) => setDeliveryLocation(input)}
                          placeSelect={(place) => {
                            if (place && place.properties) {
                              const rua = place.properties.street || "";
                              const numero = place.properties.housenumber || "";
                              const bairro = place.properties.suburb || "";
                              const cidade = place.properties.city || "";
                              const estado = place.properties.state || "";
                              const cep = place.properties.postcode || "";

                              const end = `${rua}${numero ? `, ${numero}` : ""}${bairro ? ` - ${bairro}` : ""}, ${cidade} / ${estado} ${cep ? `- ${cep}` : ""}`;
                              setDeliveryLocation(end.trim());
                            }
                          }}
                        />
                      </GeoapifyContext>
                    </div>
                  </div>
                  <div className={styles.formGroup}>
                    <label>Janela de recebimento</label>
                    <input
                      className={styles.formControl}
                      value={deliveryWindow}
                      onChange={(event) => setDeliveryWindow(event.target.value)}
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Condição de pagamento esperada</label>
                    <input
                      className={styles.formControl}
                      value={paymentTerms}
                      onChange={(event) => setPaymentTerms(event.target.value)}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Fornecedor preferencial</label>
                    <input
                      className={styles.formControl}
                      value={preferredSupplier}
                      onChange={(event) => setPreferredSupplier(event.target.value)}
                    />
                  </div>
                </div>

                <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                  <label>Observações para Compras</label>
                  <textarea
                    className={styles.formControl}
                    rows={4}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </div>
              </section>
            )}

            <div className={styles.formActions}>
              {currentStep === 1 && (
                <>
                  <button
                    type="button"
                    className={styles.btnCancel}
                    onClick={() => router.push("/compras/solicitacoes")}
                  >
                    Cancelar
                  </button>
                  <Button
                    variant="primary"
                    type="button"
                    className={styles.btnSubmit}
                    onClick={() => {
                      if (!title.trim()) {
                        toast({
                          variant: "warning",
                          title: "Atenção",
                          message: "Por favor, preencha o título da solicitação.",
                        });
                        return;
                      }
                      if (tenantOptions.length > 0 && !targetTenantId) {
                        toast({
                          variant: "warning",
                          title: "Atenção",
                          message: "Por favor, selecione a empresa destino.",
                        });
                        return;
                      }
                      if (!department.trim()) {
                        toast({
                          variant: "warning",
                          title: "Atenção",
                          message: "Por favor, selecione a área requisitante.",
                        });
                        return;
                      }
                      if (isObra === null) {
                        toast({
                          variant: "warning",
                          title: "Atenção",
                          message: "Informe se esta compra é para uma obra.",
                        });
                        return;
                      }
                      if (isObra && !obraId) {
                        toast({
                          variant: "warning",
                          title: "Obra obrigatória",
                          message: "Selecione a obra desta compra ou cadastre uma nova em \"Nova obra\".",
                        });
                        return;
                      }
                      if (!purchaseType.trim()) {
                        toast({
                          variant: "warning",
                          title: "Atenção",
                          message: "Por favor, selecione o tipo de compra.",
                        });
                        return;
                      }
                      if (!justification.trim()) {
                        toast({
                          variant: "warning",
                          title: "Atenção",
                          message: "Por favor, informe a justificativa de negócio.",
                        });
                        return;
                      }
                      setCurrentStep(2);
                    }}
                  >
                    Avançar para Itens <Icon name="chevron-right" />
                  </Button>
                </>
              )}

              {currentStep === 2 && (
                <>
                  <button
                    type="button"
                    className={styles.btnCancel}
                    onClick={() => setCurrentStep(1)}
                  >
                    <Icon name="chevron-left" /> Voltar
                  </button>
                  <Button
                    variant="primary"
                    type="button"
                    className={styles.btnSubmit}
                    onClick={() => {
                      if (items.length === 0) {
                        toast({
                          variant: "warning",
                          title: "Atenção",
                          message: "A solicitação precisa de pelo menos 1 item.",
                        });
                        return;
                      }
                      for (const item of items) {
                        if (
                          !item.description.trim() ||
                          item.quantity <= 0 ||
                          !item.unit ||
                          !item.requiredDate
                        ) {
                          toast({
                            variant: "warning",
                            title: "Atenção",
                            message:
                              "Por favor, preencha a descrição, quantidade, unidade e data de todos os itens.",
                          });
                          return;
                        }
                      }
                      setCurrentStep(3);
                    }}
                  >
                    Avançar <Icon name="chevron-right" />
                  </Button>
                </>
              )}

              {currentStep === 3 && (
                <>
                  <button
                    type="button"
                    className={styles.btnCancel}
                    onClick={() => setCurrentStep(2)}
                    disabled={isSubmitting || savingDraft}
                  >
                    <Icon name="chevron-left" /> Voltar
                  </button>
                  <Button
                    variant="secondary"
                    type="button"
                    className={styles.secondaryAction}
                    onClick={() => handleSubmit(true)}
                    disabled={isSubmitting || savingDraft}
                    loading={savingDraft}
                    loadingText="Salvando..."
                  >
                    <Icon name="save-01" /> Salvar rascunho
                  </Button>
                  <Button
                    variant="primary"
                    className={styles.btnSubmit}
                    onClick={() => {
                      if (!deliveryLocation) {
                        toast({
                          variant: "warning",
                          title: "Atenção",
                          message: "Por favor, selecione o local de entrega.",
                        });
                        return;
                      }
                      handleSubmit(false);
                    }}
                    disabled={isSubmitting || savingDraft}
                    loading={isSubmitting}
                    loadingText="Enviando para aprovação..."
                  >
                    <Icon name="send-01" /> Enviar para aprovação
                  </Button>
                </>
              )}
            </div>
          </Card>
        </div>

        <aside className={styles.sideColumn}>
          <Card className={styles.summaryCard}>
            <div className={styles.summaryHeader}>
              <span>Resumo executivo</span>
              <Badge
                variant={PRIORITY_BADGE_CONFIG[priority]?.variant ?? "gray"}
                icon={PRIORITY_BADGE_CONFIG[priority]?.icon ?? "info-circle"}
              >
                {priorityLabels[priority]}
              </Badge>
            </div>
            <h3>{title || "Solicitação sem título"}</h3>
            <div className={styles.summaryValue}>
              <span>Valor estimado total</span>
              <strong>{formatCurrency(totalEstimated)}</strong>
            </div>
            <dl className={styles.summaryList}>
              <div>
                <dt>Empresa</dt>
                <dd>
                  <strong>{selectedTenantName}</strong>
                </dd>
              </div>
              {isObra && (
                <div>
                  <dt>Obra</dt>
                  <dd>{obrasList.find((o) => o.id === obraId)?.name || "Selecione a obra"}</dd>
                </div>
              )}
              <div>
                <dt>Área</dt>
                <dd>{department}</dd>
              </div>
              <div>
                <dt>Solicitante</dt>
                <dd>{requester}</dd>
              </div>
              <div>
                <dt>Tipo</dt>
                <dd>{purchaseType}</dd>
              </div>
              <div>
                <dt>Entrega</dt>
                <dd>{deliveryLocation}</dd>
              </div>
              <div>
                <dt>Condição</dt>
                <dd>{paymentTerms}</dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
