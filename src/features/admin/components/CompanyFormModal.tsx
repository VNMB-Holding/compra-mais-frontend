"use client";

import React, { useEffect, useState } from "react";
import { Button, Icon, Modal, Select } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import type { CompanyBranchConfig } from "@/lib/api/admin";
import { maskCnpj } from "@/lib/utils/masks";
import { getErrorMessage } from "@/lib/utils/error";
import { useSaveCompany, type CompanyFormData } from "../hooks/useAdminData";
import form from "./AdminForm.module.css";

interface CompanyFormModalProps {
  open: boolean;
  company: CompanyBranchConfig | null;
  existingCodes: string[];
  onClose: () => void;
}

const EMPTY_FORM: CompanyFormData = {
  code: "",
  name: "",
  acronym: "",
  unitName: "",
  type: "Filial",
  cnpj: "",
  active: true,
};

type Errors = Partial<Record<keyof CompanyFormData, string>>;

function validate(data: CompanyFormData, existingCodes: string[], editingCode?: string): Errors {
  const errors: Errors = {};
  if (!data.code.trim()) errors.code = "Informe o código do ERP.";
  else if (data.code.trim() !== editingCode && existingCodes.includes(data.code.trim()))
    errors.code = "Já existe uma unidade com este código.";
  if (!data.acronym.trim()) errors.acronym = "Informe a sigla.";
  if (!data.name.trim()) errors.name = "Informe a razão social.";
  if (!data.unitName.trim()) errors.unitName = "Informe o nome da unidade.";
  const cnpjDigits = (data.cnpj || "").replace(/\D/g, "");
  if (cnpjDigits && cnpjDigits.length !== 14) errors.cnpj = "O CNPJ deve ter 14 dígitos.";
  return errors;
}

export default function CompanyFormModal({
  open,
  company,
  existingCodes,
  onClose,
}: CompanyFormModalProps) {
  const { toast } = useToast();
  const saveCompany = useSaveCompany();
  const [data, setData] = useState<CompanyFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setData(
      company
        ? {
            code: company.code,
            name: company.name,
            acronym: company.acronym,
            unitName: company.unitName,
            type: company.type,
            cnpj: company.cnpj || "",
            active: company.active,
          }
        : EMPTY_FORM,
    );
  }, [open, company]);

  const set = <K extends keyof CompanyFormData>(key: K, value: CompanyFormData[K]) => {
    setData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(data, existingCodes, company?.code);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      await saveCompany.mutateAsync({
        id: company?.id,
        data: {
          ...data,
          code: data.code.trim(),
          acronym: data.acronym.trim().toUpperCase(),
          name: data.name.trim(),
          unitName: data.unitName.trim(),
        },
      });
      toast({
        variant: "success",
        title: company ? "Unidade atualizada" : "Unidade cadastrada",
        message: `${data.name.trim()} foi salva com sucesso.`,
      });
      onClose();
    } catch (err) {
      toast({
        variant: "error",
        title: "Não foi possível salvar a unidade",
        message: getErrorMessage(err),
      });
    }
  };

  const field = (
    key: "code" | "acronym" | "name" | "unitName" | "cnpj",
    label: string,
    placeholder: string,
    required = true,
    transform?: (v: string) => string,
  ) => (
    <div className={form.group}>
      <label className={form.label} htmlFor={`company-${key}`}>
        {label} {required && <span className={form.required}>*</span>}
      </label>
      <input
        id={`company-${key}`}
        className={`${form.input} ${errors[key] ? form.inputError : ""}`}
        value={(data[key] as string) ?? ""}
        placeholder={placeholder}
        aria-invalid={!!errors[key]}
        onChange={(e) => set(key, transform ? transform(e.target.value) : e.target.value)}
      />
      {errors[key] && <p className={form.error}>{errors[key]}</p>}
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saveCompany.isPending}
      icon="building-07"
      title={company ? "Editar unidade" : "Nova unidade"}
      description={
        company
          ? `Atualize os dados de ${company.name}.`
          : "Cadastre uma matriz ou filial para usar em solicitações, pedidos e alçadas."
      }
      onSubmit={handleSubmit}
      footer={
        <>
          <Button
            variant="secondary"
            type="button"
            onClick={onClose}
            disabled={saveCompany.isPending}
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            type="submit"
            loading={saveCompany.isPending}
            loadingText="Salvando..."
          >
            <Icon name="check" size={16} />
            {company ? "Salvar alterações" : "Cadastrar unidade"}
          </Button>
        </>
      }
    >
      <div className={form.row}>
        {field("code", "Código no ERP", "Ex: 2313")}
        {field("acronym", "Sigla", "Ex: BRD", true, (v) => v.toUpperCase())}
      </div>
      {field("name", "Razão social", "Ex: VB AGRO LTDA")}
      {field("unitName", "Nome da unidade", "Ex: Fazenda Nova Lacerda")}
      <div className={form.row}>
        <div className={form.group}>
          <span className={form.label}>Tipo</span>
          <Select
            options={[
              { label: "Matriz", value: "Matriz", icon: "building-07" },
              { label: "Filial", value: "Filial", icon: "building-01" },
            ]}
            value={data.type}
            onChange={(value) => set("type", value as "Matriz" | "Filial")}
            searchable={false}
          />
        </div>
        {field("cnpj", "CNPJ", "00.000.000/0000-00", false, maskCnpj)}
      </div>
      <label className={form.switchRow}>
        <input
          type="checkbox"
          checked={data.active}
          onChange={(e) => set("active", e.target.checked)}
        />
        <span className={form.switchText}>
          <strong>Unidade ativa</strong>
          <span>Unidades inativas não aparecem em novas solicitações e pedidos.</span>
        </span>
      </label>
    </Modal>
  );
}
