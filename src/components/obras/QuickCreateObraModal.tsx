"use client";

import React, { useEffect, useState } from "react";
import { Button, Icon, Modal } from "@/components/ui";
import { obrasApi, type Obra } from "@/lib/api/obras";
import { getErrorMessage } from "@/lib/utils/error";
import styles from "./ObraFields.module.css";

interface QuickCreateObraModalProps {
  open: boolean;
  companyCode: string;
  companyLabel?: string;
  defaultAddress?: string;
  onClose: () => void;
  onCreated: (obra: Obra) => void;
}

/** Cadastro rápido de obra sem sair da solicitação de compra. */
export default function QuickCreateObraModal({
  open,
  companyCode,
  companyLabel,
  defaultAddress,
  onClose,
  onCreated,
}: QuickCreateObraModalProps) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [managerName, setManagerName] = useState("");
  const [managerEmail, setManagerEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setAddress(defaultAddress || "");
    setManagerName("");
    setManagerEmail("");
    setError(null);
  }, [open, defaultAddress]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyCode) {
      setError("Selecione a empresa da solicitação antes de cadastrar a obra.");
      return;
    }
    if (!name.trim()) {
      setError("Informe o nome da obra.");
      return;
    }
    if (!address.trim()) {
      setError("Informe o endereço de entrega da obra.");
      return;
    }
    if (managerEmail.trim() && !managerEmail.includes("@")) {
      setError("Informe um e-mail válido para o gestor.");
      return;
    }
    try {
      setSaving(true);
      const obra = await obrasApi.create({
        name: name.trim(),
        companyCode,
        status: "EmAndamento",
        deliveryAddress: address.trim(),
        managerName: managerName.trim() || undefined,
        managerEmail: managerEmail.trim() || undefined,
      });
      onCreated(obra);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      icon="building-05"
      title="Nova obra"
      description={
        companyLabel
          ? `A obra será cadastrada em ${companyLabel} e já vinculada a esta solicitação.`
          : "A obra será cadastrada e já vinculada a esta solicitação."
      }
      onSubmit={handleSubmit}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" loading={saving}>
            <Icon name="check" size={16} />
            Cadastrar obra
          </Button>
        </>
      }
    >
      <div className={styles.formStack}>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="quick-obra-name">
            Nome da obra <span className={styles.required}>*</span>
          </label>
          <input
            id="quick-obra-name"
            className={styles.input}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="Ex: Residencial Parque Sul"
            autoFocus
          />
        </div>
        <div className={styles.group}>
          <label className={styles.label} htmlFor="quick-obra-address">
            Endereço de entrega <span className={styles.required}>*</span>
          </label>
          <input
            id="quick-obra-address"
            className={styles.input}
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              setError(null);
            }}
            placeholder="Rua, número, bairro, cidade / UF"
          />
        </div>
        <div className={styles.row}>
          <div className={styles.group}>
            <label className={styles.label} htmlFor="quick-obra-manager">
              Gestor da obra
            </label>
            <input
              id="quick-obra-manager"
              className={styles.input}
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              placeholder="Nome do responsável"
            />
          </div>
          <div className={styles.group}>
            <label className={styles.label} htmlFor="quick-obra-manager-email">
              E-mail do gestor
            </label>
            <input
              id="quick-obra-manager-email"
              type="email"
              className={styles.input}
              value={managerEmail}
              onChange={(e) => {
                setManagerEmail(e.target.value);
                setError(null);
              }}
              placeholder="gestor@empresa.com.br"
            />
          </div>
        </div>
        <p className={styles.hint}>
          Os demais dados (orçamento, prazos e alçada própria) podem ser completados depois em Obras.
        </p>
        {error && <p className={styles.error}>{error}</p>}
      </div>
    </Modal>
  );
}
