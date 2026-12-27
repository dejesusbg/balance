"use client";

import { CalendarClock, Check, ChevronRight, OctagonAlert, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAppData, type AppData } from "@/components/AppData";
import { TopBar } from "@/components/TopBar";
import { Button } from "@/components/ui";
import { Avatar } from "@/components/ui/Avatar";
import { Tile } from "@/components/ui/blocks";
import { Segmented } from "@/components/ui/Segmented";
import { healthMetrics } from "@/domain/health";
import { THRESHOLDS, verdicts, type Verdict } from "@/domain/healthRules";
import { SPEND_BUCKETS } from "@/domain/query";
import { t } from "@/i18n";
import styles from "./salud.module.css";

const monthFmt = new Intl.DateTimeFormat("es-CO", { month: "short" });
const decimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });
const LEVEL_ICON = { good: Check, warn: TriangleAlert, bad: OctagonAlert } as const;

function verdictText(v: Verdict, fmt: AppData["fmt"]): string {
  const T = t.health.verdicts;
  switch (v.id) {
    case "spendPace":
      return T.spendPace(v.pct);
    case "projection":
      return T.projection(fmt(Math.abs(v.net)), v.net < 0);
    case "savings":
      return T.savings(v.rate, v.avg);
    case "noIncomeYet":
      return T.noIncomeYet(fmt(v.spent));
    case "runway":
      return T.runway(decimal.format(v.months), v.days);
    case "incomeVolatile":
      return T.incomeVolatile(fmt(v.min), fmt(v.max));
    case "incomeStable":
      return T.incomeStable;
    case "discretionary":
      return T.discretionary(v.pct);
    case "lentShare":
      return T.lentShare(v.pct);
    case "oldLoan":
      return T.oldLoan(v.name, fmt(v.amount), v.days);
    case "tithing":
      return T.tithing(fmt(v.amount));
  }
}

const percent = (share: number) => Math.round(share * 100);
const THRESHOLD_TEXT = t.health.thresholdsList({
  pace: {
    warn: percent(THRESHOLDS.spendPace.warn),
    bad: percent(THRESHOLDS.spendPace.bad),
    days: THRESHOLDS.spendPaceMinDays,
  },
  runway: THRESHOLDS.runway,
  savings: percent(THRESHOLDS.savingsWarn),
  income: {
    stable: percent(THRESHOLDS.incomeCv.stable),
    volatile: percent(THRESHOLDS.incomeCv.volatile),
    months: THRESHOLDS.incomeMinMonths,
  },
  discretionary: percent(THRESHOLDS.discretionaryShare),
  lent: percent(THRESHOLDS.lentShare),
  loanDays: THRESHOLDS.oldLoanDays,
});

const TABS = ["income", "spending", "loans"] as const;
/** Worst verdicts first; the rest behind "Ver más". */
const VERDICTS_SHOWN = 3;

