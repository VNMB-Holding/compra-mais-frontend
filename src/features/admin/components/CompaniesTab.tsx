"use client";

import React, { useMemo, useState } from "react";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Icon,
  Select,
  TableSkeleton,
  type ColumnDef,
} from "@/components/ui";
import type { CompanyBranchConfig } from "@/lib/api/admin";
import { getErrorMessage } from "@/lib/utils/error";
import styles from "./AdminTabs.module.css";

interface CompaniesTabProps {
  companies: CompanyBranchConfig[];
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

type TypeFilter = "Todos" | "Matriz" | "Filial";
type StatusFilter = "Todos" | "Ativas" | "Inativas";

export default function CompaniesTab({ companies, loading, error, onRetry }: CompaniesTabProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("Todos");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("Todos");

  const hasFilters = !!search || typeFilter !== "Todos" || statusFilter !== "Todos";

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return companies
      .filter((c) => typeFilter === "Todos" || c.type === typeFilter)
      .filter((c) => statusFilter === "Todos" || (statusFilter === "Ativas" ? c.active : !c.active))
      .filter(
        (c) =>
          !term ||
          [c.code, c.name, c.acronym, c.unitName, c.cnpj ?? ""].some((v) =>
            v.toLowerCase().includes(term),
          ),
      )
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === "Matriz" ? -1 : 1;
        return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });
      });
  }, [companies, search, typeFilter, statusFilter]);

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("Todos");
    setStatusFilter("Todos");
  };

  const columns: ColumnDef<CompanyBranchConfig>[] = [
    {
      header: "Empresa",
      cell: (c) => (
        <div className={styles.companyCell}>
          <div
            className={`${styles.companyAvatar} ${c.type === "Matriz" ? styles.avatarMatriz : ""}`}
          >
            <Icon name={c.type === "Matriz" ? "building-07" : "building-01"} size={16} />
          </div>
          <div>
            <div className={styles.cellPrimary}>{c.name}</div>
            <div className={styles.cellSecondary}>Código {c.code}</div>
          </div>
        </div>
      ),
    },
    {
      header: "Unidade",
      cell: (c) => (
        <div>
          <div className={styles.cellPrimary}>{c.unitName}</div>
          <div className={styles.cellSecondary}>{c.acronym}</div>
        </div>
      ),
    },
    {
      header: "Tipo",
      width: "110px",
      cell: (c) => <Badge variant={c.type === "Matriz" ? "primary" : "gray"}>{c.type}</Badge>,
    },
    {
      header: "CNPJ",
      width: "170px",
      cell: (c) => <span className={styles.mono}>{c.cnpj || "—"}</span>,
    },
    {
      header: "Status",
      width: "100px",
      cell: (c) => (
        <Badge variant={c.active ? "success" : "gray"}>{c.active ? "Ativa" : "Inativa"}</Badge>
      ),
    },
  ];

  return (
    <>
      <div className={styles.infoCard}>
        <Icon name="info-circle" size={18} />
        <div>
          <strong>Empresas e filiais vêm do VNMB Identity</strong>
          <p>
            Esta lista é só para consulta. Para cadastrar, editar ou desativar uma unidade, altere o
            tenant correspondente no VNMB Identity e ela é atualizada aqui automaticamente.
          </p>
        </div>
      </div>
      <Card noPadding className={styles.listCard}>
        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Icon name="search-md" size={16} />
            <input
              type="text"
              placeholder="Buscar por nome, código, sigla ou CNPJ..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar unidades"
            />
          </div>
          <div className={styles.filters}>
            <Select
              className={styles.filterSelect}
              icon="building-07"
              value={typeFilter}
              searchable={false}
              options={[
                { label: "Todos os tipos", value: "Todos" },
                { label: "Matriz", value: "Matriz" },
                { label: "Filial", value: "Filial" },
              ]}
              onChange={(v) => setTypeFilter(v)}
            />
            <Select
              className={styles.filterSelect}
              icon="filter-lines"
              value={statusFilter}
              searchable={false}
              options={[
                { label: "Todos os status", value: "Todos" },
                { label: "Ativas", value: "Ativas" },
                { label: "Inativas", value: "Inativas" },
              ]}
              onChange={(v) => setStatusFilter(v)}
            />
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : error ? (
          <ErrorState message={getErrorMessage(error)} onRetry={onRetry} />
        ) : filtered.length === 0 ? (
          <EmptyState
            illustration={hasFilters ? "no-search" : "box-empty"}
            title={hasFilters ? "Nenhuma unidade encontrada" : "Nenhuma unidade cadastrada"}
            description={
              hasFilters
                ? "Tente alterar a busca ou os filtros."
                : "Cadastre a primeira matriz ou filial para começar a configurar as alçadas."
            }
            action={
              hasFilters
                ? {
                    label: "Limpar filtros",
                    variant: "secondary",
                    onClick: clearFilters,
                  }
                : undefined
            }
          />
        ) : (
          <>
            <DataTable data={filtered} columns={columns} />
            <div className={styles.tableFooter}>
              <span>
                Mostrando {filtered.length} de {companies.length} unidades
              </span>
              {hasFilters && (
                <Button variant="secondary" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              )}
            </div>
          </>
        )}
      </Card>
    </>
  );
}
