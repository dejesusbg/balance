"use client";

import {
  Archive,
  ArchiveRestore,
  Coins,
  HandHeart,
  HeartHandshake,
  Pencil,
  Sparkles,
  Undo2,
  Wallet,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useAppData } from "@/components/AppData";
import { useFeedback } from "@/components/Feedback";
import { MovementRow } from "@/components/MovementRow";
import { PersonFormSheet } from "@/components/PersonForm";
import { useQuickAdd } from "@/components/quick-add/QuickAdd";
import { TopBar } from "@/components/TopBar";
import { IconButton } from "@/components/ui";
import { BigAmount, CardList } from "@/components/ui/blocks";
import { Segmented } from "@/components/ui/Segmented";
import { ActionCircle, ActionRow } from "@/components/ui/ActionCircle";
import { Avatar } from "@/components/ui/Avatar";
import { updatePerson } from "@/db/repo";
import { personSummary, personTimeline } from "@/domain/people";
import type { QuickAddPreset } from "@/components/quick-add/QuickAddForm";
import { t } from "@/i18n";
import styles from "./detalle.module.css";

const HISTORY_LIMIT = 150;

export default function PersonDetailPage() {
  return (
    <Suspense>
      <PersonDetail />
    </Suspense>
  );
}

function PersonDetail() {
  const id = useSearchParams().get("id");
  const data = useAppData();
  const { openNew, openEdit } = useQuickAdd();
  const { confirm } = useFeedback();
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<"history" | "summary">("history");
  if (!data) return null;

  const person = id ? data.personById.get(id) : undefined;
  if (!person) {
    return (
      <>
        <TopBar fallback="/personas" />
        <p className="page muted">{t.people.notFound}</p>
      </>
    );
  }

  const summary = personSummary(person, data.movements);
  const timeline = personTimeline(person, data.movements);
  const sign = Math.sign(summary.balance);
  const stateText = (n: number) =>
    n === 0 ? t.people.state(0) : `${t.people.state(Math.sign(n))} ${data.fmt(Math.abs(n))}`;

  // One circle per thing that can happen with a person; "En especie" is
  // picked inside the form ("¿Cómo?").
  const actions: { icon: typeof Coins; label: string; preset: QuickAddPreset; brand?: boolean }[] = [
    { icon: Coins, label: t.entryOption.lend, preset: { option: "lend" }, brand: true },
    { icon: HandHeart, label: t.entryOption.borrow, preset: { option: "borrow" } },
    { icon: Undo2, label: t.entryOption.repaidMe, preset: { option: "repaidMe" } },
    { icon: Wallet, label: t.entryOption.iPaid, preset: { option: "iPaid" } },
    { icon: HeartHandshake, label: t.entryOption.iForgave, preset: { option: "iForgave" } },
    { icon: Sparkles, label: t.entryOption.forgivenMe, preset: { option: "forgivenMe" } },
  ];
  const lotById = new Map(summary.lots.map((l) => [l.movementId, l]));

  // Signed contributions, in the order money usually flows.
  const priorLines = [
    { label: t.people.summary.priorIn, value: summary.priorIn },
    { label: t.people.summary.priorOut, value: summary.priorOut },
  ].filter((l) => l.value !== 0);

  const lines = [
    { label: t.people.summary.opening, value: summary.opening },
    { label: t.people.summary.lent, value: summary.lent },
    { label: t.people.summary.paidMe, value: -summary.paidMe },
    { label: t.people.summary.kindIn, value: -summary.kindIn },
    { label: t.people.summary.borrowed, value: -summary.borrowed },
    { label: t.people.summary.iPaid, value: summary.iPaid },
    { label: t.people.summary.kindOut, value: summary.kindOut },
    { label: t.people.summary.forgivenIn, value: -summary.forgivenIn },
    { label: t.people.summary.forgivenOut, value: summary.forgivenOut },
  ].filter((l) => l.value !== 0);

  async function toggleArchive() {
    if (!person) return;
    if (!person.archived) {
      const message =
        summary.balance !== 0
          ? t.people.archiveWithBalance(stateText(summary.balance))
          : t.people.archiveConfirm;
      if (!(await confirm(message, { confirmLabel: t.people.archive }))) return;
    }
    await updatePerson(person.id, { archived: !person.archived });
  }

  return (
    <>
      <TopBar
        fallback="/personas"
        add={{ personId: person.id }}
        actions={
          <IconButton icon={Pencil} iconSize={22} label={t.people.edit} onClick={() => setEditing(true)} />
        }
      />
      <header className={styles.header}>
        <div className={styles.who}>
          <Avatar name={person.name} size={48} muted={person.archived} />
          <h1 className={styles.name}>{person.name}</h1>
        </div>
        <BigAmount
          label={sign === 0 ? t.people.summary.balance : t.people.state(sign)}
          tone={sign > 0 ? "in" : undefined}
        >
          {sign === 0 ? t.people.state(0) : data.fmt(Math.abs(summary.balance))}
        </BigAmount>
      </header>

      <div className={styles.actions}>
        <ActionRow>
          {!person.archived &&
            actions.map((a) => (
              <ActionCircle
                key={a.label}
                icon={a.icon}
                label={a.label}
                tone={a.brand ? "brand" : "neutral"}
                onClick={() => openNew({ ...a.preset, personId: person.id })}
              />
            ))}
          <ActionCircle
            icon={person.archived ? ArchiveRestore : Archive}
            label={person.archived ? t.people.unarchive : t.people.archive}
            onClick={toggleArchive}
          />
        </ActionRow>
      </div>

      <div className={styles.tabs}>
        <Segmented
          label={person.name}
          options={[
            { value: "history" as const, label: t.people.history },
            { value: "summary" as const, label: t.people.summary.title },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {/* Tabs up to 1100px; on wide screens both panels sit side by side. */}
      <div className="cols">
        <section className={styles.panel} data-active={tab === "history"}>
          <h2 className={`section-title ${styles.panelHead}`}>{t.people.history}</h2>
          {timeline.length === 0 && <p className={styles.note}>{t.people.noHistory}</p>}
          {timeline.slice(0, HISTORY_LIMIT).map(({ movement, delta, balance }) => {
            // Loans show what's still open; everything else the running balance.
            const lot = lotById.get(movement.id);
            const status = lot?.isLoan
              ? t.people.lotState(lot.remaining ? data.fmt(lot.remaining) : null)
              : stateText(balance);
            return (
              <MovementRow
                key={movement.id}
                movement={movement}
                data={data}
                delta={delta}
                neutralTone
                page={{ personId: person.id }}
                aside={status}
                onClick={() => openEdit(movement.id)}
              />
            );
          })}
          {summary.opening !== 0 && (
            <p className={styles.note}>
              {t.people.summary.opening}: {stateText(summary.opening)}
            </p>
          )}
        </section>

        <section className={styles.panel} data-active={tab === "summary"}>
          <h2 className={`section-title ${styles.panelHead}`}>{t.people.summary.title}</h2>
          {lines.length > 0 && (
            <div className={styles.lines}>
              <CardList label={t.people.summary.title}>
                {lines.map((l) => (
                  <li key={l.label} className={styles.line}>
                    <span>{l.label}</span>
                    <strong className="money">{data.fmt(l.value, { signed: true })}</strong>
                  </li>
                ))}
              </CardList>
            </div>
          )}
          {priorLines.length > 0 && (
            <p className={styles.note}>
              {priorLines.map((l) => `${l.label}: ${data.fmt(l.value)}`).join(" · ")}.{" "}
              {t.people.summary.priorHint}
            </p>
          )}
          {lines.length === 0 && <p className={styles.note}>{t.people.noHistory}</p>}
        </section>
      </div>

      <PersonFormSheet open={editing} person={person} onClose={() => setEditing(false)} />
    </>
  );
}
