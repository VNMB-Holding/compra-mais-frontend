import React from "react";
import styles from "./login.module.css";

/** Moldura das telas de login (imagem à esquerda, cartão à direita). */
export default function LoginShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.container}>
      <div className={styles.left} />

      <div className={styles.right}>
        <div className={styles.logoWrapper}>
          <img src="/images/logo-compra-mais.svg" alt="Compra+" className={styles.logoImg} />
        </div>
        <div className={styles.card}>{children}</div>
      </div>
    </div>
  );
}
