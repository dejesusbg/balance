"use client";

import {
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  BanknoteArrowUp,
  Pencil,
  PiggyBank,
  Scale,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AccountFormSheet } from "@/components/AccountForm";
import { useAppData } from "@/components/AppData";
import { useFeedback } from "@/components/Feedback";
import { MovementRow, searchText } from "@/components/MovementRow";
import { useQuickAdd } from "@/components/quick-add/QuickAdd";
import { TopBar } from "@/components/TopBar";
import { Button } from "@/components/ui";
import { ActionCircle, ActionRow } from "@/components/ui/ActionCircle";
import { BigAmount, SearchField } from "@/components/ui/blocks";
import { updateAccount } from "@/db/repo";
import { accountHistory } from "@/domain/ledger";
import { normalize } from "@/domain/query";
import { t } from "@/i18n";
import styles from "../cuentas.module.css";

const PAGE = 100;

export default function AccountDetailPage() {
  return (
    <Suspense>
      <AccountDetail />
    </Suspense>
  );
}

function AccountDetail() {
  const id = useSearchParams().get("id");
  const data = useAppData();
  const { openNew, openEdit } = useQuickAdd();
  const { confirm } = useFeedback();
  const [editing, setEditing] = useState(false);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const account = id ? data?.accountById.get(id) : undefined;
  /** Newest first, with the running balance. */
  const history = useMemo(
    () => (data && account ? accountHistory(account, data.movements).reverse() : []),
    [data, account],
  );
  const matches = useMemo(() => {
    const query = normalize(search);
    if (!data || !query) return history;
    return history.filter(({ movement }) => normalize(searchText(movement, data)).includes(query));
  }, [data, history, search]);

  if (!data) return null;
  if (!account) {
    return (
      <>
        <TopBar fallback="/cuentas" />
        <p className="page muted">{t.accounts.notFound}</p>
      </>
    );
  }

  const balance = history[0]?.balance ?? account.openingBalance;
  const accountId = account.id;
  const other = data.accounts.find((a) => !a.archived && a.id !== accountId)?.id;

  async function toggleArchive() {
    if (!account) return;
    if (!account.archived) {
      const ok = await confirm(t.accounts.archiveConfirm, { confirmLabel: t.accounts.archive });
      if (!ok) return;
    }
    await updateAccount(account.id, { archived: !account.archived });
  }

  return (
    <>
      <TopBar fallback="/cuentas" add={account.archived ? undefined : { accountId }} />
      <div className={styles.detail}>
        <header className={styles.summary}>
          <h1 className={`page-title ${styles.title}`}>{account.name}</h1>
          <div className={styles.balance}>
            <BigAmount label={t.accounts.balance}>{data.fmt(balance)}</BigAmount>
          </div>
          <div className={styles.actions}>
            <ActionRow>
              {!account.archived && (
                <>
                  <ActionCircle
                    icon={PiggyBank}
                    label={t.side.in}
                    onClick={() => openNew({ option: "income", accountId })}
                  />
                  <ActionCircle
                    icon={BanknoteArrowUp}
                    label={t.side.out}
                    onClick={() => openNew({ option: "expense", accountId })}
                  />
                  <ActionCircle
                    icon={ArrowLeftRight}
                    label={t.side.move}
                    onClick={() => openNew({ option: "transfer", accountId, toAccountId: other })}
                  />
                </>
              )}
              <ActionCircle
                icon={Scale}
                label={t.accounts.adjust}
                onClick={() => openNew({ option: "adjustment", accountId, amount: Math.max(0, balance) })}
              />
              <ActionCircle icon={Pencil} label={t.accounts.edit} onClick={() => setEditing(true)} />
              <ActionCircle
                icon={account.archived ? ArchiveRestore : Archive}
                label={account.archived ? t.accounts.unarchive : t.accounts.archive}
                onClick={toggleArchive}
              />
            </ActionRow>
          </div>
        </header>

        <section className={styles.history}>
          <h2 className={`section-title ${styles.historyHead}`}>{t.accounts.history}</h2>
          {history.length === 0 ? (
            <p className={`muted ${styles.note}`}>{t.home.empty}</p>
          ) : (
            <div className={styles.search}>
              <SearchField
                label={t.accounts.search}
                value={search}
                onChange={(e) => {
                  setLimit(PAGE);
                  setSearch(e.target.value);
                }}
              />
            </div>
          )}
          {history.length > 0 && matches.length === 0 && (
            <p className={`muted ${styles.note}`} role="status">
              {t.accounts.noResults}
            </p>
          )}
          {matches.slice(0, limit).map(({ movement, delta, balance: after }) => (
            <MovementRow
              key={movement.id}
              page={{ accountId }}
              movement={movement}
              data={data}
              delta={delta}
              aside={data.fmt(after)}
              onClick={() => openEdit(movement.id)}
            />
          ))}
          {matches.length > limit && (
            <div className={styles.more}>
              <Button variant="secondary" onClick={() => setLimit(limit + PAGE)}>
                {t.movements.showMore}
              </Button>
            </div>
          )}
        </section>
      </div>

      <AccountFormSheet open={editing} account={account} onClose={() => setEditing(false)} />
    </>
  );
}
