"use client";

import React, { useEffect, useState } from "react";
import { Select } from "@/components/ui";
import type { ApproverOption } from "@/lib/api/admin";
import form from "./AdminForm.module.css";

export interface ApproverValue {
  identifier: string;
  name: string;
}

interface ApproverPickerProps {
  label: string;
  approvers: ApproverOption[];
  value: ApproverValue;
  onChange: (value: ApproverValue) => void;
}

export default function ApproverPicker({ label, approvers, value, onChange }: ApproverPickerProps) {
  const isKnown = !value.identifier || approvers.some((a) => a.id === value.identifier);
  const [manual, setManual] = useState(!isKnown || approvers.length === 0);

  useEffect(() => {
    if (approvers.length === 0 || (value.identifier && !isKnown)) setManual(true);
  }, [approvers.length, value.identifier, isKnown]);

  return (
    <div className={form.group}>
      <span className={form.label}>
        {label} <span className={form.required}>*</span>
      </span>
      {manual ? (
        <div className={form.row}>
          <input
            className={form.input}
            placeholder="Nome do aprovador"
            aria-label="Nome do aprovador"
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
          />
          <input
            className={form.input}
            placeholder="E-mail ou ID do usuário"
            aria-label="E-mail ou ID do usuário"
            value={value.identifier}
            onChange={(e) => onChange({ ...value, identifier: e.target.value })}
          />
        </div>
      ) : (
        <Select
          value={value.identifier}
          placeholder="Selecione um colaborador"
          options={approvers.map((a) => ({
            label: a.email ? `${a.name} (${a.email})` : a.name,
            value: a.id,
            icon: "user-01",
          }))}
          onChange={(id: string) => {
            const match = approvers.find((a) => a.id === id);
            onChange({ identifier: id, name: match?.name ?? id });
          }}
          searchThreshold={6}
          pageSize={8}
        />
      )}
      {approvers.length > 0 && (
        <button type="button" className={form.toggleLink} onClick={() => setManual((m) => !m)}>
          {manual ? "Escolher da lista de colaboradores" : "Não encontrou? Informar manualmente"}
        </button>
      )}
    </div>
  );
}
