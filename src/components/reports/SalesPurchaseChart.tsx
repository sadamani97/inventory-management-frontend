import React, { useState } from "react";
import styles from "@/styles/pages/reports.module.css";
import { SalesVsPurchaseItem } from "@/lib/reportApi";

interface SalesPurchaseChartProps {
  data: SalesVsPurchaseItem[];
  loading: boolean;
}

export default function SalesPurchaseChart({ data, loading }: SalesPurchaseChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number>(-1);

  if (loading) {
    return (
      <div className={styles.chartCard}>
        <div className={styles.chartHeader}>
          <h3 className={styles.chartTitle}>Sales & Purchase</h3>
        </div>
        <div className={`${styles.skeleton} ${styles.skeletonChart}`} />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className={styles.chartCard}>
        <div className={styles.chartHeader}>
          <h3 className={styles.chartTitle}>Sales & Purchase</h3>
        </div>
        <div className={styles.emptyState}>No comparison data available.</div>
      </div>
    );
  }

  // Chart dimensions
  const chartWidth = 515;
  const chartHeight = 215;
  const paddingLeft = 48;
  const paddingRight = 16;
  const paddingTop = 20;
  const paddingBottom = 34;
  const drawWidth = chartWidth - paddingLeft - paddingRight;
  const drawHeight = chartHeight - paddingTop - paddingBottom;

  const allValues = data.flatMap((d) => [d.sales, d.purchase]);
  const maxVal = Math.max(...allValues, 1000);
  const ySteps = [
    Math.round(maxVal * 0.25),
    Math.round(maxVal * 0.5),
    Math.round(maxVal * 0.75),
    maxVal,
  ];

  const barGroupWidth = drawWidth / data.length;
  const barWidth = 16;
  const barGap = 5;

  const getY = (val: number) => {
    const ratio = val / maxVal;
    return paddingTop + drawHeight - ratio * drawHeight;
  };

  const buildTopRoundedBarPath = (x: number, y: number, w: number, h: number, r = 2) => {
    const radius = Math.min(r, w / 2, h);
    const bottom = y + h;
    return `M ${x},${bottom} L ${x},${y + radius} Q ${x},${y} ${x + radius},${y} L ${x + w - radius},${y} Q ${x + w},${y} ${x + w},${y + radius} L ${x + w},${bottom} Z`;
  };

  return (
    <div className={styles.chartCard}>
      <div className={styles.chartHeader}>
        <h3 className={styles.chartTitle}>Last 5 Days Sale &amp; Purchases</h3>
        <div className={styles.barChartLegend}>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.legendDotPurchase}`} />
            Purchase
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.legendDotSales}`} />
            Sales
          </div>
        </div>
      </div>

      <div className={styles.chartContainer}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className={styles.chartSvg}
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Grid lines + Y axis labels */}
          {ySteps.map((yVal) => {
            const yPos = getY(yVal);
            return (
              <g key={yVal}>
                <text x={paddingLeft - 10} y={yPos + 4} className={styles.yAxisLabel} textAnchor="end">
                  {yVal >= 1000 ? `₹${(yVal / 1000).toFixed(0)}K` : `₹${yVal}`}
                </text>
                <line
                  x1={paddingLeft}
                  y1={yPos}
                  x2={chartWidth - paddingRight}
                  y2={yPos}
                  className={styles.gridLine}
                />
              </g>
            );
          })}

          {/* Bottom axis baseline */}
          <line
            x1={paddingLeft}
            y1={paddingTop + drawHeight}
            x2={chartWidth - paddingRight}
            y2={paddingTop + drawHeight}
            className={styles.axisBaseLine}
          />

          {/* Bar groups */}
          {data.map((item, i) => {
            const groupCenterX = paddingLeft + (i + 0.5) * barGroupWidth;
            const purchaseBarX = groupCenterX - barWidth - barGap / 2;
            const salesBarX = groupCenterX + barGap / 2;
            const salesBarHeight = Math.max((item.sales / maxVal) * drawHeight, 2);
            const purchaseBarHeight = Math.max((item.purchase / maxVal) * drawHeight, 2);
            const isHovered = i === hoverIndex;

            return (
              <g
                key={i}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(-1)}
                className={styles.chartGroup}
              >
                {/* Purchase bar */}
                <path
                  d={buildTopRoundedBarPath(
                    purchaseBarX,
                    paddingTop + drawHeight - purchaseBarHeight,
                    barWidth,
                    purchaseBarHeight,
                    2
                  )}
                  fill="var(--bar-purchase)"
                  opacity={isHovered ? 1 : 0.95}
                />

                {/* Sales bar */}
                <path
                  d={buildTopRoundedBarPath(
                    salesBarX,
                    paddingTop + drawHeight - salesBarHeight,
                    barWidth,
                    salesBarHeight,
                    2
                  )}
                  fill="var(--primary)"
                  opacity={isHovered ? 1 : 0.98}
                />

                {/* X axis label */}
                <text
                  x={groupCenterX}
                  y={chartHeight - 8}
                  className={`${styles.xAxisLabel} ${isHovered ? styles.xAxisLabelActive : ""}`}
                >
                  {item.date}
                </text>
              </g>
            );
          })}

          {hoverIndex >= 0 && data[hoverIndex] && (() => {
            const labelText = `Sales: ₹${data[hoverIndex].sales.toLocaleString()} | Purchase: ₹${data[hoverIndex].purchase.toLocaleString()}`;
            const tipWidth = Math.max(150, labelText.length * 5.6 + 18);
            const rawX = paddingLeft + (hoverIndex + 0.5) * barGroupWidth;
            const tipX = Math.min(Math.max(rawX - tipWidth / 2, 4), chartWidth - tipWidth - 4);
            const rawY = getY(Math.max(data[hoverIndex].sales, data[hoverIndex].purchase)) - 30;
            const tipY = Math.max(rawY, 4);
            return (
              <g transform={`translate(${tipX}, ${tipY})`}>
                <rect width={tipWidth} height={24} rx={6} className={styles.svgTooltipRect} />
                <text
                  x={tipWidth / 2}
                  y={15}
                  textAnchor="middle"
                  className={styles.svgTooltipText}
                >
                  {labelText}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}
