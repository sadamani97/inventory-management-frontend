import Image from "next/image";
import styles from "./MetricCard.module.css";

export type MetricCardTone = "blue" | "green" | "purple" | "red" | "amber" | "indigo" | "orange" | "teal" | "dark";

interface MetricCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: string;
  tone?: MetricCardTone;
  iconVariant?: "full" | "padded";
  loading?: boolean;
}

export default function MetricCard({
  title,
  value,
  subtitle,
  icon,
  tone = "blue",
  iconVariant = "full",
  loading = false,
}: MetricCardProps) {
  const normalizedTone = tone;
  const isPadded = iconVariant === "padded";
  const toneClass = isPadded
    ? styles[`solid${normalizedTone.charAt(0).toUpperCase()}${normalizedTone.slice(1)}`] || styles.solidBlue
    : styles[normalizedTone === "orange" ? "amber" : normalizedTone] || styles.blue;

  if (loading) {
    return (
      <div className={styles.card} aria-busy="true">
        <div className={styles.header}>
          <div className={styles.titleSkeleton} />
          <div className={styles.iconSkeleton} />
        </div>
        <div className={styles.valueRow}>
          <div className={styles.valueSkeleton} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.title}>{title}</span>
        <span className={`${styles.iconWrap} ${isPadded ? styles.iconWrapPadded : ""} ${toneClass}`}>
          <Image
            src={icon}
            alt={title}
            width={isPadded ? 14 : 30}
            height={isPadded ? 14 : 30}
            className={isPadded ? styles.iconPadded : styles.icon}
          />
        </span>
      </div>

      <div className={styles.valueRow}>
        <span className={styles.value}>{value}</span>
        {subtitle ? <span className={styles.subtitle}>{subtitle}</span> : null}
      </div>
    </div>
  );
}
