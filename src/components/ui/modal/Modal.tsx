"use client";

import React, { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "../icon/Icon";
import styles from "./Modal.module.css";

export interface ModalProps {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  icon?: string;
  size?: "sm" | "md" | "lg";
  footer?: React.ReactNode;
  onClose: () => void;
  /** When set, the body and footer are wrapped in a <form> with this submit handler. */
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
  /** Prevents closing by Esc/overlay (e.g. while saving). */
  busy?: boolean;
  children: React.ReactNode;
}

export default function Modal({
  open,
  title,
  description,
  icon,
  size = "md",
  footer,
  onClose,
  onSubmit,
  busy = false,
  children,
}: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, busy, onClose]);

  if (!open || !mounted) return null;

  const content = (
    <>
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </>
  );

  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (!busy && e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className={`${styles.card} ${styles[size]}`}>
        <div className={styles.header}>
          <div className={styles.headerMain}>
            {icon && (
              <div className={styles.headerIcon}>
                <Icon name={icon} size={18} />
              </div>
            )}
            <div className={styles.headerTexts}>
              <h2 id={titleId}>{title}</h2>
              {description && <p>{description}</p>}
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={busy}
            aria-label="Fechar"
          >
            <Icon name="x-close" size={18} />
          </button>
        </div>
        {onSubmit ? (
          <form className={styles.form} onSubmit={onSubmit} noValidate>
            {content}
          </form>
        ) : (
          content
        )}
      </div>
    </div>,
    document.body,
  );
}
