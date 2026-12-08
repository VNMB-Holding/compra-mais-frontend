"use client";

import React from "react";
import { Card, Icon } from "@/components/ui";
import { AREA_DEFINITIONS, ROLE_DEFINITIONS, canAccessArea } from "../constants/governance";
import styles from "./AdminTabs.module.css";

export default function GovernanceTab() {
  return (
    <div className={styles.governance}>
      <Card noPadding className={styles.listCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h3>Acesso por perfil</h3>
            <p>Áreas do sistema que cada perfil pode abrir. Os perfis vêm do VNMB Identity.</p>
          </div>
        </div>
        <div className={styles.matrixWrapper}>
          <table className={styles.matrix}>
            <thead>
              <tr>
                <th scope="col">Perfil</th>
                {AREA_DEFINITIONS.map((a) => (
                  <th key={a.key} scope="col" className={styles.matrixCenter}>
                    {a.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROLE_DEFINITIONS.map((r) => (
                <tr key={r.role}>
                  <th scope="row">
                    <div className={styles.roleCell}>
                      <span className={styles.roleIcon}>
                        <Icon name={r.icon} size={16} />
                      </span>
                      <span>
                        <span className={styles.cellPrimary}>{r.label}</span>
                        <span className={styles.cellSecondary}>{r.description}</span>
                      </span>
                    </div>
                  </th>
                  {AREA_DEFINITIONS.map((a) => {
                    const allowed = canAccessArea(r.role, a.key);
                    return (
                      <td key={a.key} className={styles.matrixCenter}>
                        <span
                          className={`${styles.accessMark} ${allowed ? styles.accessYes : styles.accessNo}`}
                          aria-label={allowed ? "Tem acesso" : "Sem acesso"}
                          title={allowed ? "Tem acesso" : "Sem acesso"}
                        >
                          <Icon name={allowed ? "check" : "x-close"} size={12} />
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className={styles.infoCard}>
        <Icon name="info-circle" size={18} />
        <div>
          <strong>Quem aprova é definido nas alçadas</strong>
          <p>
            A aprovação de solicitações e pedidos não depende do perfil: cada nível de cada faixa
            aponta para uma pessoa específica. Para mudar quem aprova, use a aba Alçadas de
            aprovação. Perfis e usuários são gerenciados no VNMB Identity.
          </p>
        </div>
      </div>
    </div>
  );
}
