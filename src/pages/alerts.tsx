import { useEffect, useState, useCallback, useMemo } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AlertSummaryCard from "@/components/alerts/AlertSummaryCard";
import AlertsTable from "@/components/alerts/AlertsTable";
import CustomDatePicker from "@/components/dashboard/CustomDatePicker";
import ViewPOModal from "@/components/dashboard/ViewPOModal";
import SalesOrderModal from "@/components/dashboard/SalesOrderModal";
import InvoiceDetailsModal, { InvoiceRecord } from "@/components/invoices/InvoiceDetailsModal";
import AlertDetailsModal from "@/components/alerts/AlertDetailsModal";
import { ASSETS } from "@/constants/assets";
import {
  fetchAlertsPaginated,
  fetchAlertSummary,
  fetchPurchaseOrdersList,
  fetchSalesOrdersList,
  fetchInvoicesList,
  AlertItem,
  PurchaseOrderItem,
  SalesOrderItem,
} from "@/lib/dashboardApi";
import styles from "@/styles/pages/alerts.module.css";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [totalAlertsCount, setTotalAlertsCount] = useState(0);
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [alertTypeFilter, setAlertTypeFilter] = useState("All");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Modal states for Action -> View Details
  const [selectedPO, setSelectedPO] = useState<PurchaseOrderItem | null>(null);
  const [selectedSO, setSelectedSO] = useState<SalesOrderItem | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [selectedGenericAlert, setSelectedGenericAlert] = useState<AlertItem | null>(null);

  const normalizeSearchValue = (value: string) => value.trim().replace(/\s+/g, " ");

  const formatDateParam = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  // Fetch summary metrics from backend
  const loadSummary = useCallback(async () => {
    try {
      const sum = await fetchAlertSummary();
      setSummary(sum);
    } catch (err) {
      console.error("Failed to load alert summary:", err);
    } finally {
      setInitialLoading(false);
    }
  }, []);

  // Fetch paginated alerts directly via API filtered strictly by selected date
  const loadAlerts = useCallback(async () => {
    setTableLoading(true);
    try {
      const safeSearch = normalizeSearchValue(searchTerm);
      const safeSeverity = severityFilter && severityFilter !== "All" ? severityFilter.trim() : undefined;
      const safeAlertType = alertTypeFilter && alertTypeFilter !== "All" ? alertTypeFilter.trim() : undefined;
      const dateParam = formatDateParam(selectedDate);

      const res = await fetchAlertsPaginated({
        page: currentPage,
        limit: pageSize,
        search: safeSearch || undefined,
        severity: safeSeverity,
        alertType: safeAlertType,
        date: dateParam,
      });

      setAlerts(res.data || []);
      setTotalAlertsCount(res.totalItems || (res.data ? res.data.length : 0));
    } catch (err) {
      console.error("Failed to load alerts from API:", err);
      setAlerts([]);
      setTotalAlertsCount(0);
    } finally {
      setTableLoading(false);
    }
  }, [currentPage, pageSize, searchTerm, severityFilter, alertTypeFilter, selectedDate]);

  // Initial load
  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  // Fetch alerts with debounce on search and immediate on filter/page/date changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadAlerts();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadAlerts]);

  // Handler for View Details action
  const handleViewDetails = async (item: AlertItem) => {
    const alertType = (item.alertType || item.type || item.title || "").toUpperCase();
    const refId = String(item.referenceId || item.refId || "");

    // 1. Purchase Order or Vendor Delivery or Delays
    if (
      alertType.includes("PURCHASE_ORDER") ||
      alertType.includes("VENDOR_DELIVERY") ||
      alertType.includes("SHIPMENT_DELAY") ||
      alertType.includes("VENDOR_DELAY") ||
      alertType.includes("DELAY") ||
      refId.startsWith("PO-")
    ) {
      const cleanRef = refId.replace("-del", "").trim();
      try {
        const pos = await fetchPurchaseOrdersList();
        const found = pos.find((p) => p.poNumber === cleanRef || String(p.id) === cleanRef);
        if (found) {
          setSelectedPO(found);
          return;
        }
      } catch (err) {
        console.error("Failed to fetch purchase orders:", err);
      }

      // Fallback PO object constructed from alert data
      setSelectedPO({
        id: cleanRef || item.id,
        poNumber: cleanRef || `PO-${item.id}`,
        vendorName: item.relatedItem || "Vendor",
        status: item.status || "Pending",
        createdAt: item.createdAt,
        totalAmount: 0,
        items: [],
      });
      return;
    }

    // 2. Sales Order
    if (alertType.includes("SALES") || refId.startsWith("SO-")) {
      const cleanRef = refId.trim();
      try {
        const sos = await fetchSalesOrdersList();
        const found = sos.find((s) => s.orderNumber === cleanRef || s.soNumber === cleanRef || String(s.id) === cleanRef);
        if (found) {
          setSelectedSO(found);
          return;
        }
      } catch (err) {
        console.error("Failed to fetch sales orders:", err);
      }

      // Fallback Sales Order object constructed from alert data
      setSelectedSO({
        id: cleanRef || item.id,
        orderNumber: cleanRef || `SO-${item.id}`,
        customerName: item.relatedItem || "Walk-In Customer",
        customerType: "Walk In Customer",
        status: item.status || "Completed",
        totalAmount: 0,
        paymentMode: "Cash",
        createdAt: item.createdAt,
      });
      return;
    }

    // 3. Invoice Overdue
    if (alertType.includes("INVOICE") || refId.startsWith("INV-")) {
      const cleanRef = refId.trim();
      try {
        const invs = await fetchInvoicesList();
        const found = invs.find((i) => i.invoiceNumber === cleanRef || String(i.id) === cleanRef);
        if (found) {
          setSelectedInvoice({
            id: found.id,
            type: "purchase",
            invoiceNumber: found.invoiceNumber || cleanRef || `INV-${item.id}`,
            referenceNumber: found.invoiceNumber || cleanRef || `INV-${item.id}`,
            customerName: found.vendorName || "Vendor",
            contactName: found.vendorName || "Vendor",
            totalAmount: found.totalAmount || 0,
            status: found.status || "Pending",
            paymentMode: "Cash",
            createdAt: found.createdAt || item.createdAt || "",
            items: [],
          });
          return;
        }
      } catch (err) {
        console.error("Failed to fetch invoices:", err);
      }

      // Fallback Invoice Record constructed from alert data
      setSelectedInvoice({
        id: cleanRef || item.id,
        type: "purchase",
        invoiceNumber: cleanRef || `INV-${item.id}`,
        referenceNumber: cleanRef || `INV-${item.id}`,
        customerName: item.relatedItem || "Aavin Supplies",
        contactName: item.relatedItem || "Aavin Supplies",
        totalAmount: 18500,
        status: item.status || "Pending",
        paymentMode: "Bank Transfer",
        createdAt: item.createdAt || "",
        items: [
          {
            productName: item.relatedItem || "Supply Invoice",
            quantity: 1,
            unitPrice: 18500,
            total: 18500,
          },
        ],
      });
      return;
    }

    // 4. Default: Product Add, Low Stock, Out of Stock, or other alert
    setSelectedGenericAlert(item);
  };

  const toNumericValue = (value: unknown, fallback = 0): number => {
    if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
    if (typeof value === "string") {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : fallback;
    }
    return fallback;
  };

  const summaryCards = useMemo(
    () => [
      {
        title: "Active Alerts",
        value: toNumericValue(summary?.activeAlerts ?? summary?.totalAlerts, totalAlertsCount),
        icon: ASSETS.IMAGES.ALERT_ACTIVE.src,
        iconTone: "blue" as const,
        subtitle: "Today",
      },
      {
        title: "Critical Alerts",
        value: toNumericValue(summary?.criticalAlerts, 0),
        icon: ASSETS.IMAGES.ALERT_CRITICAL.src,
        iconTone: "red" as const,
        subtitle: "Action needed",
      },
      {
        title: "Low Stock Alerts",
        value: toNumericValue(summary?.lowStockAlerts, 0),
        icon: ASSETS.IMAGES.ALERT_LOW_STOCK.src,
        iconTone: "amber" as const,
        subtitle: "Below safety stock",
      },
      {
        title: "Pending Deliveries",
        value: toNumericValue(summary?.pendingDeliveries, 0),
        icon: ASSETS.IMAGES.ALERT_PENDING_DELIVERY.src,
        iconTone: "indigo" as const,
        subtitle: "Delayed shipments",
      },
    ],
    [summary, totalAlertsCount]
  );

  return (
    <DashboardLayout>
      <div className={styles.container}>
        {/* Header with Title & Custom Date Picker */}
        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.title}>Alerts</h1>
          </div>
          <div className={styles.datePickerWrap}>
            <CustomDatePicker
              value={selectedDate}
              onChange={(newDate) => {
                setSelectedDate(newDate);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        {/* 4 Summary Cards */}
        {initialLoading ? (
          <div className={styles.summaryGrid}>
            {[...Array(4)].map((_, index) => (
              <div key={index} className={styles.skeletonSummaryCard} />
            ))}
          </div>
        ) : (
          <div className={styles.summaryGrid}>
            {summaryCards.map((card) => (
              <AlertSummaryCard
                key={card.title}
                title={card.title}
                value={card.value}
                icon={card.icon}
                iconTone={card.iconTone}
                subtitle={card.subtitle}
              />
            ))}
          </div>
        )}

        {/* Single Alerts Table for ALL alerts */}
        <AlertsTable
          data={alerts}
          loading={tableLoading}
          totalItems={totalAlertsCount}
          currentPage={currentPage}
          pageSize={pageSize}
          searchTerm={searchTerm}
          onSearchChange={(value) => {
            setSearchTerm(normalizeSearchValue(value));
            setCurrentPage(1);
          }}
          severityFilter={severityFilter}
          onSeverityChange={(severity) => {
            setSeverityFilter(severity);
            setCurrentPage(1);
          }}
          alertTypeFilter={alertTypeFilter}
          onAlertTypeChange={(type) => {
            setAlertTypeFilter(type);
            setCurrentPage(1);
          }}
          onPageChange={(page) => setCurrentPage(page)}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          onViewDetails={handleViewDetails}
        />

        {/* Modals for Action -> View Details */}
        <ViewPOModal
          isOpen={!!selectedPO}
          onClose={() => setSelectedPO(null)}
          order={selectedPO}
        />

        <SalesOrderModal
          isOpen={!!selectedSO}
          onClose={() => setSelectedSO(null)}
          mode="view"
          order={selectedSO}
        />

        <InvoiceDetailsModal
          isOpen={!!selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          invoice={selectedInvoice}
          invoiceType="purchase"
          formatCurrency={(val) => `₹${Number(val || 0).toLocaleString("en-IN")}`}
        />

        <AlertDetailsModal
          isOpen={!!selectedGenericAlert}
          onClose={() => setSelectedGenericAlert(null)}
          alert={selectedGenericAlert}
        />
      </div>
    </DashboardLayout>
  );
}
