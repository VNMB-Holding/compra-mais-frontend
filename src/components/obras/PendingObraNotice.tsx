import React from "react";
import { Icon } from "@/components/ui";
import styles from "./ObraFields.module.css";

/** Aviso exibido quando a compra é vinculada a uma obra que ainda aguarda aprovação. */
export default function PendingObraNotice() {
  return (
    <div className={styles.pendingNotice} role="status">
      <Icon name="clock" size={16} />
      <span>
        Esta obra ainda está em aprovação. A solicitação de compra fica registrada e é enviada para
        aprovação automaticamente assim que a obra for aprovada.
      </span>
    </div>
  );
}
