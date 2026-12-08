"use client";

import React, { useState } from "react";
import { Button, Icon, KpiCard, Tabs } from "@/components/ui";
import { useApprovalWorkflow } from "../hooks/useApprovalWorkflow";
import { useApprovers, useCompanies } from "../hooks/useAdminData";
import ApprovalWorkflowTab from "./ApprovalWorkflowTab";
import CompaniesTab from "./CompaniesTab";
import GovernanceTab from "./GovernanceTab";
import styles from "./AdminPage.module.css";

type AdminTab = "alcadas" | "empresas" | "governanca";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("alcadas");
  const [companyFormOpen, setCompanyFormOpen] = useState(false);
  const [rangeFormRequest, setRangeFormRequest] = useState(0);

  const companiesQuery = useCompanies();
  const approversQuery = useApprovers();
  const companies = companiesQuery.data ?? [];
  const approvers = approversQuery.data ?? [];
  const workflow = useApprovalWorkflow(companies);

  const activeCompanies = companies.filter((c) => c.active).length;
  const errorCount = workflow.issues.filter((i) => i.severity === "error").length;
  const warningCount = workflow.issues.filter((i) => i.severity === "warning").length;
  const kpiLoading = companiesQuery.isLoading || workflow.loading;

  const tabs = [
    { id: "alcadas", label: "Alçadas de aprovação" },
    { id: "empresas", label: "Empresas e filiais", count: companies.length || undefined },
    { id: "governanca", label: "Perfis e acessos" },
  ];

  return (
    <div className={styles.pageContainer}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Administração</h1>
          <p>
            Configure quem aprova cada compra, as empresas da plataforma e os acessos por perfil.
          </p>
        </div>
        <div className={styles.headerActions}>
          {activeTab === "alcadas" && companies.length > 0 && (
            <Button variant="primary" onClick={() => setRangeFormRequest((n) => n + 1)}>
              <Icon name="plus" size={16} />
              Nova faixa
            </Button>
          )}
          {activeTab === "empresas" && (
            <Button variant="primary" onClick={() => setCompanyFormOpen(true)}>
              <Icon name="plus" size={16} />
              Nova unidade
            </Button>
          )}
        </div>
      </div>

      <div className={styles.kpiGrid}>
        <KpiCard
          title="Unidades ativas"
          value={`${activeCompanies}/${companies.length}`}
          icon="building-07"
          description="Matrizes e filiais"
          loading={kpiLoading}
          onClick={() => setActiveTab("empresas")}
        />
        <KpiCard
          title="Faixas de alçada"
          value={String(workflow.ranges.length)}
          icon="tag-01"
          description={
            workflow.flowType === "pedido"
              ? "Pedidos da empresa selecionada"
              : "Solicitações da empresa selecionada"
          }
          loading={kpiLoading}
          onClick={() => setActiveTab("alcadas")}
        />
        <KpiCard
          title="Aprovadores disponíveis"
          value={String(approvers.length)}
          icon="user-check-01"
          description="Usuários do VNMB Identity"
          loading={approversQuery.isLoading}
        />
        <KpiCard
          title="Saúde do fluxo"
          value={
            errorCount > 0
              ? `${errorCount} erro(s)`
              : warningCount > 0
                ? `${warningCount} alerta(s)`
                : "OK"
          }
          icon={
            errorCount > 0 ? "alert-circle" : warningCount > 0 ? "alert-triangle" : "check-circle"
          }
          description="Alçada selecionada"
          loading={kpiLoading}
          onClick={() => setActiveTab("alcadas")}
        />
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={(id) => setActiveTab(id as AdminTab)} />

      {activeTab === "alcadas" && (
        <ApprovalWorkflowTab
          workflow={workflow}
          companies={companies}
          approvers={approvers}
          rangeFormRequest={rangeFormRequest}
        />
      )}
      {activeTab === "empresas" && (
        <CompaniesTab
          companies={companies}
          loading={companiesQuery.isLoading}
          error={companiesQuery.error}
          onRetry={() => companiesQuery.refetch()}
          formOpen={companyFormOpen}
          onOpenForm={() => setCompanyFormOpen(true)}
          onCloseForm={() => setCompanyFormOpen(false)}
        />
      )}
      {activeTab === "governanca" && <GovernanceTab />}
    </div>
  );
}
