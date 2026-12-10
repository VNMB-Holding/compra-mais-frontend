"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, Loading } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { completeVnmbLogin, describeOidcError, OidcLoginError } from "@/lib/auth/oidc";
import { logError } from "@/lib/utils/error";
import LoginShell from "../LoginShell";
import styles from "../login.module.css";

/** Retorno do "Entrar com VNMB": troca o código pelos tokens e abre o Compra+. */
function CallbackContent() {
  const params = useSearchParams();
  const { completeVnmbLogin: finishLogin } = useAuth();
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    (async () => {
      try {
        const { loginData, redirect } = await completeVnmbLogin(
          new URLSearchParams(params.toString()),
        );
        await finishLogin(loginData);
        window.location.replace(redirect);
      } catch (err) {
        logError("login/callback", err);
        setError(err instanceof OidcLoginError ? err.message : describeOidcError("server_error"));
      }
    })();
  }, [params, finishLogin]);

  if (!error) return <Loading message="Entrando no Compra+..." />;

  return (
    <LoginShell>
      <h2 className={styles.cardTitle}>Não foi possível entrar</h2>
      <p className={styles.cardSub}>{error}</p>
      <Button
        type="button"
        variant="primary"
        className={styles.submit}
        onClick={() => window.location.replace("/login")}
      >
        Tentar novamente
      </Button>
    </LoginShell>
  );
}

export default function LoginCallbackPage() {
  return (
    <Suspense fallback={<Loading message="Entrando no Compra+..." />}>
      <CallbackContent />
    </Suspense>
  );
}
