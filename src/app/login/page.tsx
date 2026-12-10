"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon, Button } from "@/components/ui";
import { describeOidcError, startVnmbLogin } from "@/lib/auth/oidc";
import { logError } from "@/lib/utils/error";
import LoginShell from "./LoginShell";
import styles from "./login.module.css";

function LoginContent() {
  const params = useSearchParams();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [error, setError] = useState(() => {
    if (params.get("error")) return describeOidcError(params.get("error")!);
    if (params.get("reason") === "session_expired") return describeOidcError("login_required");
    return "";
  });

  const handleLogin = async () => {
    setError("");
    setIsRedirecting(true);
    try {
      await startVnmbLogin({ redirect: params.get("redirect") });
    } catch (err) {
      logError("login/startVnmbLogin", err);
      setIsRedirecting(false);
      setError(describeOidcError("server_error"));
    }
  };

  return (
    <LoginShell>
      <h2 className={styles.cardTitle}>Bem-vindo de volta!</h2>
      <p className={styles.cardSub}>Use sua conta VNMB para acessar o Compra+.</p>

      <Button
        type="button"
        variant="primary"
        className={styles.submit}
        onClick={handleLogin}
        loading={isRedirecting}
        loadingText="Abrindo o login..."
      >
        Entrar com VNMB
      </Button>

      {error && <div className={styles.errorMessage}>{error}</div>}

      <p className={styles.hint}>
        <Icon name="shield-tick" size={14} />A mesma conta dos outros sistemas VNMB. Senha e
        reconhecimento facial ficam na próxima tela.
      </p>
    </LoginShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
