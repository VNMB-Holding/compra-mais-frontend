"use client";

import React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button, Icon } from "@/components/ui";
import styles from "./error.module.css";

export default function NotFoundPage() {
  const router = useRouter();

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.illustrationWrap}>
          <Image
            src="/illustrations/not-found.svg"
            alt="Página não encontrada"
            width={168}
            height={168}
            className={styles.illustration}
            priority
          />
        </div>

        <span className={styles.codePill}>Erro 404</span>

        <h1 className={styles.title}>Página não encontrada</h1>
        <p className={styles.description}>
          O endereço acessado não existe, foi movido ou está temporariamente indisponível.
        </p>

        <div className={styles.actions}>
          <Button variant="primary" onClick={() => router.push("/dashboard")}>
            <Icon name="grid-01" size={16} />
            Voltar ao Dashboard
          </Button>
          <Button variant="secondary" onClick={() => router.back()}>
            <Icon name="arrow-left" size={16} />
            Página anterior
          </Button>
        </div>
      </div>
    </div>
  );
}
