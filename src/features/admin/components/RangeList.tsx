"use client";

import React from "react";
import { Icon } from "@/components/ui";
import { formatRangeLabel, type RangeIssue, type ValueRangeGroup } from "../utils/approval-ranges";
import styles from "./ApprovalWorkflow.module.css";

interface RangeListProps {
  ranges: ValueRangeGroup[];
  issues: RangeIssue[];
  selectedKey: string | null;
  simulatedKey: string | null;
  onSelect: (key: string) => void;
  onAdd: () => void;
  readOnly?: boolean;
}

export default function RangeList({
  ranges,
  issues,
  selectedKey,
  simulatedKey,
  onSelect,
  onAdd,
  readOnly = false,
}: RangeListProps) {
  return (
    <div className={styles.rangeList}>
      <div className={styles.panelTitle}>
        <span>Faixas de valor</span>
        <span className={styles.panelCount}>{ranges.length}</span>
      </div>
      <ol className={styles.rangeItems}>
        {ranges.map((r) => {
          const rangeIssues = issues.filter((i) => i.rangeKey === r.rangeKey);
          const hasError = rangeIssues.some((i) => i.severity === "error");
          const hasWarning = rangeIssues.some((i) => i.severity === "warning");
          const activeCount = r.rules.filter((s) => s.active).length;
          const selected = r.rangeKey === selectedKey;
          return (
            <li key={r.rangeKey}>
              <button
                type="button"
                className={`${styles.rangeItem} ${selected ? styles.rangeItemSelected : ""}`}
                onClick={() => onSelect(r.rangeKey)}
                aria-current={selected ? "true" : undefined}
              >
                <span
                  className={`${styles.rangeDot} ${
                    hasError ? styles.dotError : hasWarning ? styles.dotWarning : styles.dotOk
                  }`}
                  aria-hidden="true"
                />
                <span className={styles.rangeItemText}>
                  <strong>{formatRangeLabel(r.minAmount, r.maxAmount)}</strong>
                  <span>
                    {activeCount} {activeCount === 1 ? "aprovador" : "aprovadores"}
                    {r.rules.length > activeCount &&
                      ` · ${r.rules.length - activeCount} inativo(s)`}
                  </span>
                </span>
                {simulatedKey === r.rangeKey && (
                  <span className={styles.simTag} title="Faixa usada na simulação">
                    <Icon name="lightning-01" size={12} />
                  </span>
                )}
                <Icon name="chevron-right" size={16} className={styles.rangeChevron} />
              </button>
            </li>
          );
        })}
      </ol>
      {!readOnly && (
        <button type="button" className={styles.addRangeBtn} onClick={onAdd}>
          <Icon name="plus" size={15} />
          Adicionar faixa
        </button>
      )}
    </div>
  );
}
