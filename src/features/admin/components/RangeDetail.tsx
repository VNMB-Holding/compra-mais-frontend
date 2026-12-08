"use client";

import React from "react";
import { Badge, Button, Icon } from "@/components/ui";
import type { ApprovalFlowType, ApprovalRuleConfig } from "@/lib/api/admin";
import { formatRangeLabel, type RangeIssue, type ValueRangeGroup } from "../utils/approval-ranges";
import IssueList from "./IssueList";
import styles from "./ApprovalWorkflow.module.css";

interface RangeDetailProps {
  range: ValueRangeGroup;
  flowType: ApprovalFlowType;
  issues: RangeIssue[];
  onEditLimits: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddStep: () => void;
  onEditStep: (step: ApprovalRuleConfig) => void;
  onDeleteStep: (step: ApprovalRuleConfig) => void;
  onToggleStep: (step: ApprovalRuleConfig) => void;
  onMoveStep: (index: number, direction: "up" | "down") => void;
  readOnly?: boolean;
}

export default function RangeDetail({
  range,
  flowType,
  issues,
  onEditLimits,
  onDuplicate,
  onDelete,
  onAddStep,
  onEditStep,
  onDeleteStep,
  onToggleStep,
  onMoveStep,
  readOnly = false,
}: RangeDetailProps) {
  const steps = range.rules;
  const isPedido = flowType === "pedido";

  return (
    <div className={styles.detail}>
      <div className={styles.detailHeader}>
        <div>
          <span className={styles.detailEyebrow}>Faixa selecionada</span>
          <h3 className={styles.detailTitle}>
            {formatRangeLabel(range.minAmount, range.maxAmount)}
          </h3>
        </div>
        {!readOnly && (
          <div className={styles.detailActions}>
            <button type="button" className={styles.ghostBtn} onClick={onEditLimits}>
              <Icon name="edit-01" size={14} />
              Limites
            </button>
            <button type="button" className={styles.ghostBtn} onClick={onDuplicate}>
              <Icon name="copy-01" size={14} />
              Duplicar
            </button>
            <button
              type="button"
              className={`${styles.ghostBtn} ${styles.ghostBtnDanger}`}
              onClick={onDelete}
            >
              <Icon name="trash-01" size={14} />
              Excluir
            </button>
          </div>
        )}
      </div>

      {issues.length > 0 && <IssueList issues={issues} compact />}

      <ol className={styles.timeline}>
        <li className={`${styles.timelineNode} ${styles.nodeStart}`}>
          <span className={styles.nodeIcon}>
            <Icon name={isPedido ? "shopping-cart-01" : "file-02"} size={14} />
          </span>
          <span className={styles.nodeLabel}>
            {isPedido ? "Pedido de compra emitido" : "Solicitação de compra criada"}
          </span>
        </li>

        {steps.map((step, index) => (
          <li
            key={step.id}
            className={`${styles.timelineNode} ${styles.stepNode} ${step.active ? "" : styles.stepInactive}`}
          >
            <span className={styles.stepNumber}>{step.level}</span>
            <div className={styles.stepCard}>
              <div className={styles.stepInfo}>
                <div className={styles.stepName}>
                  {step.approverName || "Aprovador não definido"}
                  {!step.active && <Badge variant="gray">Inativo</Badge>}
                </div>
                <div className={styles.stepMeta}>
                  Nível {step.level} · {step.approverIdentifier || "sem identificador"}
                </div>
              </div>
              {!readOnly && (
                <div className={styles.stepControls}>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => onMoveStep(index, "up")}
                    disabled={index === 0}
                    aria-label="Mover para cima"
                    title="Mover para cima"
                  >
                    <Icon name="arrow-up" size={14} />
                  </button>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => onMoveStep(index, "down")}
                    disabled={index === steps.length - 1}
                    aria-label="Mover para baixo"
                    title="Mover para baixo"
                  >
                    <Icon name="arrow-down" size={14} />
                  </button>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => onToggleStep(step)}
                    aria-label={step.active ? "Desativar nível" : "Ativar nível"}
                    title={step.active ? "Desativar nível" : "Ativar nível"}
                  >
                    <Icon name={step.active ? "eye" : "eye-off"} size={14} />
                  </button>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => onEditStep(step)}
                    aria-label="Editar aprovador"
                    title="Editar aprovador"
                  >
                    <Icon name="edit-01" size={14} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                    onClick={() => onDeleteStep(step)}
                    aria-label="Remover nível"
                    title="Remover nível"
                  >
                    <Icon name="trash-01" size={14} />
                  </button>
                </div>
              )}
            </div>
          </li>
        ))}

        {!readOnly && (
          <li className={`${styles.timelineNode} ${styles.addNode}`}>
            <Button variant="secondary" onClick={onAddStep}>
              <Icon name="plus" size={15} />
              Adicionar nível
            </Button>
          </li>
        )}

        <li className={`${styles.timelineNode} ${styles.nodeEnd}`}>
          <span className={styles.nodeIcon}>
            <Icon name="check-circle" size={14} />
          </span>
          <span className={styles.nodeLabel}>
            {isPedido ? "Pedido liberado para o fornecedor" : "Solicitação liberada para cotação"}
          </span>
        </li>
      </ol>
    </div>
  );
}
