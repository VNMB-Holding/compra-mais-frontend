"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Icon,
  Modal,
  Select,
  Skeleton,
} from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import type {
  ApprovalFlowType,
  ApprovalRuleConfig,
  ApproverOption,
  CompanyBranchConfig,
} from "@/lib/api/admin";
import { getErrorMessage } from "@/lib/utils/error";
import type { ApprovalWorkflow } from "../hooks/useApprovalWorkflow";
import {
  formatRangeLabel,
  getRuleScope,
  simulateApproval,
  suggestNextMin,
  type ValueRangeGroup,
} from "../utils/approval-ranges";
import ApprovalSimulator from "./ApprovalSimulator";
import { buildCompanyOptions } from "./companyOptions";
import IssueList from "./IssueList";
import RangeDetail from "./RangeDetail";
import RangeFormModal, { type RangeFormMode } from "./RangeFormModal";
import RangeList from "./RangeList";
import SegmentedControl from "./SegmentedControl";
import StepFormModal from "./StepFormModal";
import form from "./AdminForm.module.css";
import styles from "./ApprovalWorkflow.module.css";

interface ApprovalWorkflowTabProps {
  workflow: ApprovalWorkflow;
  companies: CompanyBranchConfig[];
  approvers: ApproverOption[];
  rangeFormRequest: number;
}

type PendingSwitch = { kind: "company"; value: string } | { kind: "flow"; value: ApprovalFlowType };

const FLOW_OPTIONS = [
  { value: "solicitacao" as const, label: "Solicitações", icon: "file-02" },
  { value: "pedido" as const, label: "Pedidos de compra", icon: "shopping-cart-01" },
];

