"use client";

import {
  ArrowLeftRight,
  BanknoteArrowUp,
  ChartPie,
  ChevronRight,
  Coins,
  Eye,
  EyeOff,
  HandHeart,
  HeartPulse,
  PiggyBank,
  Plus,
  ReceiptText,
  ScanHeart,
  UserRound,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AccountFormSheet } from "@/components/AccountForm";
import { useAppData } from "@/components/AppData";
import { BackupReminder } from "@/components/BackupReminder";
import { MovementRow } from "@/components/MovementRow";
import { useQuickAdd } from "@/components/quick-add/QuickAdd";
import { IconButton } from "@/components/ui";
import { ActionCircle, ActionRow } from "@/components/ui/ActionCircle";
import { CardList, CardRow, PromoCard, Tile } from "@/components/ui/blocks";
import { updateSettings } from "@/db/repo";
import { accountBalances, totals } from "@/domain/ledger";
import { tithingSummary } from "@/domain/tithing";
import { t } from "@/i18n";
import styles from "./home.module.css";

/** Rows on phones; the wide layout has room for the rest (see .latestList). */
const LATEST = 5;
const LATEST_WIDE = 8;

const monthFmt = new Intl.DateTimeFormat("es-CO", { month: "long" });

/** Shortcut on the hero: icon with its text beside it. */
function HeroCard({ href, icon: Icon, text, lead }: { href: string; icon: LucideIcon; text: string; lead?: boolean }) {
  return (
    <Link href={href} className={`${styles.card} ${lead ? styles.cardLead : ""}`}>
      <Icon size={24} aria-hidden />
      <span>{text}</span>
    </Link>
  );
}

export default function Home() {
  const data = useAppData();
  const router = useRouter();
  const { openNew, openEdit } = useQuickAdd();
  const [now] = useState(() => Date.now());
  const [addingAccount, setAddingAccount] = useState(false);
  if (!data) return null;

  const { accounts, people, movements, settings, fmt } = data;
  const sum = totals(accounts, people, movements);
  const balances = accountBalances(accounts, movements);
  const hidden = Boolean(settings.hideAmounts);
  const tithing = tithingSummary(movements);

  const hideButton = (
    <IconButton
      icon={hidden ? EyeOff : Eye}
      label={hidden ? t.home.showAmounts : t.home.hideAmounts}
      onClick={() => updateSettings({ hideAmounts: !hidden })}
    />
  );

  return (
    <>
      <h1 className="visually-hidden">{t.nav.home}</h1>

      <section className={styles.hero}>
        <div className={styles.heroBar}>
          <Link href="/ajustes" className={styles.profile} aria-label={t.nav.settings} title={t.nav.settings}>
            <UserRound size={24} aria-hidden />
          </Link>
          {hideButton}
          <IconButton icon={ChartPie} label={t.nav.reports} onClick={() => router.push("/reportes")} />
          <IconButton icon={UsersRound} label={t.settings.people} onClick={() => router.push("/personas")} />
        </div>

        {/* Desktop: the total lives here instead of under the hero. */}
        <div className={styles.heroTotal}>
          <div className={styles.heroLabel}>
            {t.home.totalNow}
            {hideButton}
          </div>
          <Link href="/cuentas" className={`money ${styles.heroAmount}`}>
            {fmt(sum.liquid)}
          </Link>
        </div>

        <div className={styles.cards}>
          <HeroCard href="/salud" icon={HeartPulse} text={t.home.healthCard} lead />
          <HeroCard href="/reportes" icon={ChartPie} text={t.home.reportCard(monthFmt.format(now))} />
          {tithing.pending > 0 && <HeroCard href="/diezmo" icon={ScanHeart} text={t.home.tithingCard} />}
          {/* Last: it's wider, and would cut off the second card on phones. */}
          <BackupReminder className={styles.card} />
        </div>
      </section>

      <Link href="/cuentas" className={styles.total}>
        <span className={styles.totalLabel}>
          {t.home.totalNow}
          <ChevronRight size={24} aria-hidden />
        </span>
        <span className={`money ${styles.totalAmount}`}>{fmt(sum.liquid)}</span>
      </Link>

      <div className={`cols ${styles.body}`}>
        <div>
          <div className={styles.actions}>
            <ActionRow>
              <ActionCircle icon={PiggyBank} label={t.side.in} onClick={() => openNew({ option: "income" })} />
              <ActionCircle icon={BanknoteArrowUp} label={t.side.out} onClick={() => openNew({ option: "expense" })} />
              <ActionCircle icon={ArrowLeftRight} label={t.side.move} onClick={() => openNew({ option: "transfer" })} />
              <ActionCircle icon={ReceiptText} label={t.nav.movements} href="/movimientos" />
              <ActionCircle icon={UsersRound} label={t.settings.people} href="/personas" />
            </ActionRow>
          </div>

          <div className={styles.tiles}>
            <Tile href="/personas" icon={Coins} title={t.home.owedToMe} value={fmt(sum.owedToMe)} />
            <Tile href="/personas" icon={HandHeart} title={t.home.iOwe} value={fmt(sum.iOwe)} />
            {(tithing.due > 0 || tithing.paid > 0) && (
              <Tile
                href="/diezmo"
                icon={ScanHeart}
                title={t.tithing.pending}
                value={
                  tithing.pending > 0
                    ? fmt(tithing.pending)
                    : tithing.pending < 0
                      ? `${t.tithing.advance} ${fmt(-tithing.pending)}`
                      : t.tithing.upToDate
                }
              />
            )}
          </div>

          <section className={styles.accounts}>
            <h2 className="section-title">{t.home.accounts}</h2>
            <CardList label={t.home.accounts}>
              {accounts
                .filter((a) => !a.archived)
                .map((a) => (
                  <CardRow
                    key={a.id}
                    href={`/cuentas/detalle?id=${a.id}`}
                    icon={Wallet}
                    title={a.name}
                    value={fmt(balances.get(a.id) ?? 0)}
                  />
                ))}
              <CardRow accent icon={Plus} title={t.accounts.add} onClick={() => setAddingAccount(true)} />
            </CardList>
          </section>
        </div>

        <section className={styles.latest}>
          {movements.length === 0 ? (
            <div className={styles.empty}>
              <PromoCard
                icon={PiggyBank}
                title={
                  <>
                    {t.home.emptyTitle} <em>{t.home.emptyTitleAccent}</em>
                  </>
                }
                text={t.home.emptyText}
                action={{ label: t.quickAdd.open, onClick: () => openNew() }}
              />
            </div>
          ) : (
            <>
              <h2 className={`section-title ${styles.latestTitle}`}>{t.home.latest}</h2>
              <div className={styles.latestList}>
                {movements.slice(0, LATEST_WIDE).map((m) => (
                  <MovementRow key={m.id} movement={m} data={data} onClick={() => openEdit(m.id)} />
                ))}
              </div>
              {movements.length > LATEST && (
                <Link href="/movimientos" className={styles.seeAll}>
                  <ReceiptText size={24} aria-hidden />
                  {t.home.seeAll}
                  <ChevronRight size={24} aria-hidden />
                </Link>
              )}
            </>
          )}
        </section>
      </div>

      <AccountFormSheet open={addingAccount} onClose={() => setAddingAccount(false)} />
    </>
  );
}
