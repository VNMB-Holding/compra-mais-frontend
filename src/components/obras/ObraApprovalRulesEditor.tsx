"use client";

import React from "react";
import { Button, Icon, Select } from "@/components/ui";
import { ApproverOption } from "@/lib/api/admin";
import { ObraApprovalRule } from "@/lib/api/obras";
import styles from "./ObraApprovalRulesEditor.module.css";

interface ObraApprovalRulesEditorProps {
  rules: ObraApprovalRule[];
  onChange: (rules: ObraApprovalRule[]) => void;
  approvers: ApproverOption[];
  disabled?: boolean;
}

const FLOW_OPTIONS = [
  { label: "Solicitação de Compra", value: "solicitacao" },
  { label: "Pedido de Compra", value: "pedido" },
];

const ROLE_PRESETS = [
  { label: "Gestor / Gerente", value: "gerente" },
  { label: "Diretor", value: "diretor" },
  { label: "Compradora", value: "procurist" },
  { label: "Administrador", value: "admin" },
];

export default function ObraApprovalRulesEditor({
  rules,
  onChange,
  approvers,
  disabled = false,
}: ObraApprovalRulesEditorProps) {
  const userOptions = approvers.map((a) => ({
    label: a.email ? `${a.name} (${a.email})` : a.name,
    value: a.email || a.id,
  }));

  const handleAddRule = () => {
    const nextLevel = rules.length + 1;
    const defaultApprover = approvers[0];
    onChange([
      ...rules,
      {
        flowType: "solicitacao",
        level: nextLevel,
        minAmount: 0,
        maxAmount: null,
        approverType: defaultApprover ? "user" : "role",
        approverIdentifier: defaultApprover ? defaultApprover.email || defaultApprover.id : "gerente",
        approverName: defaultApprover ? defaultApprover.name : "Gerente",
        active: true,
        order: nextLevel,
      },
    ]);
  };

  const handleUpdate = (index: number, patch: Partial<ObraApprovalRule>) => {
    const next = rules.map((r, i) => (i === index ? { ...r, ...patch } : r));
    onChange(next);
  };

  const handleRemove = (index: number) => {
    const next = rules
      .filter((_, i) => i !== index)
      .map((r, i) => ({ ...r, level: i + 1, order: i + 1 }));
    onChange(next);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div>
          <h4 className={styles.title}>Aprovadores de Compra da Obra</h4>
          <p className={styles.subtitle}>
            Segue o modelo de alçadas do sistema. Se nenhuma regra específica for adicionada, a obra herdará as regras padrão da empresa.
          </p>
        </div>
        {!disabled && (
          <Button type="button" variant="secondary" onClick={handleAddRule}>
            <Icon name="plus" size={14} /> Adicionar Aprovador
          </Button>
        )}
      </div>

      {rules.length === 0 ? (
        <div className={styles.emptyBox}>
          <span>Herdando regras padrão da empresa/filial.</span>
        </div>
      ) : (
        <div className={styles.list}>
          {rules.map((rule, idx) => (
            <div key={idx} className={styles.ruleRow}>
              <div className={styles.levelBadge}>Nível {rule.level}</div>

              <div className={styles.fieldsGrid}>
                <div className={styles.field}>
                  <label>Fluxo</label>
                  <Select
                    options={FLOW_OPTIONS}
                    value={rule.flowType || "solicitacao"}
                    onChange={(val) => handleUpdate(idx, { flowType: val as "solicitacao" | "pedido" })}
                    disabled={disabled}
                  />
                </div>

                <div className={styles.field}>
                  <label>Tipo</label>
                  <Select
                    options={[
                      { label: "Usuário Específico", value: "user" },
                      { label: "Perfil / Cargo", value: "role" },
                    ]}
                    value={rule.approverType || "user"}
                    onChange={(val) => {
                      const type = val as "user" | "role";
                      if (type === "role") {
                        handleUpdate(idx, {
                          approverType: "role",
                          approverIdentifier: "gerente",
                          approverName: "Gerente",
                        });
                      } else {
                        const first = approvers[0];
                        handleUpdate(idx, {
                          approverType: "user",
                          approverIdentifier: first ? first.email || first.id : "",
                          approverName: first ? first.name : "",
                        });
                      }
                    }}
                    disabled={disabled}
                  />
                </div>

                <div className={styles.field}>
                  <label>Aprovador</label>
                  {rule.approverType === "role" ? (
                    <Select
                      options={ROLE_PRESETS}
                      value={rule.approverIdentifier}
                      onChange={(val) => {
                        const opt = ROLE_PRESETS.find((o) => o.value === val);
                        handleUpdate(idx, {
                          approverIdentifier: val,
                          approverName: opt?.label || val,
                        });
                      }}
                      disabled={disabled}
                    />
                  ) : userOptions.length > 0 ? (
                    <Select
                      options={userOptions}
                      value={rule.approverIdentifier}
                      onChange={(val) => {
                        const found = approvers.find((a) => (a.email || a.id) === val);
                        handleUpdate(idx, {
                          approverIdentifier: val,
                          approverName: found?.name || val,
                        });
                      }}
                      placeholder="Selecione o aprovador"
                      disabled={disabled}
                    />
                  ) : (
                    <input
                      type="text"
                      className={styles.input}
                      value={rule.approverIdentifier}
                      placeholder="E-mail ou ID do aprovador"
                      disabled={disabled}
                      onChange={(e) =>
                        handleUpdate(idx, {
                          approverIdentifier: e.target.value,
                          approverName: e.target.value,
                        })
                      }
                    />
                  )}
                </div>

                <div className={styles.field}>
                  <label>Valor Mín. (R$)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className={styles.input}
                    value={rule.minAmount}
                    disabled={disabled}
                    onChange={(e) => handleUpdate(idx, { minAmount: Number(e.target.value) || 0 })}
                  />
                </div>

                <div className={styles.field}>
                  <label>Valor Máx. (R$)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className={styles.input}
                    placeholder="Sem limite"
                    value={rule.maxAmount ?? ""}
                    disabled={disabled}
                    onChange={(e) =>
                      handleUpdate(idx, {
                        maxAmount: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              {!disabled && (
                <button
                  type="button"
                  className={styles.removeBtn}
                  onClick={() => handleRemove(idx)}
                  title="Remover regra"
                >
                  <Icon name="trash-01" size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
