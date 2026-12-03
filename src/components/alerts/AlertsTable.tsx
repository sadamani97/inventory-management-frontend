import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import styles from "@/styles/pages/alerts.module.css";
import Pagination from "@/components/ui/Pagination";
import { AlertItem } from "@/lib/dashboardApi";
import { FiSearch, FiChevronDown, FiChevronUp, FiMoreVertical } from "react-icons/fi";

export interface AlertsTableProps {
  data: AlertItem[];
  loading: boolean;
  totalItems: number;
  currentPage: number;
  pageSize: number;
  searchTerm: string;
  onSearchChange: (search: string) => void;
  severityFilter: string;
  onSeverityChange: (severity: string) => void;
  alertTypeFilter: string;
  onAlertTypeChange: (type: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onViewDetails?: (item: AlertItem) => void;
}

const SEVERITY_OPTIONS = [
  { label: "All Severity", value: "All" },
  { label: "Critical", value: "Critical" },
  { label: "High", value: "High" },
  { label: "Medium", value: "Medium" },
  { label: "Low", value: "Low" },
];

const ALERT_TYPE_OPTIONS = [
  { label: "All Alerts", value: "All" },
  { label: "Out of Stock", value: "Out of Stock" },
  { label: "Vendor Delayed", value: "Vendor Delayed" },
  { label: "Low Stock", value: "Low Stock" },
  { label: "Item Expiring", value: "Item Expiring" },
  { label: "Shipment Delay", value: "Shipment Delay" },
  { label: "Invoice Overdue", value: "Invoice Overdue" },
  { label: "Product Add", value: "Product Add" },
  { label: "Sales", value: "Sales" },
  { label: "Vendor Delivery", value: "Vendor Delivery" },
  { label: "Purchase Order Created", value: "Purchase Order Created" },
];

export function formatAlertType(alertType?: string, title?: string): string {
  const source = alertType || title || "Alert";
  const lower = source.toLowerCase().replace(/_/g, " ");

  if (lower.includes("out of stock")) return "Out of Stock";
  if (lower.includes("vendor delay") || lower.includes("vendor delayed")) return "Vendor Delayed";
  if (lower.includes("shipment delay")) return "Shipment Delay";
  if (lower.includes("low stock")) return "Low Stock";
  if (lower.includes("item expiring") || lower.includes("expiring")) return "Item Expiring";
  if (lower.includes("invoice overdue") || lower.includes("payment overdue") || lower.includes("payment reminder")) {
    return "Invoice Overdue";
  }
  if (lower.includes("product add") || lower.includes("product_add")) return "Product Add";
  if (lower.includes("purchase order") || lower.includes("purchase_order")) return "Purchase Order Created";
  if (lower.includes("vendor delivery") || lower.includes("delivery")) return "Vendor Delivery";
  if (lower.includes("sales") || lower.includes("sale")) return "Sales";

  return source
    .replace(/_/g, " ")
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function formatRefId(item: AlertItem): string {
  if (item.referenceId) return String(item.referenceId);
  if (item.refId) return String(item.refId);
  if (item.productId) return `SKU-${item.productId}`;
  if (item.id) return `ALT-${item.id}`;
  return "—";
}

export function formatTimeLabel(value?: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default function AlertsTable({
  data,
  loading,
  totalItems,
  currentPage,
  pageSize,
  searchTerm,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  alertTypeFilter,
  onAlertTypeChange,
  onPageChange,
  onPageSizeChange,
  onViewDetails,
}: AlertsTableProps) {
  const router = useRouter();
  const [openDropdown, setOpenDropdown] = useState<"severity" | "type" | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setOpenDropdown(null);
      }
      const element = e.target as HTMLElement;
      if (!element.closest(`.${styles.actionCellWrap}`)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleViewDetails = (item: AlertItem) => {
    setOpenMenuId(null);
    if (onViewDetails) {
      onViewDetails(item);
    } else {
      router.push(`/alerts/${item.id}`);
    }
  };

  const getSeverityClass = (severity?: string) => {
    const s = (severity || "").toLowerCase();
    if (s === "critical") return styles.severity_critical;
    if (s === "high") return styles.severity_high;
    if (s === "low") return styles.severity_low;
    return styles.severity_medium;
  };

  return (
    <div className={styles.tablePanel}>
      <div className={styles.tableTopBar}>
        <h2 className={styles.tableTitle}>All Alerts</h2>

        <div className={styles.tableControlsRow}>
          {/* Left search input with right-positioned magnifying glass icon */}
          <div className={styles.searchBox}>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by Alerts"
              className={styles.searchInput}
            />
            <FiSearch className={styles.searchIcon} />
          </div>

          {/* Right filters */}
          <div className={styles.filterGroup} ref={dropdownRef}>
            {/* Severity Filter Dropdown */}
            <div className={styles.dropdownContainer}>
              <button
                type="button"
                className={`${styles.filterPillBtn} ${openDropdown === "severity" ? styles.filterPillActive : ""}`}
                onClick={() => setOpenDropdown(openDropdown === "severity" ? null : "severity")}
              >
                <span>{severityFilter && severityFilter !== "All" ? severityFilter : "Severity"}</span>
                {openDropdown === "severity" ? (
                  <FiChevronUp className={styles.filterChevron} />
                ) : (
                  <FiChevronDown className={styles.filterChevron} />
                )}
              </button>

              {openDropdown === "severity" && (
                <div className={styles.filterDropdownMenu}>
                  {SEVERITY_OPTIONS.map((opt) => {
                    const isSelected = (severityFilter || "All") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`${styles.filterDropdownItem} ${isSelected ? styles.filterDropdownItemActive : ""}`}
                        onClick={() => {
                          onSeverityChange(opt.value);
                          setOpenDropdown(null);
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Alert Type Filter Dropdown */}
            <div className={styles.dropdownContainer}>
              <button
                type="button"
                className={`${styles.filterPillBtn} ${openDropdown === "type" ? styles.filterPillActive : ""}`}
                onClick={() => setOpenDropdown(openDropdown === "type" ? null : "type")}
              >
                <span>{alertTypeFilter && alertTypeFilter !== "All" ? alertTypeFilter : "All Alerts"}</span>
                {openDropdown === "type" ? (
                  <FiChevronUp className={styles.filterChevron} />
                ) : (
                  <FiChevronDown className={styles.filterChevron} />
                )}
              </button>

              {openDropdown === "type" && (
                <div className={styles.filterDropdownMenu}>
                  {ALERT_TYPE_OPTIONS.map((opt) => {
                    const isSelected = (alertTypeFilter || "All") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`${styles.filterDropdownItem} ${isSelected ? styles.filterDropdownItemActive : ""}`}
                        onClick={() => {
                          onAlertTypeChange(opt.value);
                          setOpenDropdown(null);
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className={styles.tableLoadingWrap}>
          {[...Array(6)].map((_, idx) => (
            <div key={idx} className={styles.tableSkeletonRow} />
          ))}
        </div>
      ) : (
        <>
          <div className={styles.tableScrollWrap}>
            <table className={styles.alertsTable}>
              <thead>
                <tr className={styles.tableHeaderRow}>
                  <th className={styles.thAlertType}>Alert type</th>
                  <th className={styles.thRefId}>Ref ID</th>
                  <th className={styles.thDescription}>Description</th>
                  <th className={styles.thSeverity}>Severity</th>
                  <th className={styles.thTime}>Time</th>
                  <th className={styles.thAction}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.length > 0 ? (
                  data.map((item, index) => {
                    const alertType = formatAlertType(item.alertType, item.type);
                    const refId = formatRefId(item);
                    const description = item.description || item.message || item.productName || "—";
                    const tooltipText = item.description || item.message || item.productName || "No details";
                    const severity = item.severity || "Medium";
                    const timeLabel = formatTimeLabel(item.createdAt);

                    return (
                      <tr key={`${item.id ?? index}`} className={styles.tableRow}>
                        <td className={styles.cellAlertType}>{alertType}</td>
                        <td className={styles.cellRefId}>{refId}</td>
                        <td className={styles.cellDescription}>
                          <div className={styles.descriptionWrapper}>
                            <span className={styles.descriptionText}>{description}</span>
                            <div className={styles.hoverTooltip} role="tooltip">
                              <span className={styles.tooltipContent}>{tooltipText}</span>
                              <div className={styles.tooltipArrow} />
                            </div>
                          </div>
                        </td>
                        <td className={styles.cellSeverity}>
                          <span className={`${styles.severityIndicator} ${getSeverityClass(severity)}`}>
                            {severity}
                          </span>
                        </td>
                        <td className={styles.cellTime}>{timeLabel}</td>
                        <td className={styles.cellAction}>
                          <div className={styles.actionCellWrap}>
                            <button
                              type="button"
                              className={styles.actionBtn}
                              aria-label="Alert actions"
                              onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                            >
                              <FiMoreVertical size={16} />
                            </button>

                            {openMenuId === item.id && (
                              <div className={styles.actionMenu}>
                                <button type="button" onClick={() => handleViewDetails(item)}>
                                  View Details
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className={styles.emptyStateRow}>
                      No alerts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            pageSizeOptions={[5, 10, 15, 20]}
          />
        </>
      )}
    </div>
  );
}
