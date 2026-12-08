"use client";

import React from "react";
import { Icon } from "@/components/ui";
import styles from "./AdminForm.module.css";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div className={styles.segmented} role="radiogroup" aria-label={ariaLabel}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          className={`${styles.segment} ${value === opt.value ? styles.segmentActive : ""}`}
          onClick={() => value !== opt.value && onChange(opt.value)}
        >
          {opt.icon && <Icon name={opt.icon} size={15} />}
          {opt.label}
        </button>
      ))}
    </div>
  );
}
