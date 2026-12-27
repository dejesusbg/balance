"use client";

import {
  ArrowLeftRight,
  BanknoteArrowDown,
  BanknoteArrowUp,
  Coins,
  HandHeart,
  Handshake,
  HeartHandshake,
  PiggyBank,
  Scale,
  ScanHeart,
  type LucideIcon,
} from "lucide-react";
import { entryOf } from "@/domain/entry";
import { flowOf } from "@/domain/query";
import { isTithe } from "@/domain/tithing";
import type { ID, Movement, MovementType } from "@/domain/types";
import { t } from "@/i18n";
import { formatRowDate } from "@/lib/dates";
import type { AppData } from "./AppData";
import { IconCircle } from "./ui/blocks";
import styles from "./MovementRow.module.css";

const TYPE_ICON: Record<MovementType, LucideIcon> = {
  income: PiggyBank,
  expense: BanknoteArrowUp,
  transfer: ArrowLeftRight,
  lend: Coins,
  repayment: BanknoteArrowDown,
  settlement: Handshake,
  borrow: HandHeart,
  adjustment: Scale,
};

/** The account or person a page is about: its rows don't repeat the name. */
export interface RowPage {
  accountId?: ID;
  personId?: ID;
}

/** Title, second line and signed amount for a movement in a list. */
function describeMovement(m: Movement, data: AppData, page: RowPage = {}) {
  const accountName = (id?: ID) =>
    id && id !== page.accountId ? data.accountById.get(id)?.name : undefined;
  const account = accountName(m.accountId);
  const who = m.personId && m.personId !== page.personId ? data.personById.get(m.personId)?.name : undefined;
  const { option, method, side } = entryOf(m);

  let title: string;
  // With people, the title says who and the second line which account.
  let context = account;
  switch (option) {
    case "income":
      title = t.row.income(account);
      context = undefined;
      break;
    case "expense":
      if (isTithe(m)) title = t.row.tithe;
      else if (m.purpose === "fee") title = t.row.fee;
      else {
        title = t.row.expense(account);
        context = m.essential ? t.row.essential : undefined;
      }
      break;
    case "transfer":
      title = t.row.transfer(account, accountName(m.toAccountId));
      context = t.row.ownAccounts;
      break;
    case "adjustment":
      title = t.row.adjustment(account);
      context = m.targetBalance === undefined ? undefined : t.row.adjustedTo(data.fmt(m.targetBalance));
      break;
    case "repaidMe":
      title = method === "goods" ? t.row.repaidMeGoods(who) : t.row.repaidMe(who);
      break;
    case "iPaid":
      title = method === "goods" ? t.row.iPaidGoods(who) : t.row.iPaid(who);
      break;
    default:
      title = t.row[option](who);
  }
  if (m.priorDebt) context = [context, t.row.priorDebt].filter(Boolean).join(" · ");

  // Movements without money (in kind, forgiveness) read by who benefits.
  const flow = m.type === "settlement" ? (side === "in" ? "in" : "out") : flowOf(m);
  const shown = m.type === "adjustment" ? m.amount : flow === "out" ? -m.amount : m.amount;
  return { title, context, flow, shown };
}

/** What a search looks at: the row as read, its kind, and the motivo it doesn't show. */
export function searchText(m: Movement, data: AppData): string {
  const { title, context } = describeMovement(m, data);
  return [title, context, t.movementType[m.type], m.note, formatRowDate(m.date)].join(" ");
}

/**
 * One movement: icon disc, what happened (wraps, never cut), "26 dic - 22:55 •
 * context" and the amount on the right. The motivo shows when it's opened.
 */
export function MovementRow({
  movement: m,
  data,
  onClick,
  aside,
  delta,
  neutralTone,
  page,
}: {
  movement: Movement;
  data: AppData;
  onClick?: () => void;
  /** Second line under the amount (e.g. running balance). */
  aside?: string;
  /** Effect on one account/person; overrides the global in/out reading. */
  delta?: number;
  /** Keep the sign but don't color as in/out (e.g. a person's balance). */
  neutralTone?: boolean;
  page?: RowPage;
}) {
  const described = describeMovement(m, data, page);
  const { title, context } = described;
  const flow = delta === undefined ? described.flow : delta > 0 ? "in" : delta < 0 ? "out" : "neutral";
  const shown = delta ?? described.shown;
  const tone = neutralTone ? "neutral" : flow;
  const Icon =
    m.forgiven ? HeartHandshake
    : isTithe(m) ? ScanHeart
    : m.type === "repayment" && described.flow === "out" ? BanknoteArrowUp
    : TYPE_ICON[m.type];

  return (
    <button type="button" className={styles.row} onClick={onClick}>
      <IconCircle icon={Icon} tone={tone === "in" ? "in" : "neutral"} />
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.subtitle}>
          {[formatRowDate(m.date), context].filter(Boolean).join(" • ")}
        </span>
      </span>
      <span className={styles.amountCol}>
        <span className={`money ${styles.amount} ${tone === "in" ? "money-in" : ""}`}>
          {data.fmt(shown, { signed: delta !== undefined ? shown > 0 : flow === "in" })}
        </span>
        {aside && <span className={`money ${styles.aside}`}>{aside}</span>}
      </span>
    </button>
  );
}
