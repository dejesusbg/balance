"use client";

import { useCallback, useState } from "react";
import type { MonthTotals } from "@/domain/reports";
import { t } from "@/i18n";
import styles from "./charts.module.css";

const monthFmt = new Intl.DateTimeFormat("es-CO", { month: "short" });
const monthNameFmt = new Intl.DateTimeFormat("es-CO", { month: "long" });
const compactFmt = new Intl.NumberFormat("es-CO", { notation: "compact", maximumFractionDigits: 1 });

/** "Octubre", or "Octubre 2025" when it isn't the current year. */
const monthName = (ts: number, now: number) => {
  const s = monthNameFmt.format(ts);
  const year = new Date(ts).getFullYear();
  return s.charAt(0).toUpperCase() + s.slice(1) + (year === new Date(now).getFullYear() ? "" : ` ${year}`);
};

const PAD = { top: 8, right: 0, bottom: 28, left: 52 };
const MAX_BAR = 24;
const BAR_GAP = 2; // surface gap between the two bars of a month

/** Nice round max for the y axis (1, 2, 2.5 or 5 × 10^n). */
function niceMax(v: number) {
  if (v <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= v) return m * pow;
  return 10 * pow;
}

/**
 * Income vs expense per month: grouped columns, one shared axis, legend,
 * hover/tap tooltip, and the same numbers as a table.
 */
export function MonthlyChart({
  data,
  now,
  fmt,
}: {
  data: MonthTotals[];
  now: number;
  fmt: (n: number) => string;
}) {
  const [active, setActive] = useState<number | null>(null);
  // Drawn at the real width, so text and strokes keep their size on any
  // screen. While hidden (other tab) the width is 0: keep the last one.
  const [W, setW] = useState(345);
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0) setW(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = W > 460 ? 248 : 208;

  if (data.every((d) => d.income === 0 && d.expense === 0)) {
    return <p className={styles.change}>{t.reports.noData}</p>;
  }

  const max = niceMax(Math.max(...data.map((d) => Math.max(d.income, d.expense))));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / data.length;
  const barW = Math.min(MAX_BAR, (slot * 0.64 - BAR_GAP) / 2);
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const ticks = [0, max / 2, max];

  // Column with rounded data-end (top), square at the baseline.
  const bar = (x: number, v: number, cls: string) => {
    const h = (v / max) * plotH;
    if (h <= 0) return null;
    const r = Math.min(4, h, barW / 2);
    const top = PAD.top + plotH - h;
    const base = PAD.top + plotH;
    return (
      <path
        className={cls}
        d={`M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${base} Z`}
      />
    );
  };

  const a = active !== null ? data[active] : null;

  return (
    <figure className={styles.figure}>
      <div className={styles.legend} aria-hidden>
        <span><i className={styles.swatchIn} />{t.reports.in}</span>
        <span><i className={styles.swatchOut} />{t.reports.out}</span>
      </div>

      <div className={styles.plotWrap} ref={measure}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          height={H}
          className={styles.svg}
          role="img"
          aria-label={t.reports.monthlyHint}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line className={styles.grid} x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
              <text className={styles.tick} x={PAD.left - 8} y={y(v)} dy="0.32em" textAnchor="end">
                {compactFmt.format(v)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            const x0 = cx - barW - BAR_GAP / 2;
            return (
              <g key={d.start} className={active !== null && active !== i ? styles.dimmed : undefined}>
                {bar(x0, d.income, styles.barIn)}
                {bar(cx + BAR_GAP / 2, d.expense, styles.barOut)}
                <text className={styles.tick} x={cx} y={H - 6} textAnchor="middle">
                  {monthFmt.format(d.start).replace(".", "")}
                </text>
                {/* Hit target: the whole column slot, bigger than the bars. */}
                <rect
                  className={styles.hit}
                  x={PAD.left + slot * i}
                  y={PAD.top}
                  width={slot}
                  height={plotH + PAD.bottom}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onClick={() => setActive(active === i ? null : i)}
                />
              </g>
            );
          })}
        </svg>

        {a && active !== null && (
          <div
            className={styles.tooltip}
            style={{ "--x": `${PAD.left + slot * active + slot / 2}px` } as React.CSSProperties}
            role="status"
          >
            <strong>{monthName(a.start, now)}</strong>
            <span><i className={styles.swatchIn} />{t.reports.in}<b className="money">{fmt(a.income)}</b></span>
            <span><i className={styles.swatchOut} />{t.reports.out}<b className="money">{fmt(a.expense)}</b></span>
            <span className={styles.tooltipNet}>{t.reports.net}<b className="money">{fmt(a.income - a.expense)}</b></span>
          </div>
        )}
      </div>

      <table className={styles.table}>
        <caption className="visually-hidden">{t.reports.monthlyHint}</caption>
        <thead>
          <tr>
            <th scope="col">{t.reports.month}</th>
            <th scope="col">{t.reports.in}</th>
            <th scope="col">{t.reports.out}</th>
            <th scope="col">{t.reports.net}</th>
          </tr>
        </thead>
        <tbody>
          {[...data].reverse().map((d) => (
            <tr key={d.start}>
              <th scope="row">{monthName(d.start, now)}</th>
              <td className="money">{fmt(d.income)}</td>
              <td className="money">{fmt(d.expense)}</td>
              <td className={`money ${d.income - d.expense > 0 ? "money-in" : ""}`}>
                {fmt(d.income - d.expense)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
