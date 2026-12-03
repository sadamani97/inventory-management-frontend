import React from "react";
import { FiX, FiBell } from "react-icons/fi";
import styles from "./AlertDetailsModal.module.css";
import { AlertItem } from "@/lib/dashboardApi";
import { formatAlertType, formatRefId, formatTimeLabel } from "./AlertsTable";

export interface AlertDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  alert: AlertItem | null;
}

export default function AlertDetailsModal({
  isOpen,
  onClose,
  alert,
}: AlertDetailsModalProps) {
  if (!isOpen || !alert) return null;

  const typeName = formatAlertType(alert.alertType, alert.type);
  const refId = formatRefId(alert);
  const severity = alert.severity || "Medium";
  const exactTime = formatTimeLabel(alert.createdAt);
  const exactDate = alert.createdAt
    ? new Date(alert.createdAt).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "—";

  const getSeverityClass = (sev: string) => {
    const s = sev.toLowerCase();
    if (s === "critical") return styles.severityCritical;
    if (s === "high") return styles.severityHigh;
    return styles.severityMedium;
  };

  const getStatusClass = (st?: string) => {
    const s = (st || "").toLowerCase();
    if (s === "resolved" || s === "completed" || s === "delivered") return styles.statusResolved;
    if (s === "pending" || s === "delayed") return styles.statusPending;
    return styles.statusActive;
  };

  return (
    <div className={styles.overlay} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Alert Details</h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.topInfo}>
          <div className={styles.alertHeadLeft}>
            <div className={styles.iconBox}>
              <FiBell size={22} />
            </div>
            <div>
              <div className={styles.alertTitleRow}>
                <span className={styles.alertHeading}>{typeName}</span>
                <span className={`${styles.statusBadge} ${getStatusClass(alert.status)}`}>
                  {alert.status || "Active"}
                </span>
              </div>
              <div className={styles.alertSubhead}>Ref: {refId}</div>
            </div>
          </div>
        </div>

        <div className={styles.detailsGrid}>
          <div className={styles.detailItem}>
            <span className={styles.label}>Alert Type</span>
            <span className={styles.value}>{typeName}</span>
          </div>

          <div className={styles.detailItem}>
            <span className={styles.label}>Severity</span>
            <span className={`${styles.severityPill} ${getSeverityClass(severity)}`}>
              {severity}
            </span>
          </div>

          <div className={styles.detailItem}>
            <span className={styles.label}>Created Time</span>
            <span className={styles.value}>{exactTime}</span>
          </div>

          <div className={styles.detailItem}>
            <span className={styles.label}>Created Date</span>
            <span className={styles.value}>{exactDate}</span>
          </div>

          <div className={styles.detailItemFull}>
            <span className={styles.label}>Related Item</span>
            <span className={styles.value}>
              {alert.relatedItem || alert.productName || refId}
            </span>
          </div>

          <div className={styles.detailItemFull}>
            <span className={styles.label}>Description</span>
            <div className={styles.descBox}>
              {alert.description || alert.message || "No additional description available."}
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <button type="button" className={styles.okBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
