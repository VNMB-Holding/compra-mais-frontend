"use client";

import React from "react";
import { Icon } from "@/components/ui";
import { formatCurrency } from "@/lib/utils/format-display";
import { formatRangeLabel, type SimulationResult } from "../utils/approval-ranges";
import form from "./AdminForm.module.css";
import styles from "./ApprovalWorkflow.module.css";

interface ApprovalSimulatorProps {
  amount: string;
  onAmountChange: (value: string) => void;
  result: SimulationResult;
  onGoToRange: (key: string) => void;
}

export default function ApprovalSimulator({
  amount,
  onAmountChange,
  result,
  onGoToRange,
}: ApprovalSimulatorProps) {
  const value = Number(amount);
  const hasValue = amount !== "" && !isNaN(value);

  return (
    <div className={styles.simulator}>
      <div className={styles.panelTitle}>
        <span>
          <Icon name="lightning-01" size={14} /> Simular aprovação
        </span>
      </div>
      <div className={form.currencyField}>
        <span className={form.currencyPrefix}>R$</span>
        <input
          type="number"
          min={0}
          step={100}
          className={form.input}
          value={amount}
          onChange={(e) => onAmountChange(e.target.value)}
          placeholder="Valor da compra"
          aria-label="Valor para simular"
        />
      </div>
      {!hasValue ? (
        <p className={form.hint}>Digite um valor para ver quem precisaria aprovar.</p>
      ) : !result.range ? (
        <p className={styles.simEmpty}>
          <Icon name="alert-triangle" size={14} />
          Nenhuma faixa ativa cobre {formatCurrency(value)}.
        </p>
      ) : (
        <div className={styles.simResult}>
          <button
            type="button"
            className={styles.simRangeLink}
            onClick={() => onGoToRange(result.range!.rangeKey)}
          >
            Faixa {formatRangeLabel(result.range.minAmount, result.range.maxAmount)}
            <Icon name="arrow-right" size={12} />
          </button>
          <ol className={styles.simChain}>
            {result.chain.map((step) => (
              <li key={step.id}>
                <span className={styles.simLevel}>{step.level}</span>
                <span>{step.approverName}</span>
              </li>
            ))}
          </ol>
          {result.inherited && (
            <p className={form.hint}>Inclui níveis herdados das faixas anteriores.</p>
          )}
        </div>
      )}
    </div>
  );
}
