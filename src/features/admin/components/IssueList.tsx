"use client";

import React from "react";
import { Icon } from "@/components/ui";
import type { RangeIssue } from "../utils/approval-ranges";
import styles from "./ApprovalWorkflow.module.css";

const ICONS = { error: "alert-circle", warning: "alert-triangle", info: "info-circle" } as const;

export default function IssueList({
  issues,
  compact = false,
}: {
  issues: RangeIssue[];
  compact?: boolean;
}) {
  return (
    <ul className={`${styles.issueList} ${compact ? styles.issueListCompact : ""}`}>
      {issues.map((issue, idx) => (
        <li key={idx} className={`${styles.issue} ${styles[`issue_${issue.severity}`]}`}>
          <Icon name={ICONS[issue.severity]} size={14} />
          <span>{issue.message}</span>
        </li>
      ))}
    </ul>
  );
}
