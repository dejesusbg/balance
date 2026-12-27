"use client";

import { Percent, ScanHeart } from "lucide-react";
import { useAppData } from "@/components/AppData";
import { MovementRow } from "@/components/MovementRow";
import { useQuickAdd } from "@/components/quick-add/QuickAdd";
import { TopBar } from "@/components/TopBar";
import { Button } from "@/components/ui";
import { BigAmount, PromoTile } from "@/components/ui/blocks";
import { tithingHistory, tithingSummary } from "@/domain/tithing";
import { t } from "@/i18n";
import styles from "./diezmo.module.css";

const HISTORY_LIMIT = 100;

export default function TithingPage() {
  const data = useAppData();
  const { openNew, openEdit } = useQuickAdd();
  if (!data) return null;

  const summary = tithingSummary(data.movements);
  const history = tithingHistory(data.movements);
  const pendingText = (n: number) =>
    n > 0 ? data.fmt(n) : n < 0 ? `${t.tithing.advance} ${data.fmt(-n)}` : t.tithing.upToDate;

  return (
    <>
      <TopBar root fallback="/ajustes" />
      <div className="cols">
        <div className={styles.overview}>
          <h1 className="page-title">{t.tithing.title}</h1>
          {/* Given in advance: the label says so and the number stays large. */}
          <BigAmount label={summary.pending < 0 ? t.tithing.advance : t.tithing.pending}>
            {summary.pending === 0 ? t.tithing.upToDate : data.fmt(Math.abs(summary.pending))}
          </BigAmount>

          <dl className={styles.totals}>
            <div>
              <dt>{t.tithing.due}</dt>
              <dd className="money">{data.fmt(summary.due)}</dd>
            </div>
            <div>
              <dt>{t.tithing.paid}</dt>
              <dd className="money">{data.fmt(summary.paid)}</dd>
            </div>
          </dl>

          <Button
            full
            icon={ScanHeart}
            onClick={() =>
              openNew({
                option: "expense",
                isTithe: true,
                amount: Math.max(0, summary.pending),
              })
            }
          >
            {t.tithing.record}
          </Button>

          <div className={styles.formula}>
            <PromoTile icon={Percent} title={t.tithing.formulaTitle} text={t.tithing.formula} />
          </div>
        </div>

        <section>
          <h2 className={`section-title ${styles.historyHead}`}>{t.tithing.history}</h2>
          {history.length === 0 && <p className={styles.empty}>{t.tithing.noHistory}</p>}
          {history.slice(0, HISTORY_LIMIT).map(({ movement, delta, pending }) => (
            <MovementRow
              key={movement.id}
              movement={movement}
              data={data}
              delta={delta}
              neutralTone
              aside={pendingText(pending)}
              onClick={() => openEdit(movement.id)}
            />
          ))}
        </section>
      </div>
    </>
  );
}
