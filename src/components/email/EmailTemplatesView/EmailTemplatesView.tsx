"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import clsx from "clsx";
import {
  RiArrowLeftLine,
  RiCheckLine,
  RiFileCopyLine,
  RiSendPlaneLine,
} from "@remixicon/react";
import { Button } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import {
  buildStandardEmailHtml,
  buildWelcomeEmailHtml,
  buildWelcomeEmailSubject,
  DEFAULT_WELCOME_EMAIL_DATA,
  EMAIL_TEMPLATES_META,
  type EmailBadgeTone,
  type EmailTemplateType,
  getStandardEmailViewModel,
  WELCOME_ROLE_CAPABILITIES,
  type WelcomeEmailData,
} from "@/lib/emailTemplates";
import type { UserRole } from "@/types/auth";
import styles from "./EmailTemplatesView.module.css";

const ROLE_ORDER: UserRole[] = [
  "admin",
  "diretor",
  "gerente",
  "procurist",
  "solicitante",
];

function getBadgeClass(tone: EmailBadgeTone): string {
  if (tone === "success") return styles.badgeSuccess;
  if (tone === "warning") return styles.badgeWarning;
  if (tone === "danger") return styles.badgeDanger;
  return "";
}

export function EmailTemplatesView() {
  const { toast } = useToast();
  const [activeType, setActiveType] = useState<EmailTemplateType>("welcome");
  const [welcomeData, setWelcomeData] = useState<WelcomeEmailData>(
    DEFAULT_WELCOME_EMAIL_DATA,
  );
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);

  const isWelcome = activeType === "welcome";
  const welcomeProfile =
    WELCOME_ROLE_CAPABILITIES[welcomeData.role] ??
    WELCOME_ROLE_CAPABILITIES.solicitante;
  const standardModel = isWelcome
    ? null
    : getStandardEmailViewModel(activeType);

  const currentSubject = isWelcome
    ? buildWelcomeEmailSubject(welcomeData)
    : standardModel!.subject;

  const handleCopyHtml = async () => {
    try {
      const html = isWelcome
        ? buildWelcomeEmailHtml(welcomeData)
        : buildStandardEmailHtml(activeType);
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast({
        variant: "success",
        title: "HTML copiado",
        message: "O código HTML do template foi copiado para a área de transferência.",
      });
    } catch {
      toast({
        variant: "error",
        title: "Erro ao copiar",
        message: "Não foi possível copiar o HTML.",
      });
    }
  };

  const handleSendEmail = async () => {
    const email = welcomeData.email.trim();
    const recipientName = welcomeData.recipientName.trim();
    const temporaryPassword = welcomeData.temporaryPassword.trim();

    if (!recipientName || !email || !temporaryPassword) {
      toast({
        variant: "error",
        title: "Campos obrigatórios",
        message: "Preencha Nome, E-mail e Senha antes de enviar.",
      });
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/email-templates/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(welcomeData),
      });

      const result = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        to?: string;
      };

      if (!response.ok) {
        toast({
          variant: "error",
          title: "Não foi possível enviar",
          message: result.error || "Erro ao disparar o e-mail.",
        });
        return;
      }

      toast({
        variant: "success",
        title: "E-mail enviado",
        message: `Acesso enviado com sucesso para ${result.to || email}.`,
      });
    } catch {
      toast({
        variant: "error",
        title: "Erro de conexão",
        message: "Não foi possível conectar ao servidor para enviar o e-mail.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/dashboard" className={styles.backLink}>
          <RiArrowLeftLine size={15} />
          <span>Voltar</span>
        </Link>

        <span className={styles.topbarTitle}>
          Templates de E-mail • Compra+
        </span>

        <div className={styles.topbarActions}>
          <Button
            variant="secondary"
            className={styles.copyBtn}
            onClick={handleCopyHtml}
          >
            {copied ? <RiCheckLine size={14} /> : <RiFileCopyLine size={14} />}
            <span>{copied ? "Copiado" : "Copiar HTML"}</span>
          </Button>
          {isWelcome && (
            <Button
              variant="primary"
              className={styles.sendBtn}
              loading={sending}
              loadingText="Enviando..."
              onClick={handleSendEmail}
            >
              <RiSendPlaneLine size={14} />
              <span>Enviar E-mail</span>
            </Button>
          )}
        </div>
      </header>

      <div className={styles.templateSwitcherWrap}>
        <div
          role="tablist"
          aria-label="Templates de e-mail do Compra+"
          className={styles.templateSwitcher}
        >
          {EMAIL_TEMPLATES_META.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              role="tab"
              aria-selected={activeType === tpl.id}
              title={tpl.description}
              className={styles.templateTab}
              onClick={() => setActiveType(tpl.id)}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      <main className={styles.main}>
        <div className={styles.card}>
          {isWelcome && (
            <div className={styles.welcomeControls}>
              <div className={styles.rolePills} role="group" aria-label="Simular perfil">
                {ROLE_ORDER.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={clsx(
                      styles.rolePill,
                      welcomeData.role === r && styles.rolePillActive,
                    )}
                    onClick={() => setWelcomeData((prev) => ({ ...prev, role: r }))}
                  >
                    {WELCOME_ROLE_CAPABILITIES[r].label}
                  </button>
                ))}
              </div>

              <div className={styles.welcomeInputsGrid}>
                <label className={styles.controlField}>
                  <span>Nome</span>
                  <input
                    type="text"
                    value={welcomeData.recipientName}
                    onChange={(e) =>
                      setWelcomeData((prev) => ({
                        ...prev,
                        recipientName: e.target.value,
                      }))
                    }
                  />
                </label>
                <label className={styles.controlField}>
                  <span>E-mail</span>
                  <input
                    type="email"
                    value={welcomeData.email}
                    onChange={(e) =>
                      setWelcomeData((prev) => ({ ...prev, email: e.target.value }))
                    }
                  />
                </label>
                <label className={styles.controlField}>
                  <span>Senha</span>
                  <input
                    type="text"
                    value={welcomeData.temporaryPassword}
                    onChange={(e) =>
                      setWelcomeData((prev) => ({
                        ...prev,
                        temporaryPassword: e.target.value,
                      }))
                    }
                  />
                </label>
              </div>
            </div>
          )}

          <div className={styles.subjectPreview}>
            <strong>Assunto:</strong> {currentSubject}
          </div>

          <div className={styles.cardHeader}>
            <div className={styles.brandRow}>
              <Image
                src="/images/logo-compra-mais.svg"
                alt="Compra+"
                width={108}
                height={24}
                className={styles.logoCompraMais}
                style={{ width: "auto" }}
                priority
              />
              <span className={styles.brandDivider} aria-hidden="true" />
              <Image
                src="/images/vnmb-logo.svg"
                alt="VNMB"
                width={56}
                height={14}
                className={styles.logoVnmb}
                style={{ width: "auto" }}
                priority
              />
            </div>

            <div className={styles.badgesRow}>
              {isWelcome ? (
                <span className={styles.welcomeBadge}>ACESSO LIBERADO</span>
              ) : (
                <>
                  {standardModel!.codeChip && (
                    <span className={styles.codeChip}>
                      {standardModel!.codeChip}
                    </span>
                  )}
                  <span
                    className={clsx(
                      styles.welcomeBadge,
                      getBadgeClass(standardModel!.badgeTone),
                    )}
                  >
                    {standardModel!.badgeText}
                  </span>
                </>
              )}
            </div>
          </div>

          {isWelcome ? (
            <div className={styles.cardBody}>
              <h1 className={styles.title}>
                Bem-vindo ao Compra+, {welcomeData.recipientName}
              </h1>

              <p className={styles.subtitle}>
                Sua conta na plataforma de gestão de compras e suprimentos foi criada
                com o perfil <strong>{welcomeProfile.label}</strong>.{" "}
                {welcomeProfile.summary}
              </p>

              <div className={styles.enclosedGroup}>
                <div className={clsx(styles.cell, styles.borderBottom)}>
                  <span className={styles.cellLabel}>Perfil de Acesso</span>
                  <span className={styles.welcomeRoleValue}>
                    {welcomeProfile.label}
                  </span>
                </div>
                <div className={clsx(styles.cell, styles.borderBottom)}>
                  <span className={styles.cellLabel}>E-mail de Acesso</span>
                  <span className={styles.cellValue}>{welcomeData.email}</span>
                </div>
                <div className={styles.cell}>
                  <span className={styles.cellLabel}>Senha Provisória</span>
                  <span className={styles.passwordChip}>
                    {welcomeData.temporaryPassword}
                  </span>
                </div>
              </div>

              <div className={styles.enclosedGroup}>
                <div className={styles.cell}>
                  <span className={styles.cellLabel}>
                    O que você pode fazer no Compra+
                  </span>
                  <ul className={styles.permissionsList}>
                    {welcomeProfile.permissions.map((perm) => (
                      <li key={perm}>{perm}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className={styles.footerBlock}>
                <div className={styles.actionsRow}>
                  <Button
                    variant="primary"
                    className={styles.primaryCta}
                    onClick={() =>
                      window.open(
                        welcomeData.platformUrl,
                        "_blank",
                        "noopener,noreferrer",
                      )
                    }
                  >
                    Acessar o Compra+
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.cardBody}>
              <h1 className={styles.title}>{standardModel!.heading}</h1>

              <p className={styles.subtitle}>
                {standardModel!.leadText}{" "}
                {standardModel!.leadHighlight && (
                  <strong>{standardModel!.leadHighlight}</strong>
                )}
              </p>

              <div className={styles.enclosedGroup}>
                {standardModel!.infoRows.map((row, idx) => (
                  <div
                    key={row.label}
                    className={clsx(
                      styles.cell,
                      idx < standardModel!.infoRows.length - 1 &&
                        styles.borderBottom,
                    )}
                  >
                    <span className={styles.cellLabel}>{row.label}</span>
                    {row.monospace ? (
                      <span className={styles.passwordChip}>{row.value}</span>
                    ) : (
                      <span
                        className={
                          row.accent ? styles.welcomeRoleValue : styles.cellValue
                        }
                      >
                        {row.value}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {standardModel!.table && (
                <div className={styles.enclosedGroup}>
                  <div className={clsx(styles.cell, styles.borderBottom)}>
                    <span className={styles.cellLabel}>
                      {standardModel!.table.title}
                    </span>
                  </div>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        {standardModel!.table.headers.map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {standardModel!.table.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {standardModel!.alertBox && (
                <div className={styles.alertBoxDanger}>
                  <div className={styles.alertLabel}>
                    {standardModel!.alertBox.label}
                  </div>
                  <div className={styles.alertText}>
                    {standardModel!.alertBox.text}
                  </div>
                </div>
              )}

              <div className={styles.footerBlock}>
                {standardModel!.ctaLabel && standardModel!.ctaUrl && (
                  <div className={styles.actionsRow}>
                    <Button
                      variant="primary"
                      className={styles.primaryCta}
                      onClick={() =>
                        window.open(
                          standardModel!.ctaUrl,
                          "_blank",
                          "noopener,noreferrer",
                        )
                      }
                    >
                      {standardModel!.ctaLabel}
                    </Button>
                  </div>
                )}
                {standardModel!.footerNote && (
                  <p className={styles.footerNote}>{standardModel!.footerNote}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
