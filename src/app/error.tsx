"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button, Icon } from "@/components/ui";
import styles from "./error.module.css";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const text = `Erro: ${error.message}\nDigest: ${error.digest || "N/A"}\nStack: ${error.stack || "N/A"}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.illustrationWrap}>
          <Image
            src="/illustrations/server-error.svg"
            alt="Erro ao carregar página"
            width={168}
            height={168}
            className={styles.illustration}
            priority
          />
        </div>

        <h1 className={styles.title}>Não foi possível carregar esta página</h1>
        <p className={styles.description}>
          Ocorreu um erro inesperado ao exibir este conteúdo. Você pode tentar novamente ou voltar
          para o início.
        </p>

        <div className={styles.actions}>
          <Button variant="primary" onClick={() => reset()}>
            <Icon name="refresh-ccw-01" size={16} />
            Tentar novamente
          </Button>
          <Button variant="secondary" onClick={() => router.push("/dashboard")}>
            <Icon name="grid-01" size={16} />
            Voltar ao Dashboard
          </Button>
        </div>

        <div className={styles.diagnosticsSection}>
          <button
            type="button"
            className={styles.diagnosticsToggle}
            onClick={() => setShowDetails((prev) => !prev)}
          >
            <span>{showDetails ? "Ocultar detalhes técnicos" : "Ver detalhes técnicos"}</span>
            <Icon name={showDetails ? "chevron-up" : "chevron-down"} size={14} />
          </button>

          {showDetails && (
            <div className={styles.errorDetailsContainer}>
              <div className={styles.errorDetailsHeader}>
                <span>Diagnóstico do erro</span>
                <button type="button" className={styles.copyBtn} onClick={handleCopy}>
                  <Icon name={copied ? "check" : "copy-01"} size={13} />
                  {copied ? "Copiado" : "Copiar"}
                </button>
              </div>
              <pre className={styles.errorDetails}>
                {error.message || "Erro desconhecido"}
                {error.digest ? `\nDigest: ${error.digest}` : ""}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
