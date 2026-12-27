"use client";

import { ArrowUp, HeartPulse } from "lucide-react";
import { useMemo, useState } from "react";
import { useAppData } from "@/components/AppData";
import { MonthlyChart } from "@/components/charts/MonthlyChart";
import { BreakdownBars } from "@/components/charts/BreakdownBars";
import { TopBar } from "@/components/TopBar";
import { ChipGroup, Field, inputClass } from "@/components/ui";
import { BigAmount, PromoTile } from "@/components/ui/blocks";
import { Segmented } from "@/components/ui/Segmented";
import {
  buildReport,
  monthlyTotals,
  presetPeriod,
  type Period,
  type PeriodPreset,
} from "@/domain/reports";
import type { SpendBucket } from "@/domain/query";
import { t } from "@/i18n";
import { fromDateInput, toDateInput } from "@/lib/dates";
import styles from "./reportes.module.css";

const PRESETS: PeriodPreset[] = ["thisMonth", "lastMonth", "last3", "custom"];
const FLOW_TABS = ["out", "in", "loans"] as const;
const TABS = [...FLOW_TABS, "monthly"] as const;
type Tab = (typeof TABS)[number];

const tabOptions = <T extends Tab>(tabs: readonly T[]) => tabs.map((v) => ({ value: v, label: t.reports.tabs[v] }));

export default function ReportsPage() {
  const data = useAppData();
  const [now] = useState(() => Date.now());
  const [preset, setPreset] = useState<PeriodPreset>("thisMonth");
  const [tab, setTab] = useState<Tab>("out");
  const [custom, setCustom] = useState<Period>(() => presetPeriod("last3", now));

  const period = preset === "custom" ? custom : presetPeriod(preset, now);
  const report = useMemo(() => (data ? buildReport(data.movements, period) : null), [data, period]);
  const monthly = useMemo(() => (data ? monthlyTotals(data.movements, 6, now) : []), [data, now]);

  if (!data || !report) return null;
  const net = report.income.total - report.expense.total;
  // With two columns the monthly chart is always visible, so it isn't a tab.
  const flowTab = tab === "monthly" ? "out" : tab;

  // Every bar opens its movements, for the same period.
  const link = (params: Record<string, string>) =>
    `/movimientos?${new URLSearchParams({ ...params, desde: String(period.from), hasta: String(period.to) })}`;
  const accountName = (id: string) => data.accountById.get(id)?.name ?? "";
  const personName = (id: string) => data.personById.get(id)?.name ?? "";

  return (
    <>
      <div className={styles.phoneBar}>
        <TopBar root tone="band" title={t.reports.title} />
      </div>
      <h1 className={`page-title ${styles.title}`}>{t.reports.title}</h1>

      <div className={`cols ${styles.top}`}>
        <div className={styles.bandWrap}>
          <section className={styles.band} aria-label={t.reports.net}>
            <BigAmount
              size="md"
              label={`${t.reports.net} · ${t.reports.presets[preset]}`}
              tone={net > 0 ? "in" : undefined}
            >
              {net > 0 ? (
                <span className={styles.up}>
                  <ArrowUp size={32} aria-hidden />
                  <span className="visually-hidden">+</span>
                  {data.fmt(net)}
                </span>
              ) : (
                data.fmt(net)
              )}
            </BigAmount>
            <dl className={styles.flows}>
              <div>
                <dt>{t.reports.in}</dt>
                <dd className="money">{data.fmt(report.income.total)}</dd>
              </div>
              <div>
                <dt>{t.reports.out}</dt>
                <dd className="money">{data.fmt(report.expense.total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <div className={styles.controls}>
          <ChipGroup
            label={t.reports.period}
            options={PRESETS.map((p) => ({ value: p, label: t.reports.presets[p] }))}
            value={preset}
            onChange={setPreset}
          />
          {preset === "custom" && (
            <div className={styles.dates}>
              <Field label={t.reports.from} htmlFor="r-from">
                <input
                  id="r-from"
                  type="date"
                  className={inputClass}
                  value={toDateInput(custom.from)}
                  max={toDateInput(custom.to)}
                  onChange={(e) => e.target.value && setCustom({ ...custom, from: fromDateInput(e.target.value) })}
                />
              </Field>
              <Field label={t.reports.to} htmlFor="r-to">
                <input
                  id="r-to"
                  type="date"
                  className={inputClass}
                  value={toDateInput(custom.to)}
                  min={toDateInput(custom.from)}
                  onChange={(e) => e.target.value && setCustom({ ...custom, to: fromDateInput(e.target.value, true) })}
                />
              </Field>
            </div>
          )}
          <PromoTile href="/salud" icon={HeartPulse} title={t.health.link} text={t.health.linkHint} />
        </div>
      </div>

      <div className="cols">
        <div>
          <div className={`${styles.tabs} ${styles.narrow}`}>
            <Segmented label={t.reports.title} size="sm" options={tabOptions(TABS)} value={tab} onChange={setTab} />
          </div>
          <div className={`${styles.tabs} ${styles.wide}`}>
            <Segmented
              label={t.reports.title}
              size="sm"
              options={tabOptions(FLOW_TABS)}
              value={flowTab}
              onChange={setTab}
            />
          </div>

          <div className={tab === "monthly" ? styles.wide : undefined}>
            {flowTab === "out" && (
              <BreakdownBars
                title={t.reports.expense}
                breakdown={report.expense}
                series="out"
                nameOf={(k) => t.spend[k as SpendBucket]}
                hrefOf={(k) => link({ gasto: k })}
                data={data}
              />
            )}
            {flowTab === "in" && (
              <BreakdownBars
                title={t.reports.income}
                breakdown={report.income}
                series="in"
                nameOf={accountName}
                hrefOf={(k) => link({ que: "income", cuenta: k })}
                data={data}
              />
            )}
            {flowTab === "loans" && (
              <>
                <BreakdownBars
                  title={t.reports.lent}
                  breakdown={report.lent}
                  series="neutral"
                  nameOf={personName}
                  hrefOf={(k) => link({ que: "lend", persona: k })}
                  data={data}
                />
                {report.borrowed.total > 0 && (
                  <BreakdownBars
                    title={t.reports.borrowed}
                    breakdown={report.borrowed}
                    series="neutral"
                    nameOf={personName}
                    hrefOf={(k) => link({ que: "borrow", persona: k })}
                    data={data}
                  />
                )}
                {report.forgivenByMe > 0 && (
                  <section className={styles.forgiven}>
                    <div>
                      <h2 className="section-title">{t.reports.forgiven}</h2>
                      <p>{t.reports.forgivenHint}</p>
                    </div>
                    <strong className="money">{data.fmt(report.forgivenByMe)}</strong>
                  </section>
                )}
              </>
            )}
          </div>
        </div>

        <section className={`${styles.monthly} ${tab === "monthly" ? "" : styles.wide}`}>
          <h2 className="section-title">{t.reports.monthly}</h2>
          <p>{t.reports.monthlyHint}</p>
          <MonthlyChart data={monthly} now={now} fmt={(n) => data.fmt(n)} />
        </section>
      </div>
    </>
  );
}
