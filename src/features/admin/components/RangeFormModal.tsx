"use client";

import React, { useEffect, useState } from "react";
import { Button, Icon, Modal } from "@/components/ui";
import type { ApproverOption } from "@/lib/api/admin";
import { formatCurrency } from "@/lib/utils/format-display";
import { formatRangeLabel, type ValueRangeGroup } from "../utils/approval-ranges";
import ApproverPicker, { type ApproverValue } from "./ApproverPicker";
import form from "./AdminForm.module.css";

export type RangeFormMode = "create" | "edit" | "duplicate";

interface RangeFormModalProps {
  open: boolean;
  mode: RangeFormMode;
  range: ValueRangeGroup | null;
  otherRanges: ValueRangeGroup[];
  suggestedMin: number;
  approvers: ApproverOption[];
  onClose: () => void;
  onSubmit: (min: number, max: number | null, firstApprover?: ApproverValue) => void;
}

const TITLES: Record<RangeFormMode, string> = {
  create: "Nova faixa de valor",
  edit: "Editar limites da faixa",
  duplicate: "Duplicar faixa",
};

export default function RangeFormModal({
  open,
  mode,
  range,
  otherRanges,
  suggestedMin,
  approvers,
  onClose,
  onSubmit,
}: RangeFormModalProps) {
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [noCeiling, setNoCeiling] = useState(false);
  const [approver, setApprover] = useState<ApproverValue>({ identifier: "", name: "" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setApprover({ identifier: "", name: "" });
    if (mode === "edit" && range) {
      setMin(String(range.minAmount));
      setMax(range.maxAmount === null ? "" : String(range.maxAmount));
      setNoCeiling(range.maxAmount === null);
    } else {
      setMin(String(suggestedMin));
      setMax("");
      setNoCeiling(false);
    }
  }, [open, mode, range, suggestedMin]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const minValue = Number(min);
    const maxValue = noCeiling ? null : Number(max);
    if (min === "" || isNaN(minValue) || minValue < 0) {
      setError("Informe um valor mínimo válido.");
      return;
    }
    if (!noCeiling && (max === "" || isNaN(maxValue as number))) {
      setError("Informe o valor máximo ou marque a faixa como sem teto.");
      return;
    }
    if (maxValue !== null && maxValue <= minValue) {
      setError("O valor máximo precisa ser maior que o mínimo.");
      return;
    }
    const overlap = otherRanges.find((r) => {
      const rMax = r.maxAmount ?? Infinity;
      const thisMax = maxValue ?? Infinity;
      return minValue <= rMax && r.minAmount <= thisMax;
    });
    if (overlap) {
      setError(
        `Estes limites se sobrepõem à faixa ${formatRangeLabel(overlap.minAmount, overlap.maxAmount)}.`,
      );
      return;
    }
    if (mode === "create" && !approver.identifier.trim()) {
      setError("Escolha quem aprova o primeiro nível desta faixa.");
      return;
    }
    onSubmit(minValue, maxValue, mode === "create" ? approver : undefined);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon="tag-01"
      title={TITLES[mode]}
      description={
        mode === "duplicate" && range
          ? `Os ${range.rules.length} níveis de ${formatRangeLabel(range.minAmount, range.maxAmount)} serão copiados para a nova faixa.`
          : "Solicitações com valor dentro desta faixa seguem os aprovadores configurados nela."
      }
      onSubmit={handleSubmit}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit">
            <Icon name="check" size={16} />
            {mode === "edit" ? "Aplicar" : mode === "duplicate" ? "Duplicar faixa" : "Criar faixa"}
          </Button>
        </>
      }
    >
      <div className={form.row}>
        <div className={form.group}>
          <label className={form.label} htmlFor="range-min">
            Valor mínimo <span className={form.required}>*</span>
          </label>
          <div className={form.currencyField}>
            <span className={form.currencyPrefix}>R$</span>
            <input
              id="range-min"
              type="number"
              min={0}
              step="0.01"
              className={form.input}
              value={min}
              onChange={(e) => {
                setMin(e.target.value);
                setError(null);
              }}
            />
          </div>
        </div>
        <div className={form.group}>
          <label className={form.label} htmlFor="range-max">
            Valor máximo
          </label>
          <div className={form.currencyField}>
            <span className={form.currencyPrefix}>R$</span>
            <input
              id="range-max"
              type="number"
              min={0}
              step="0.01"
              className={form.input}
              value={noCeiling ? "" : max}
              placeholder={noCeiling ? "Sem limite" : ""}
              disabled={noCeiling}
              onChange={(e) => {
                setMax(e.target.value);
                setError(null);
              }}
            />
          </div>
        </div>
      </div>
      <label className={form.switchRow}>
        <input
          type="checkbox"
          checked={noCeiling}
          onChange={(e) => {
            setNoCeiling(e.target.checked);
            setError(null);
          }}
        />
        <span className={form.switchText}>
          <strong>Faixa sem teto</strong>
          <span>Use para a última faixa, que cobre qualquer valor acima do mínimo.</span>
        </span>
      </label>
      {min !== "" && !isNaN(Number(min)) && (noCeiling || (max !== "" && !isNaN(Number(max)))) && (
        <p className={form.hint}>
          Prévia: <strong>{formatRangeLabel(Number(min), noCeiling ? null : Number(max))}</strong>
          {mode !== "edit" &&
            suggestedMin > 0 &&
            ` · sugerimos começar em ${formatCurrency(suggestedMin)}`}
        </p>
      )}
      {mode === "create" && (
        <ApproverPicker
          label="Aprovador do nível 1"
          approvers={approvers}
          value={approver}
          onChange={(v) => {
            setApprover(v);
            setError(null);
          }}
        />
      )}
      {error && <p className={form.error}>{error}</p>}
    </Modal>
  );
}