export default function ApprovalWorkflowTab({
  workflow,
  companies,
  approvers,
  rangeFormRequest,
}: ApprovalWorkflowTabProps) {
  const { toast } = useToast();
  const { ranges, issues } = workflow;

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [simAmount, setSimAmount] = useState("25000");
  const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch | null>(null);

  const [rangeForm, setRangeForm] = useState<{
    mode: RangeFormMode;
    range: ValueRangeGroup | null;
  } | null>(null);
  const [stepForm, setStepForm] = useState<{
    range: ValueRangeGroup;
    step: ApprovalRuleConfig | null;
  } | null>(null);
  const [deleteRange, setDeleteRange] = useState<ValueRangeGroup | null>(null);
  const [deleteStep, setDeleteStep] = useState<ApprovalRuleConfig | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copySource, setCopySource] = useState("");

  useEffect(() => {
    if (rangeFormRequest > 0) setRangeForm({ mode: "create", range: null });
  }, [rangeFormRequest]);

  const handleCustomize = () => {
    const count = workflow.customizeBranch();
    toast({
      variant: "info",
      title: "Alçadas copiadas da matriz",
      message:
        count > 0
          ? "Edite as faixas desta filial e salve para aplicar."
          : "A matriz não tem faixas neste fluxo. Crie as faixas da filial e salve.",
    });
  };

  useEffect(() => {
    if (ranges.length === 0) {
      if (selectedKey !== null) setSelectedKey(null);
    } else if (!ranges.some((r) => r.rangeKey === selectedKey)) {
      setSelectedKey(ranges[0].rangeKey);
    }
  }, [ranges, selectedKey]);

  const selectedRange = ranges.find((r) => r.rangeKey === selectedKey) ?? null;
  const simulation = useMemo(
    () => simulateApproval(ranges, Number(simAmount)),
    [ranges, simAmount],
  );

  const companyOptions = useMemo(() => buildCompanyOptions(companies), [companies]);

  const selectedCompany = companies.find((c) => c.code === workflow.companyCode);
  const parentCompany = companies.find(
    (c) => c.code === workflow.parentCode || getRuleScope(c.code) === workflow.parentCode,
  );
  const parentLabel = parentCompany
    ? `${parentCompany.acronym} · ${parentCompany.name}`
    : workflow.parentCode;
  const readOnly = workflow.inheriting;
  const [revertOpen, setRevertOpen] = useState(false);
  const globalIssues = issues.filter((i) => !i.rangeKey);
  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  const requestSwitch = (next: PendingSwitch) => {
    if (workflow.isDirty) {
      setPendingSwitch(next);
      return;
    }
    applySwitch(next);
  };

  const applySwitch = (next: PendingSwitch) => {
    if (next.kind === "company") workflow.setCompanyCode(next.value);
    else workflow.setFlowType(next.value);
    setSelectedKey(null);
    setPendingSwitch(null);
  };

  const handleRangeSubmit = (
    min: number,
    max: number | null,
    firstApprover?: { identifier: string; name: string },
  ) => {
    if (!rangeForm) return;
    let key: string;
    if (rangeForm.mode === "edit" && rangeForm.range) {
      key = workflow.updateRangeLimits(rangeForm.range, min, max);
    } else if (rangeForm.mode === "duplicate" && rangeForm.range) {
      key = workflow.duplicateRange(rangeForm.range, min, max);
    } else {
      key = workflow.createRange(min, max, {
        level: 1,
        active: true,
        approverIdentifier: firstApprover?.identifier ?? "",
        approverName: firstApprover?.name || firstApprover?.identifier || "",
      });
    }
    setSelectedKey(key);
    setRangeForm(null);
  };

  const handleSave = async () => {
    try {
      await workflow.save();
      toast({
        variant: "success",
        title: "Alçadas salvas",
        message: `As alçadas de ${selectedCompany?.acronym ?? workflow.companyCode} foram atualizadas.`,
      });
    } catch (err) {
      toast({ variant: "error", title: "Não foi possível salvar", message: getErrorMessage(err) });
    }
  };

  const handleCopy = () => {
    const count = workflow.copyFromCompany(copySource);
    setCopyOpen(false);
    if (count > 0) {
      toast({
        variant: "info",
        title: "Modelo copiado",
        message: `${count} nível(is) copiados. Revise e salve para aplicar.`,
      });
    }
  };

  if (workflow.loading) {
    return (
      <Card>
        <Skeleton variant="rectangular" height={320} />
      </Card>
    );
  }

  if (workflow.error) {
    return (
      <Card>
        <ErrorState message={getErrorMessage(workflow.error)} onRetry={() => workflow.refetch()} />
      </Card>
    );
  }

  return (
    <>
      <Card noPadding className={styles.workflowCard}>
        <div className={styles.toolbar}>
          <div className={styles.toolbarGroup}>
            <Select
              className={styles.companySelect}
              value={workflow.companyCode}
              options={companyOptions}
              onChange={(value: string) =>
                value !== workflow.companyCode && requestSwitch({ kind: "company", value })
              }
              searchThreshold={8}
              pageSize={8}
            />
            <SegmentedControl
              ariaLabel="Tipo de fluxo"
              options={FLOW_OPTIONS}
              value={workflow.flowType}
              onChange={(value) => requestSwitch({ kind: "flow", value })}
            />
          </div>
          <div className={styles.toolbarGroup}>
            {!readOnly && workflow.companiesWithRules.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => {
                  setCopySource(workflow.companiesWithRules[0].code);
                  setCopyOpen(true);
                }}
              >
                <Icon name="copy-01" size={15} />
                Copiar de outra empresa
              </Button>
            )}
          </div>
        </div>

        {workflow.isBranch && (
          <div className={styles.scopeBanner}>
            <Icon name={readOnly ? "git-branch-01" : "edit-01"} size={16} />
            <div className={styles.scopeText}>
              {readOnly ? (
                <>
                  <strong>Esta filial herda as alçadas de {parentLabel}.</strong>
                  <span>
                    Qualquer mudança na matriz vale para ela. Personalize se esta filial precisa de
                    aprovadores ou faixas diferentes.
                  </span>
                </>
              ) : (
                <>
                  <strong>Alçadas personalizadas para esta filial.</strong>
                  <span>
                    Mudanças na matriz não afetam esta filial enquanto ela for personalizada.
                  </span>
                </>
              )}
            </div>
            {readOnly ? (
              <Button variant="primary" onClick={handleCustomize}>
                <Icon name="edit-01" size={15} />
                Personalizar para esta filial
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setRevertOpen(true)}>
                <Icon name="git-branch-01" size={15} />
                Voltar a herdar da matriz
              </Button>
            )}
          </div>
        )}

        <div
          className={`${styles.healthBar} ${
            errorCount > 0
              ? styles.healthError
              : warningCount > 0
                ? styles.healthWarning
                : styles.healthOk
          }`}
          role="status"
        >
          <Icon
            name={
              errorCount > 0 ? "alert-circle" : warningCount > 0 ? "alert-triangle" : "check-circle"
            }
            size={16}
          />
          <span>
            {errorCount > 0
              ? `${errorCount} problema(s) impedem o fluxo de funcionar corretamente.`
              : warningCount > 0
                ? `${warningCount} ponto(s) de atenção na configuração.`
                : "Fluxo consistente: todos os valores têm aprovadores definidos."}
          </span>
        </div>
        {globalIssues.length > 0 && ranges.length > 0 && (
          <div className={styles.globalIssues}>
            <IssueList issues={globalIssues} compact />
          </div>
        )}

        {ranges.length === 0 && readOnly ? (
          <EmptyState
            illustration="box-empty"
            title="A matriz ainda não tem alçadas neste fluxo"
            description={`Configure as faixas em ${parentLabel} ou personalize esta filial.`}
          />
        ) : ranges.length === 0 ? (
          <EmptyState
            illustration="box-empty"
            title="Nenhuma alçada configurada"
            description={`Crie a primeira faixa de valor para ${
              workflow.flowType === "pedido" ? "pedidos de compra" : "solicitações"
            } de ${selectedCompany?.name ?? "esta empresa"}.`}
            action={{
              label: "Criar primeira faixa",
              icon: "plus",
              onClick: () => setRangeForm({ mode: "create", range: null }),
            }}
            secondaryAction={
              workflow.companiesWithRules.length > 0
                ? {
                    label: "Copiar de outra empresa",
                    icon: "copy-01",
                    variant: "secondary",
                    onClick: () => {
                      setCopySource(workflow.companiesWithRules[0].code);
                      setCopyOpen(true);
                    },
                  }
                : undefined
            }
          />
        ) : (
          <div className={styles.layout}>
            <aside className={styles.sidebar}>
              <RangeList
                ranges={ranges}
                issues={issues}
                selectedKey={selectedKey}
                simulatedKey={simulation.range?.rangeKey ?? null}
                onSelect={setSelectedKey}
                onAdd={() => setRangeForm({ mode: "create", range: null })}
                readOnly={readOnly}
              />
              <ApprovalSimulator
                amount={simAmount}
                onAmountChange={setSimAmount}
                result={simulation}
                onGoToRange={setSelectedKey}
              />
            </aside>
            {selectedRange && (
              <RangeDetail
                range={selectedRange}
                flowType={workflow.flowType}
                issues={issues.filter((i) => i.rangeKey === selectedRange.rangeKey)}
                onEditLimits={() => setRangeForm({ mode: "edit", range: selectedRange })}
                onDuplicate={() => setRangeForm({ mode: "duplicate", range: selectedRange })}
                onDelete={() => setDeleteRange(selectedRange)}
                onAddStep={() => setStepForm({ range: selectedRange, step: null })}
                onEditStep={(step) => setStepForm({ range: selectedRange, step })}
                onDeleteStep={setDeleteStep}
                onToggleStep={(step) => workflow.toggleStep(step.id)}
                onMoveStep={(index, dir) => workflow.moveStep(selectedRange, index, dir)}
                readOnly={readOnly}
              />
            )}
          </div>
        )}
      </Card>

      {workflow.isDirty && (
        <div className={styles.saveBar} role="region" aria-label="Alterações não salvas">
          <div className={styles.saveBarText}>
            <Icon name="info-circle" size={16} />
            <span>
              Alterações não salvas em{" "}
              <strong>{selectedCompany?.acronym ?? workflow.companyCode}</strong> ·{" "}
              {workflow.flowType === "pedido" ? "Pedidos de compra" : "Solicitações"}
            </span>
          </div>
          <div className={styles.saveBarActions}>
            <Button variant="secondary" onClick={workflow.discard} disabled={workflow.saving}>
              Descartar
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              loading={workflow.saving}
              loadingText="Salvando..."
            >
              <Icon name="check" size={16} />
              Salvar alterações
            </Button>
          </div>
        </div>
      )}

      <RangeFormModal
        open={!!rangeForm}
        mode={rangeForm?.mode ?? "create"}
        range={rangeForm?.range ?? null}
        otherRanges={ranges.filter(
          (r) => !(rangeForm?.mode === "edit" && r.rangeKey === rangeForm.range?.rangeKey),
        )}
        suggestedMin={suggestNextMin(ranges)}
        approvers={approvers}
        onClose={() => setRangeForm(null)}
        onSubmit={handleRangeSubmit}
      />

      <StepFormModal
        open={!!stepForm}
        range={stepForm?.range ?? null}
        step={stepForm?.step ?? null}
        approvers={approvers}
        onClose={() => setStepForm(null)}
        onSubmit={(input) => {
          if (!stepForm) return;
          if (stepForm.step) workflow.updateStep(stepForm.step.id, input);
          else workflow.addStep(stepForm.range, input);
          setStepForm(null);
        }}
      />

      <Modal
        open={copyOpen}
        onClose={() => setCopyOpen(false)}
        icon="copy-01"
        size="sm"
        title="Copiar alçadas de outra empresa"
        description={`As faixas atuais de ${selectedCompany?.acronym ?? workflow.companyCode} neste fluxo serão substituídas. Nada é salvo até você confirmar.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCopyOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleCopy} disabled={!copySource}>
              Copiar faixas
            </Button>
          </>
        }
      >
        <div className={form.group}>
          <span className={form.label}>Empresa de origem</span>
          <Select
            value={copySource}
            icon="building-07"
            options={workflow.companiesWithRules.map((c) => ({
              label: `${c.acronym} · ${c.name}`,
              value: c.code,
            }))}
            onChange={setCopySource}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={revertOpen}
        variant="warning"
        icon="git-branch-01"
        title="Voltar a herdar da matriz?"
        message={`As faixas próprias desta filial serão removidas ao salvar, e ela passará a usar as alçadas de ${parentLabel}.`}
        confirmLabel="Voltar a herdar"
        onConfirm={() => {
          workflow.revertToInherit();
          setRevertOpen(false);
        }}
        onCancel={() => setRevertOpen(false)}
      />

      <ConfirmDialog
        open={!!pendingSwitch}
        variant="warning"
        title="Descartar alterações?"
        message="Você tem alterações não salvas nesta alçada. Se continuar, elas serão perdidas."
        confirmLabel="Descartar e continuar"
        onConfirm={() => pendingSwitch && applySwitch(pendingSwitch)}
        onCancel={() => setPendingSwitch(null)}
      />

      <ConfirmDialog
        open={!!deleteRange}
        variant="danger"
        title="Excluir faixa?"
        message={
          deleteRange
            ? `A faixa ${formatRangeLabel(deleteRange.minAmount, deleteRange.maxAmount)} e seus ${deleteRange.rules.length} nível(is) serão removidos.`
            : undefined
        }
        confirmLabel="Excluir faixa"
        onConfirm={() => {
          if (deleteRange) workflow.deleteRange(deleteRange);
          setDeleteRange(null);
        }}
        onCancel={() => setDeleteRange(null)}
      />

      <ConfirmDialog
        open={!!deleteStep}
        variant="danger"
        title="Remover nível?"
        message={
          deleteStep ? `${deleteStep.approverName} deixará de aprovar nesta faixa.` : undefined
        }
        confirmLabel="Remover"
        onConfirm={() => {
          if (deleteStep) workflow.deleteStep(deleteStep.id);
          setDeleteStep(null);
        }}
        onCancel={() => setDeleteStep(null)}
      />
    </>
  );
}
