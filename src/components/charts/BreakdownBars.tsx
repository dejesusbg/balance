"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { percentChange, type Breakdown } from "@/domain/reports";
import type { AppData } from "../AppData";
import { t } from "@/i18n";
import styles from "./charts.module.css";

/**
 * Ranked list + horizontal bar per row (single series, so the section title
 * names it and no legend is needed). Each row opens its movements.
 */
export function BreakdownBars({
  title,
  breakdown,
  series,
  nameOf,
  hrefOf,
  data,
}: {
  title: string;
  breakdown: Breakdown;
  series: "in" | "out" | "neutral";
  nameOf: (key: string) => string;
  hrefOf: (key: string) => string;
  data: AppData;
}) {
  const max = breakdown.rows[0]?.amount ?? 0;
  const change = percentChange(breakdown.total, breakdown.previousTotal);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className="section-title">{title}</h2>
        <span className={`money ${styles.total}`}>{data.fmt(breakdown.total)}</span>
      </div>
      {change !== null && <p className={styles.change}>{t.reports.vsPrevious(change)}</p>}

      {breakdown.rows.length === 0 ? (
        <p className={styles.change}>{t.reports.noData}</p>
      ) : (
        <ul className={styles.rows}>
          {breakdown.rows.map((r) => {
            const name = nameOf(r.key);
            const pct = percentChange(r.amount, r.previous);
            return (
              <li key={r.key}>
                <Link href={hrefOf(r.key)} className={styles.row} aria-label={t.reports.seeMovements(name)}>
                  <span className={styles.rowMain}>
                    <span className={styles.rowHead}>
                      <span className={styles.rowName}>{name}</span>
                      <span className={`money ${styles.rowAmount}`}>{data.fmt(r.amount)}</span>
                    </span>
                    <span className={styles.track} aria-hidden>
                      <span
                        className={styles[`fill_${series}`]}
                        style={{ width: `${max ? Math.max(2, (r.amount / max) * 100) : 0}%` }}
                      />
                    </span>
                    <span className={styles.rowSub}>
                      {t.reports.count(r.count)} · {Math.round((r.amount / breakdown.total) * 100)}%
                      {pct !== null ? ` · ${t.reports.vsPrevious(pct)}` : ` · ${t.reports.newInPeriod}`}
                    </span>
                  </span>
                  <ChevronRight size={24} aria-hidden className={styles.chevron} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
