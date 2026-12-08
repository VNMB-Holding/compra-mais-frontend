"use client";

import React, { useEffect, useState } from "react";
import { Button, Icon, Modal } from "@/components/ui";
import type { ApprovalRuleConfig, ApproverOption } from "@/lib/api/admin";
import type { StepInput } from "../hooks/useApprovalWorkflow";
import { formatRangeLabel, type ValueRangeGroup } from "../utils/approval-ranges";
import ApproverPicker, { type ApproverValue } from "./ApproverPicker";
import form from "./AdminForm.module.css";

interface StepFormModalProps {
  open: boolean;
  range: ValueRangeGroup | null;
  step: ApprovalRuleConfig | null;
  approvers: ApproverOption[];
  onClose: () => void;
  onSubmit: (input: StepInput) => void;
}

export default function StepFormModal({
  open,
  range,
  step,
  approvers,
  onClose,
  onSubmit,
}: StepFormModalProps) {
  const [approver, setApprover] = useState<ApproverValue>({ identifier: "", name: "" });
  const [level, setLevel] = useState(1);
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (step) {
      setApprover({ identifier: step.approverIdentifier, name: step.approverName });
      setLevel(step.level);
      setActive(step.active);
    } else {
      const maxLevel = Math.max(0, ...(range?.rules.map((r) => r.level) ?? []));
      setApprover({ identifier: "", name: "" });
      setLevel(maxLevel + 1);
      setActive(true);
    }
  }, [open, step, range]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approver.identifier.trim()) {
      setError("Escolha um aprovador ou informe o e-mail/ID manualmente.");
      return;
    }
    if (!Number.isInteger(level) || level < 1 || level > 20) {
      setError("O nível precisa ser um número entre 1 e 20.");
      return;
    }
    onSubmit({
      level,
      active,
      approverIdentifier: approver.identifier.trim(),
      approverName: (approver.name || approver.identifier).trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon="user-check-01"
      title={step ? "Editar aprovador" : "Adicionar nível de aprovação"}
      description={
        range ? `Faixa ${formatRangeLabel(range.minAmount, range.maxAmount)}` : undefined
      }
      onSubmit={handleSubmit}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit">
            <Icon name="check" size={16} />
            {step ? "Aplicar" : "Adicionar nível"}
          </Button>
        </>
      }
    >
      <ApproverPicker
        key={`${open}-${step?.id ?? "new"}`}
        label="Aprovador"
        approvers={approvers}
        value={approver}
        onChange={(v) => {
          setApprover(v);
          setError(null);
        }}
      />
      <div className={form.group}>
        <label className={form.label} htmlFor="step-level">
          Nível
        </label>
        <input
          id="step-level"
          type="number"
          min={1}
          max={20}
          className={form.input}
          value={level}
          onChange={(e) => {
            setLevel(Number(e.target.value));
            setError(null);
          }}
        />
        <p className={form.hint}>
          Os níveis são aprovados em ordem crescente. Você também pode reordenar pelas setas na
          lista.
        </p>
      </div>
      <label className={form.switchRow}>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        <span className={form.switchText}>
          <strong>Nível ativo</strong>
          <span>Níveis inativos ficam salvos, mas são pulados na aprovação.</span>
        </span>
      </label>
      {error && <p className={form.error}>{error}</p>}
    </Modal>
  );
}
