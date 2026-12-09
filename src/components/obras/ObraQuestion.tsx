"use client";

import React from "react";
import styles from "./ObraFields.module.css";

interface ObraQuestionProps {
  /** null = ainda não respondido */
  value: boolean | null;
  onChange: (value: boolean) => void;
  error?: string | null;
}

/** Pergunta obrigatória "Esta compra é para uma obra?" usada nos formulários de solicitação. */
export default function ObraQuestion({ value, onChange, error }: ObraQuestionProps) {
  return (
    <div className={styles.group}>
      <span className={styles.label} id="obra-question-label">
        Esta compra é para uma obra? <span className={styles.required}>*</span>
      </span>
      <div className={styles.segmented} role="radiogroup" aria-labelledby="obra-question-label">
        {[
          { label: "Sim", val: true },
          { label: "Não", val: false },
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            role="radio"
            aria-checked={value === opt.val}
            className={value === opt.val ? styles.active : ""}
            onClick={() => onChange(opt.val)}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {value === true && !error && (
        <p className={styles.hint}>Compras de obra precisam estar vinculadas a uma obra cadastrada.</p>
      )}
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
