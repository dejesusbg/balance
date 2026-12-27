"use client";

import { ReceiptText, SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { useAppData } from "@/components/AppData";
import { MovementRow, searchText } from "@/components/MovementRow";
import { useQuickAdd } from "@/components/quick-add/QuickAdd";
import { TopBar } from "@/components/TopBar";
import { Badge, Button, IconButton } from "@/components/ui";
import { PromoCard, SearchField } from "@/components/ui/blocks";
import { Sheet } from "@/components/ui/Sheet";
import { OPTIONS_BY_SIDE, SIDES } from "@/domain/entry";
import { filterMovements, SPEND_BUCKETS, type MovementFilter } from "@/domain/query";
import { t } from "@/i18n";
import { countDetails, Filters, NO_DETAILS } from "./Filters";
import styles from "./movimientos.module.css";

const PAGE = 150;

export default function MovementsPage() {
  return (
    <Suspense>
      <MovementsFromUrl />
    </Suspense>
  );
}

/**
 * Reports link here with the filters to start with: ?que= (what happened),
 * ?gasto= (kind of expense), ?cuenta=, ?persona=, ?desde= and ?hasta=.
 */
function MovementsFromUrl() {
  const params = useSearchParams();
  const num = (k: string) => (params.get(k) ? Number(params.get(k)) : undefined);
  const option = SIDES.flatMap((s) => OPTIONS_BY_SIDE[s]).find((o) => o === params.get("que"));
  const initial: MovementFilter = {
    options: option && [option],
    spend: SPEND_BUCKETS.find((b) => b === params.get("gasto")),
    accountId: params.get("cuenta") ?? undefined,
    personId: params.get("persona") ?? undefined,
    from: num("desde"),
    to: num("hasta"),
  };
  return <Movements key={params.toString()} initial={initial} />;
}

function Movements({ initial }: { initial: MovementFilter }) {
  const data = useAppData();
  const { openNew, openEdit } = useQuickAdd();
  const [filter, setFilter] = useState<MovementFilter>(initial);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(
    () => (data ? filterMovements(data.movements, filter, (m) => searchText(m, data)) : []),
    [data, filter],
  );

  if (!data) return null;

  const set = (patch: Partial<MovementFilter>) => {
    setLimit(PAGE);
    setFilter((f) => ({ ...f, ...patch }));
  };
  const detailCount = countDetails(filter);
  const none = data.movements.length === 0;

  return (
    <>
      <TopBar
        root
        actions={
          !none && (
            <span className={styles.filterButton}>
              <IconButton
                icon={SlidersHorizontal}
                label={t.movements.filters}
                onClick={() => setSheetOpen(true)}
              />
              {detailCount > 0 && (
                <span className={styles.filterCount}>
                  <Badge>{detailCount}</Badge>
                </span>
              )}
            </span>
          )
        }
      />

      <div className={styles.head}>
        <h1 className="page-title">{t.movements.title}</h1>
        {!none && (
          <p className="list-label" role="status">
            {t.movements.count(filtered.length)}
          </p>
        )}
      </div>

      {none ? (
        <div className={styles.none}>
          <PromoCard
            icon={ReceiptText}
            title={t.movements.noneTitle}
            text={t.movements.noneText}
            action={{ label: t.quickAdd.open, onClick: () => openNew() }}
          />
        </div>
      ) : (
        <div className={styles.layout}>
          <div>
            <div className={styles.search}>
              <SearchField
                label={t.movements.search}
                value={filter.text ?? ""}
                onChange={(e) => set({ text: e.target.value || undefined })}
              />
            </div>
            {filtered.length === 0 && (
              <div className={styles.empty}>
                <p>{t.movements.empty}</p>
                <Button variant="secondary" size="md" onClick={() => setFilter({})}>
                  {t.movements.clear}
                </Button>
              </div>
            )}

            {filtered.slice(0, limit).map((m) => (
              <MovementRow key={m.id} movement={m} data={data} onClick={() => openEdit(m.id)} />
            ))}

            {filtered.length > limit && (
              <div className={styles.more}>
                <Button variant="secondary" onClick={() => setLimit(limit + PAGE)}>
                  {t.movements.showMore}
                </Button>
              </div>
            )}
          </div>

          {/* Wide screens only: same filters, always at hand. */}
          <aside className={styles.panel} aria-label={t.movements.filters}>
            <div className={styles.panelHead}>
              <h2 className="section-title">{t.movements.filters}</h2>
              {detailCount > 0 && (
                <Button variant="link" size="sm" onClick={() => set(NO_DETAILS)}>
                  {t.movements.clear}
                </Button>
              )}
            </div>
            <Filters data={data} filter={filter} set={set} />
          </aside>
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t.movements.filters}
        footer={
          <div className={styles.sheetActions}>
            <Button variant="secondary" onClick={() => set(NO_DETAILS)}>
              {t.movements.clear}
            </Button>
            <Button full onClick={() => setSheetOpen(false)}>
              {t.movements.count(filtered.length)}
            </Button>
          </div>
        }
      >
        <Filters data={data} filter={filter} set={set} />
      </Sheet>
    </>
  );
}
