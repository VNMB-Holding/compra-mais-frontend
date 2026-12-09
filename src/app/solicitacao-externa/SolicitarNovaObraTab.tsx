"use client";

import React, { useState } from "react";
import { Button, Icon, Select } from "@/components/ui";
import { COMPANY_BRANCHES } from "@/lib/constants/companies";
import { obrasApi } from "@/lib/api/obras";
import { useToast } from "@/contexts/ToastContext";
import { getErrorMessage } from "@/lib/utils/error";
import styles from "./solicitacao-externa.module.css";

interface SolicitarNovaObraTabProps {
  user?: any;
  onBackToPurchaseRequest: () => void;
  onObraRequested?: () => void;
  onViewMyRequests?: () => void;
}

export default function SolicitarNovaObraTab({
  user,
  onBackToPurchaseRequest,
  onObraRequested,
  onViewMyRequests,
}: SolicitarNovaObraTabProps) {
  const { toast } = useToast();

  const [suggestedName, setSuggestedName] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryContact, setDeliveryContact] = useState("");
  const [suggestedManagerName, setSuggestedManagerName] = useState("");
  const [suggestedManagerEmail, setSuggestedManagerEmail] = useState("");
  const [expectedStartDate, setExpectedStartDate] = useState("");
  const [justification, setJustification] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const branchOptions = COMPANY_BRANCHES.map((b) => ({
    label: `${b.name} (${b.acronym})`,
    value: b.code,
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestedName.trim() || !companyCode || !deliveryAddress.trim()) {
      toast({
        variant: "warning",
        title: "Campos obrigatórios",
        message: "Preencha o nome da obra, empresa e endereço do canteiro.",
      });
      return;
    }

    const resolvedRequesterName =
      user?.name?.trim() || suggestedManagerName.trim() || "Solicitante Externo";
    const resolvedRequesterEmail =
      user?.email?.trim() || suggestedManagerEmail.trim() || "externo@compra-mais.com.br";
    const resolvedRequesterPhone = user?.phone?.trim() || undefined;

    try {
      setSubmitting(true);
      const res = await obrasApi.createExternalRequest({
        suggestedName: suggestedName.trim(),
        companyCode,
        deliveryAddress: deliveryAddress.trim(),
        deliveryContact: deliveryContact.trim() || undefined,
        suggestedManagerName: suggestedManagerName.trim() || undefined,
        suggestedManagerEmail: suggestedManagerEmail.trim() || undefined,
        expectedStartDate: expectedStartDate || undefined,
        justification: justification.trim() || undefined,
        requesterName: resolvedRequesterName,
        requesterEmail: resolvedRequesterEmail,
        requesterPhone: resolvedRequesterPhone,
      });
      setCreatedCode(res.code);
      onObraRequested?.();
      toast({
        variant: "success",
        title: "Solicitação de obra enviada!",
        message: `Protocolo ${res.code} enviado para aprovação da compradora.`,
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Erro ao solicitar obra",
        message: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (createdCode) {
    return (
      <div className={styles.successCard} style={{ margin: "0 auto", maxWidth: 680 }}>
        <div className={styles.successIcon}>
          <Icon name="check-circle" size={40} />
        </div>
        <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Solicitação de Obra Registrada!</h2>
        <p style={{ color: "#475569", margin: "0 0 18px", lineHeight: 1.5 }}>
          Seu pedido para abertura da obra <strong>{suggestedName}</strong> recebeu o protocolo{" "}
          <strong>{createdCode}</strong> e foi enviado por e-mail para a equipe de compras.
          Você já pode abrir a solicitação de compra escolhendo esta obra: ela fica aguardando e é
          enviada para aprovação assim que a compradora aprovar a obra.
        </p>
        <div className={styles.successActions}>
          {onViewMyRequests && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setCreatedCode(null);
                setSuggestedName("");
                setDeliveryAddress("");
                setJustification("");
                onViewMyRequests();
              }}
            >
              Acompanhar em Minhas Solicitações
            </Button>
          )}
          <Button
            type="button"
            onClick={() => {
              setCreatedCode(null);
              setSuggestedName("");
              setDeliveryAddress("");
              setJustification("");
              onBackToPurchaseRequest();
            }}
          >
            Ir para Solicitar Nova Compra
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionIcon}>
            <Icon name="building-05" size={18} />
          </div>
          <h2>Dados da Nova Obra</h2>
        </div>

        <div className={styles.formGrid}>
          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <label>
              Nome Sugerido da Obra <span className={styles.requiredAsterisk}>*</span>
            </label>
            <input
              type="text"
              required
              className={styles.inputField}
              placeholder="Ex: Residencial Parque Sul / Galpão Betim"
              value={suggestedName}
              onChange={(e) => setSuggestedName(e.target.value)}
            />
          </div>

          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <label>
              Empresa / Unidade <span className={styles.requiredAsterisk}>*</span>
            </label>
            <Select
              options={branchOptions}
              value={companyCode}
              onChange={setCompanyCode}
              placeholder="Selecione a empresa/unidade"
              triggerClassName={styles.selectTrigger}
            />
          </div>

          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <label>
              Endereço de Entrega do Canteiro <span className={styles.requiredAsterisk}>*</span>
            </label>
            <input
              type="text"
              required
              className={styles.inputField}
              placeholder="Rua, número, bairro, cidade/UF e referência"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
            />
          </div>

          <div className={styles.formGroup}>
            <label>Contato / Recebimento no Local</label>
            <input
              type="text"
              className={styles.inputField}
              placeholder="Ex: João (67) 99999-0000"
              value={deliveryContact}
              onChange={(e) => setDeliveryContact(e.target.value)}
            />
          </div>

          <div className={styles.formGroup}>
            <label>Previsão de Início</label>
            <input
              type="date"
              className={styles.inputField}
              value={expectedStartDate}
              onChange={(e) => setExpectedStartDate(e.target.value)}
            />
          </div>

          <div className={styles.formGroup}>
            <label>Gestor Indicado (Nome)</label>
            <input
              type="text"
              className={styles.inputField}
              placeholder="Nome do engenheiro ou gestor responsável"
              value={suggestedManagerName}
              onChange={(e) => setSuggestedManagerName(e.target.value)}
            />
          </div>

          <div className={styles.formGroup}>
            <label>Gestor Indicado (E-mail)</label>
            <input
              type="email"
              className={styles.inputField}
              placeholder="gestor@empresa.com.br"
              value={suggestedManagerEmail}
              onChange={(e) => setSuggestedManagerEmail(e.target.value)}
            />
          </div>

          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <label>Observação / Justificativa</label>
            <textarea
              className={styles.textareaField}
              placeholder="Informe detalhes importantes sobre a obra ou prazo..."
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
        <Button type="button" variant="secondary" onClick={onBackToPurchaseRequest}>
          Cancelar
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Enviando solicitação..." : "Enviar Pedido de Criação de Obra"}
        </Button>
      </div>
    </form>
  );
}