export default function HealthPage() {
  const data = useAppData();
  const [now] = useState(() => Date.now());
  const [tab, setTab] = useState<(typeof TABS)[number]>("income");
  const [showAll, setShowAll] = useState(false);
  const h = useMemo(
    () =>
      data
        ? healthMetrics({
            accounts: data.accounts,
            people: data.people,
            movements: data.movements,
            now,
          })
        : null,
    [data, now],
  );
  if (!data || !h) return null;
  // Amounts also go inside sentences here: never break between "$" and digits.
  const fmt: AppData["fmt"] = (n, opts) => data.fmt(n, opts).replaceAll(" ", "\u00a0");
  const vs = verdicts(h);
  const maxIncome = Math.max(1, ...h.months.map((m) => m.income));
  const split = h.avgSplit;
  const splitTotal = split ? split.essential + split.discretionary + split.tithing : 0;
  const mine = Math.max(0, h.liquid) + h.owedToMe;
  const pct = (n: number | null) => (n === null ? "—" : `${Math.round(n * 100)}%`);

  // Phones show one of these at a time (tabs); wide screens, all three.
  const panel = (id: (typeof TABS)[number]) => `${styles.panel} ${tab === id ? "" : styles.inactive}`;

  return (
    <>
      <TopBar root fallback="/reportes" />
      <h1 className={`page-title ${styles.title}`}>{t.health.title}</h1>

      <div className="cols">
        <div>
          {h.months.length === 0 && (
            <div className={styles.notice}>
              <Tile icon={CalendarClock} title={t.health.notEnough} />
            </div>
          )}

          <ul className={styles.verdicts}>
            {(showAll ? vs : vs.slice(0, VERDICTS_SHOWN)).map((v) => {
              const Icon = LEVEL_ICON[v.level];
              return (
                <li key={v.id} className={styles.verdict}>
                  <span className={`${styles.disc} ${styles[v.level]}`} aria-hidden>
                    <Icon size={24} />
                  </span>
                  <p>
                    {verdictText(v, fmt)}
                    <span className={styles.level}>{t.health.level[v.level]}</span>
                  </p>
                </li>
              );
            })}
          </ul>
          {vs.length > VERDICTS_SHOWN && (
            <div className={styles.more}>
              <Button variant="link" size="md" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
                {showAll ? t.health.showLess : t.health.showMore(vs.length - VERDICTS_SHOWN)}
              </Button>
            </div>
          )}
        </div>

        {/* Key numbers at a glance */}
        <div className={styles.kpiWrap}>
          <div className={styles.kpis}>
            <div className={styles.kpi}>
              <span>{t.health.projectedNet}</span>
              {/* A projection from only a few days is noise; wait like the pace rule. */}
              {h.month.daysElapsed >= THRESHOLDS.spendPaceMinDays ? (
                <>
                  <strong className={`money ${h.month.projectedNet > 0 ? "money-in" : ""}`}>
                    {fmt(h.month.projectedNet, { signed: h.month.projectedNet > 0 })}
                  </strong>
                  <small>{t.health.projectedShort(fmt(h.month.projectedExpense))}</small>
                </>
              ) : (
                <>
                  <strong>—</strong>
                  <small>{t.health.projectionFrom(THRESHOLDS.spendPaceMinDays)}</small>
                </>
              )}
            </div>
            <div className={styles.kpi}>
              <span>{t.health.savingsRate}</span>
              <strong>{pct(h.savingsRateMonth)}</strong>
              <small>
                {t.health.savingsAvg} {pct(h.savingsRateAvg)}
              </small>
            </div>
            <div className={styles.kpi}>
              <span>{t.health.runway}</span>
              <strong>{h.runwayMonths === null ? "—" : t.health.runwayValue(decimal.format(h.runwayMonths))}</strong>
              <small>
                {h.runwayMonths === null ? t.health.needMonth : t.health.runwayDays(Math.round(h.runwayMonths * 30.44))}
              </small>
            </div>
            <div className={styles.kpi}>
              <span>{t.health.lent}</span>
              <strong className="money">{fmt(h.owedToMe)}</strong>
              <small>{t.health.lentShare(mine > 0 ? Math.round((h.owedToMe / mine) * 100) : 0)}</small>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.tabs}>
        <Segmented
          label={t.health.title}
          size="sm"
          options={TABS.map((v) => ({ value: v, label: t.health.tabs[v] }))}
          value={tab}
          onChange={setTab}
        />
      </div>

      <div className={styles.panels}>
        <section className={panel("income")}>
          <h2 className="section-title">{t.health.income}</h2>
          {!h.income && <p className={styles.hint}>{t.health.notEnough}</p>}
          {h.income && (
            <>
              <p className={styles.hint}>{t.health.incomeHint(h.months.length)}</p>
              <div className={styles.bars} role="list" aria-label={t.health.income}>
                {h.months.map((m) => (
                  <div key={m.start} className={styles.barCol} role="listitem">
                    <span className="visually-hidden">{`${monthFmt.format(m.start)}: ${fmt(m.income)}`}</span>
                    <span className={`money ${styles.barTip}`} aria-hidden>{fmt(m.income)}</span>
                    <span className={styles.barTrack} aria-hidden>
                      <span className={styles.barFill} style={{ height: `${(m.income / maxIncome) * 100}%` }} />
                    </span>
                    <span className={styles.barLabel} aria-hidden>{monthFmt.format(m.start).replace(".", "")}</span>
                  </div>
                ))}
              </div>
              <dl className={styles.stats}>
                <div><dt>{t.health.avg}</dt><dd className="money">{fmt(h.income.avg)}</dd></div>
                <div><dt>{t.health.min}</dt><dd className="money">{fmt(h.income.min)}</dd></div>
                <div><dt>{t.health.max}</dt><dd className="money">{fmt(h.income.max)}</dd></div>
              </dl>
            </>
          )}
        </section>

        <section className={panel("spending")}>
          <h2 className="section-title">{t.health.spending}</h2>
          {(!split || h.avgSpend === null) && <p className={styles.hint}>{t.health.notEnough}</p>}
          {split && h.avgSpend !== null && (
            <>
              <p className={styles.hint}>{t.health.spendingHint}</p>
              <p className={`money ${styles.big}`}>{fmt(h.avgSpend)}</p>
              {splitTotal > 0 && (
                <>
                  <div className={styles.stack} aria-hidden>
                    {SPEND_BUCKETS.filter((b) => split[b] > 0).map((b) => (
                      <span key={b} className={styles[`seg_${b}`]} style={{ flexGrow: split[b] }} />
                    ))}
                  </div>
                  <ul className={styles.legend}>
                    {SPEND_BUCKETS.map((b) => (
                      <li key={b}>
                        <i className={styles[`seg_${b}`]} aria-hidden />
                        <span>{t.spend[b]}</span>
                        <span className="money">{fmt(split[b])}</span>
                        <span className={styles.muted}>{Math.round((split[b] / splitTotal) * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p className={styles.hint}>{t.health.essentialHint}</p>
            </>
          )}
        </section>

        <section className={panel("loans")}>
          <h2 className="section-title">{t.health.loans}</h2>
          {mine > 0 && (
            <>
              <div className={styles.stack} aria-hidden>
                {h.liquid > 0 && <span className={styles.seg_liquid} style={{ flexGrow: h.liquid }} />}
                {h.owedToMe > 0 && <span className={styles.seg_lent} style={{ flexGrow: h.owedToMe }} />}
              </div>
              <ul className={styles.legend}>
                <li>
                  <i className={styles.seg_liquid} aria-hidden />
                  <span>{t.health.liquid}</span>
                  <span className="money">{fmt(Math.max(0, h.liquid))}</span>
                  <span className={styles.muted}>{Math.round((Math.max(0, h.liquid) / mine) * 100)}%</span>
                </li>
                <li>
                  <i className={styles.seg_lent} aria-hidden />
                  <span>{t.health.lent}</span>
                  <span className="money">{fmt(h.owedToMe)}</span>
                  <span className={styles.muted}>{Math.round((h.owedToMe / mine) * 100)}%</span>
                </li>
              </ul>
            </>
          )}
          {h.loans.length === 0 ? (
            <p className={styles.hint}>{t.health.noLoans}</p>
          ) : (
            <ul className={styles.loans}>
              {h.loans.map((l) => {
                const old = l.ageDays >= THRESHOLDS.oldLoanDays;
                return (
                  <li key={l.person.id}>
                    <Link href={`/personas/detalle?id=${l.person.id}`} className={styles.loan}>
                      <Avatar name={l.person.name} />
                      <span className={styles.loanName}>
                        {l.person.name}
                        <span className={old ? styles.old : styles.muted}>
                          {old && <TriangleAlert size={16} aria-hidden />}
                          {t.health.loanAge(l.ageDays)}
                        </span>
                      </span>
                      <span className={`money ${styles.loanAmount}`}>{fmt(l.amount)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <details className={styles.rules}>
        <summary>
          <span>{t.health.rules}</span>
          <ChevronRight size={24} aria-hidden />
        </summary>
        <div className={styles.rulesBody}>
          <ul>
            {t.health.rulesList.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <div>
            <h3>{t.health.thresholds}</h3>
            <ul>
              {THRESHOLD_TEXT.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </>
  );
}
