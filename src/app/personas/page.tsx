"use client";

import { ArrowUp, Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAppData } from "@/components/AppData";
import { PersonFormSheet } from "@/components/PersonForm";
import { TopBar } from "@/components/TopBar";
import { Avatar } from "@/components/ui/Avatar";
import { BigAmount, IconCircle, PromoCard } from "@/components/ui/blocks";
import { peopleWithBalances, type PersonRow } from "@/domain/people";
import { t } from "@/i18n";
import { formatLongDate } from "@/lib/dates";
import styles from "./personas.module.css";

export default function PeoplePage() {
  const data = useAppData();
  const [adding, setAdding] = useState(false);
  if (!data) return null;

  const rows = peopleWithBalances(data.people, data.movements);
  const active = rows.filter((r) => !r.person.archived);
  const archived = rows.filter((r) => r.person.archived);
  const owedToMe = rows.reduce((s, r) => s + Math.max(0, r.balance), 0);
  const iOwe = rows.reduce((s, r) => s + Math.max(0, -r.balance), 0);

  const row = ({ person, balance, lastActivity }: PersonRow) => (
    <li key={person.id}>
      <Link href={`/personas/detalle?id=${person.id}`} className={styles.row}>
        <Avatar name={person.name} muted={person.archived} />
        <span className={styles.text}>
          <span className={styles.name}>{person.name}</span>
          <span className={styles.sub}>
            {lastActivity ? formatLongDate(lastActivity) : t.people.noActivity}
          </span>
        </span>
        <span className={styles.amountCol}>
          <span className={styles.state}>{t.people.state(Math.sign(balance))}</span>
          {balance !== 0 && (
            <span className={`money ${styles.amount} ${balance > 0 ? "money-in" : ""}`}>
              {data.fmt(Math.abs(balance))}
            </span>
          )}
        </span>
      </Link>
    </li>
  );

  return (
    <>
      {/* Phones: the bar is part of the lavender band. Desktop: a plain title. */}
      <div className="mobile-only">
        <TopBar root fallback="/ajustes" tone="band" title={t.people.title} />
      </div>
      <h1 className={`page-title ${styles.title}`}>{t.people.title}</h1>

      <div className={styles.layout}>
        <section className={styles.band}>
          <BigAmount label={t.people.owedToMe} size="md" tone={owedToMe > 0 ? "in" : undefined}>
            <span className={styles.up}>
              {owedToMe > 0 && <ArrowUp size={36} aria-hidden />}
              {data.fmt(owedToMe)}
            </span>
          </BigAmount>
          <BigAmount label={t.people.iOwe} size="md">
            {data.fmt(iOwe)}
          </BigAmount>
        </section>

        <div className={styles.main}>
          {active.length === 0 ? (
            <div className={styles.empty}>
              <PromoCard
                icon={UsersRound}
                title={t.people.emptyTitle.map((part, i) => (i % 2 ? <em key={part}>{part}</em> : part))}
                text={t.people.empty}
                action={{ label: t.people.add, onClick: () => setAdding(true) }}
              />
            </div>
          ) : (
            <ul className={styles.list}>
              {active.map(row)}
              <li>
                <button type="button" className={`${styles.row} ${styles.add}`} onClick={() => setAdding(true)}>
                  <IconCircle icon={Plus} />
                  {t.people.add}
                </button>
              </li>
            </ul>
          )}

          {archived.length > 0 && (
            <section>
              <h2 className={`section-title ${styles.archivedHead}`}>
                {t.people.archived} ({archived.length})
              </h2>
              <ul className={styles.list}>{archived.map(row)}</ul>
            </section>
          )}
        </div>
      </div>

      <PersonFormSheet open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
