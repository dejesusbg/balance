"use client";

import { ArrowDown, ArrowLeftRight, ArrowUp, Plus, Scale, Wallet } from "lucide-react";
import { useState } from "react";
import { AccountFormSheet } from "@/components/AccountForm";
import { useAppData } from "@/components/AppData";
import { useQuickAdd } from "@/components/quick-add/QuickAdd";
import { TopBar } from "@/components/TopBar";
import { IconButton } from "@/components/ui";
import { ActionCircle } from "@/components/ui/ActionCircle";
import { CardList, CardRow, PromoTile } from "@/components/ui/blocks";
import { moveAccount } from "@/db/repo";
import { accountBalances } from "@/domain/ledger";
import type { Account } from "@/domain/types";
import { t } from "@/i18n";
import styles from "./cuentas.module.css";

export default function AccountsPage() {
  const data = useAppData();
  const { openNew } = useQuickAdd();
  const [adding, setAdding] = useState(false);
  if (!data) return null;

  const balances = accountBalances(data.accounts, data.movements);
  const active = data.accounts.filter((a) => !a.archived);
  const archived = data.accounts.filter((a) => a.archived);

  const row = (a: Account, i: number, list: Account[]) => (
    <CardRow
      key={a.id}
      href={`/cuentas/detalle?id=${a.id}`}
      icon={Wallet}
      title={a.name}
      value={data.fmt(balances.get(a.id) ?? 0)}
      trailing={
        !a.archived && (
          <span className={styles.order}>
            <IconButton
              icon={ArrowUp}
              label={`${t.accounts.moveUp} ${a.name}`}
              size={36}
              iconSize={18}
              disabled={i === 0}
              onClick={() => moveAccount(a.id, -1)}
            />
            <IconButton
              icon={ArrowDown}
              label={`${t.accounts.moveDown} ${a.name}`}
              size={36}
              iconSize={18}
              disabled={i === list.length - 1}
              onClick={() => moveAccount(a.id, 1)}
            />
          </span>
        )
      }
    />
  );

  return (
    <>
      <TopBar root fallback="/ajustes" />
      <h1 className={`page-title ${styles.title}`}>{t.accounts.title}</h1>

      <div className={`cols ${styles.layout}`}>
        <div className={styles.shortcuts}>
          <ActionCircle icon={Plus} tone="brand" label={t.accounts.add} onClick={() => setAdding(true)} />
          <ActionCircle
            icon={ArrowLeftRight}
            label={t.accounts.transfer}
            onClick={() => openNew({ option: "transfer" })}
          />
          <ActionCircle
            icon={Scale}
            label={t.accounts.adjust}
            onClick={() => openNew({ option: "adjustment" })}
          />
        </div>

        <section className={`${styles.group} ${styles.active}`}>
          <h2 className="section-title">{`${t.accounts.active} (${active.length})`}</h2>
          <CardList label={t.accounts.active}>
            {active.map(row)}
            <CardRow icon={Plus} title={t.accounts.add} accent onClick={() => setAdding(true)} />
          </CardList>
        </section>

        <div className={styles.tip}>
          <PromoTile
            icon={Scale}
            title={t.accounts.adjustTitle}
            text={t.accounts.adjustHint}
            onClick={() => openNew({ option: "adjustment" })}
          />
        </div>

        {archived.length > 0 && (
          <section className={`${styles.group} ${styles.archived}`}>
            <h2 className="section-title">{`${t.accounts.archived} (${archived.length})`}</h2>
            <CardList label={t.accounts.archived}>{archived.map(row)}</CardList>
          </section>
        )}
      </div>

      <AccountFormSheet open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
