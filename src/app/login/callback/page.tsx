"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, Loading } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  clearLoginRetry,
  completeVnmbLogin,
  describeOidcError,
  OidcLoginError,
  retryLoginOnce,
  startVnmbLogin,
} from "@/lib/auth/oidc";
import { logError } from "@/lib/utils/error";
import LoginShell from "../LoginShell";
import styles from "../login.module.css";

const LOADING_MESSAGE = "Entrando no Compra+...";

/** Retorno do "Entrar com VNMB": troca o código pelos tokens e abre o Compra+. */
function CallbackContent() {
  const params = useSearchParams();
  const { completeVnmbLogin: finishLogin } = useAuth();
  const [failure, setFailure] = useState<{ message: string; redirect: string } | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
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
        clearLoginRetry();
        window.location.replace(redirect);
      } catch (err) {
        logError("login/callback", err);
        const oidcError = err instanceof OidcLoginError ? err : null;
        if (oidcError?.code === "aborted") {
          window.location.replace("/login");
          return;
        }
        // Falha técnica: volta sozinho uma vez para a tela do Identity.
        if (retryLoginOnce(oidcError)) return;
        clearLoginRetry();
        setFailure({
          message: oidcError?.message ?? describeOidcError("server_error"),
          redirect: oidcError?.redirect ?? "/dashboard",
        });
      }
    })();
  }, [params, finishLogin]);

  if (!failure) return <Loading message={LOADING_MESSAGE} />;

  const tryAgain = async () => {
    setIsRetrying(true);
    try {
      await startVnmbLogin({ redirect: failure.redirect });
    } catch (err) {
      logError("login/callback/retry", err);
      setIsRetrying(false);
    }
  };

  return (
    <LoginShell>
      <h2 className={styles.cardTitle}>Não foi possível entrar</h2>
      <p className={styles.cardSub}>{failure.message}</p>
      <Button
        type="button"
        variant="primary"
        className={styles.submit}
        onClick={tryAgain}
        loading={isRetrying}
        loadingText="Abrindo o login..."
      >
        Voltar para o login VNMB
      </Button>
    </LoginShell>
  );
}

export default function LoginCallbackPage() {
  return (
    <Suspense fallback={<Loading message={LOADING_MESSAGE} />}>
      <CallbackContent />
    </Suspense>
  );
}
