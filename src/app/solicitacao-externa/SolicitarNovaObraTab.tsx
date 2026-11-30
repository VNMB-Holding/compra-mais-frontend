"use client";

import React, { useState } from "react";
import { Button, Icon, Select } from "@/components/ui";
import { COMPANY_BRANCHES } from "@/lib/constants/companies";
import { obrasApi } from "@/lib/api/obras";
import { useToast } from "@/contexts/ToastContext";
import { getErrorMessage } from "@/lib/utils/error";
import { maskPhone } from "@/lib/utils/masks";
import styles from "./solicitacao-externa.module.css";

interface SolicitarNovaObraTabProps {
  user?: any;
  onBackToPurchaseRequest: () => void;
}

export default function SolicitarNovaObraTab({
  user,
  onBackToPurchaseRequest,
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

  const [requesterName, setRequesterName] = useState(user?.name || "");
  const [requesterEmail, setRequesterEmail] = useState(user?.email || "");
  const [requesterPhone, setRequesterPhone] = useState(user?.phone ? maskPhone(user.phone) : "");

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
    if (!requesterName.trim() || !requesterEmail.trim()) {
      toast({
        variant: "warning",
        title: "Identificação obrigatória",
        message: "Informe seu nome e e-mail para receber o retorno da aprovação.",
      });
      return;
    }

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
        requesterName: requesterName.trim(),
        requesterEmail: requesterEmail.trim(),
        requesterPhone: requesterPhone.trim() || undefined,
      });
      setCreatedCode(res.code);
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
          Aguarde a aprovação da compradora para iniciar as solicitações de compra nesta obra.
        </p>
        <div className={styles.successActions}>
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
            Voltar para Nova Solicitação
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
            <Icon name="layers-three-01" size={18} />
          </div>
          <h2>1. Dados da Nova Obra</h2>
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

      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionIcon}>
            <Icon name="user-01" size={18} />
          </div>
          <h2>2. Seus Dados para Retorno</h2>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label>
              Seu Nome <span className={styles.requiredAsterisk}>*</span>
            </label>
            <input
              type="text"
              required
              className={styles.inputField}
              placeholder="Nome completo"
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
            />
          </div>

          <div className={styles.formGroup}>
            <label>
              Seu E-mail <span className={styles.requiredAsterisk}>*</span>
            </label>
            <input
              type="email"
              required
              className={styles.inputField}
              placeholder="seu.email@empresa.com.br"
              value={requesterEmail}
              onChange={(e) => setRequesterEmail(e.target.value)}
            />
          </div>

          <div className={styles.formGroup}>
            <label>WhatsApp para Contato</label>
            <input
              type="text"
              className={styles.inputField}
              placeholder="(67) 99999-9999"
              value={requesterPhone}
              onChange={(e) => setRequesterPhone(maskPhone(e.target.value))}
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
