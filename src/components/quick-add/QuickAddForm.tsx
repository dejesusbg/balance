"use client";

import { ChevronLeft, Pencil, Trash2, Wallet, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { deleteMovement, saveMovement, undo, ValidationFailed, type MovementInput } from "@/db/repo";
import { accountBalanceAt, accountBalances, previewPersonBalance } from "@/domain/ledger";
import {
  entryOf,
  hasMethod,
  OPTIONS_BY_SIDE,
  sideOf,
  toMovementShape,
  type EntryOption,
  type PaymentMethod,
  type Side,
} from "@/domain/entry";
import { parseAmount } from "@/domain/money";
import { isTithe, titheOf } from "@/domain/tithing";
import type { ID } from "@/domain/types";
import { t } from "@/i18n";
import { formatRowDate } from "@/lib/dates";
import { useAppData, type AppData } from "../AppData";
import { useFeedback } from "../Feedback";
import { Button, ChipGroup, ChoiceCards, Field, IconButton, inputClass, Toggle } from "../ui";
import { AmountStep } from "./AmountStep";
import { FlowBar } from "./FlowBar";
import { PersonPicker } from "./PersonPicker";
import { revealChosen } from "./revealChosen";
import styles from "./QuickAdd.module.css";

interface FormState {
  /** What happened; its side (＋/−/⇄) and the stored type follow from it. */
  option: EntryOption;
  /** "Me pagaron" / "Pagué": with money or in kind. */
  method: PaymentMethod;
  /** For adjustments: the real balance typed by the user. */
  amount: number;
  accountId?: ID;
  toAccountId?: ID;
  personId?: ID;
  /** "Motivo", in the user's own words. */
  note: string;
  fee: number;
  /** Payment of a debt from before the app. */
  priorDebt: boolean;
  /** Income: "Añadir al diezmo". */
  tithe: boolean;
  /** Expense: "Fue importante". */
  essential: boolean;
  /** Expense: "Es diezmo". */
  isTithe: boolean;
}

export type QuickAddPreset = Partial<FormState>;

/** Read at save time (event handlers), never during render. */
const currentTime = () => Date.now();

const PERSON_OPTIONS: EntryOption[] = ["borrow", "repaidMe", "forgivenMe", "lend", "iPaid", "iForgave"];

function initialState(data: AppData, editId?: ID, preset?: QuickAddPreset): FormState {
  const editing = editId ? data.movements.find((m) => m.id === editId) : undefined;
  if (editing) {
    const fee = editing.type === "transfer" && editing.linkedId
      ? (data.movements.find((m) => m.id === editing.linkedId)?.amount ?? 0)
      : 0;
    const { option, method } = entryOf(editing);
    return {
      option,
      method,
      amount: editing.type === "adjustment" ? (editing.targetBalance ?? 0) : editing.amount,
      accountId: editing.accountId,
      toAccountId: editing.toAccountId,
      personId: editing.personId,
      note: editing.note,
      fee,
      priorDebt: Boolean(editing.priorDebt),
      tithe: Boolean(editing.tithe),
      essential: Boolean(editing.essential),
      isTithe: isTithe(editing),
    };
  }
  const active = data.accounts.filter((a) => !a.archived);
  const last = data.settings.lastUsed;
  const accountId =
    active.find((a) => a.id === last.accountId)?.id ?? active[0]?.id;
  // Start on the last everyday option (never on Ajuste).
  const lastOption = last.type && last.type !== "adjustment" ? entryOf({ type: last.type }).option : "expense";
  const state: FormState = {
    option: lastOption,
    method: "money",
    amount: 0,
    accountId,
    note: "",
    fee: 0,
    priorDebt: false,
    // Remember the last choice; tithing is on until the user says otherwise.
    tithe: last.tithe ?? true,
    essential: false,
    isTithe: false,
    ...preset,
  };
  // The preset may bring its own accounts: a transfer needs two different
  // ones, so the side it didn't choose gives way.
  const otherThan = (id?: ID) => active.find((a) => a.id !== id)?.id;
  if (state.toAccountId && state.toAccountId === state.accountId && !preset?.accountId) {
    state.accountId = otherThan(state.toAccountId);
  } else if (!state.toAccountId || state.toAccountId === state.accountId) {
    state.toAccountId = otherThan(state.accountId);
  }
  return state;
}

export function QuickAddForm({
  editId,
  preset,
  onDone,
}: {
  editId?: ID;
  preset?: QuickAddPreset;
  onDone: () => void;
}) {
  const data = useAppData()!;
  const { toast, confirm } = useFeedback();
  const [s, setS] = useState<FormState>(() => initialState(data, editId, preset));
  const [editing] = useState(() => (editId ? data.movements.find((m) => m.id === editId) : undefined));
  // The date is when it's registered: now, or then if it already was. It's
  // shown but can't be changed; a new one is stamped when saving.
  const [date] = useState(() => editing?.date ?? Date.now());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Step 1: what happened + amount (keypad). Step 2: details (no keypad).
  // Editing opens on the details; the amount is one tap away.
  const [step, setStep] = useState<1 | 2>(editId ? 2 : 1);

  const set = (patch: Partial<FormState>) => {
    setError(null);
    setS((prev) => ({ ...prev, ...patch }));
  };

  const shape = toMovementShape(s);
  const type = shape.type;

  const side = sideOf(s.option);

  const changeOption = (option: EntryOption) => {
    if (option === s.option) return;
    const patch: Partial<FormState> = { option, method: "money" };
    if (option === "transfer" && s.toAccountId === s.accountId) {
      patch.toAccountId = data.accounts.find((a) => !a.archived && a.id !== s.accountId)?.id;
    }
    set(patch);
  };
  const changeSide = (next: Side) => next !== side && changeOption(OPTIONS_BY_SIDE[next][0]);

  const activeAccounts = data.accounts.filter(
    (a) => !a.archived || a.id === s.accountId || a.id === s.toAccountId,
  );
  const activePeople = data.people.filter((p) => !p.archived || p.id === s.personId);
  // The app records a transfer's fee itself, so it can't be a tithe.
  const isFee = editing?.purpose === "fee";

  const isAdjustment = s.option === "adjustment";
  const needsPerson = PERSON_OPTIONS.includes(s.option);
  const isForgiveness = s.option === "forgivenMe" || s.option === "iForgave";
  // In-kind payments and forgiveness don't touch accounts.
  const usesAccount = type !== "settlement";
  const canBePriorDebt = hasMethod(s.option);

  const balances = useMemo(
    () => accountBalances(data.accounts, data.movements),
    [data.accounts, data.movements],
  );

  // Show how the person's balance changes, and warn when a repayment
  // overshoots the recorded debt (usually an unrecorded older debt).
  const personPreview = useMemo(() => {
    if (!needsPerson || !s.personId || s.amount <= 0) return null;
    const person = data.personById.get(s.personId);
    if (!person) return null;
    const draft = {
      ...shape,
      id: editId ?? "draft",
      amount: s.amount,
      date,
      accountId: s.accountId,
      personId: s.personId,
      priorDebt: canBePriorDebt && s.priorDebt,
      note: "",
      createdAt: 0,
      updatedAt: 0,
    };
    return { name: person.name, ...previewPersonBalance(person, data.movements, draft, editId) };
  }, [needsPerson, canBePriorDebt, shape, s, data, editId, date]);

  // Adjustment: compare the typed real balance with what the app computes.
  const adjustment = useMemo(() => {
    if (!isAdjustment || !s.accountId) return null;
    const account = data.accountById.get(s.accountId);
    if (!account) return null;
    const others = data.movements.filter((m) => m.id !== editId);
    const current = accountBalanceAt(account, others, date);
    return { current, delta: s.amount - current };
  }, [isAdjustment, s.accountId, s.amount, data, editId, date]);

  // Step 2 opens with the keyboard on its fields, and with every selected
  // card, person or chip in view even if its row has to scroll.
  const fieldsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fields = fieldsRef.current;
    if (!fields) return;
    // In edit mode the dialog opens after this effect; it honors autofocus.
    fields.setAttribute("autofocus", "");
    fields.focus({ preventScroll: true });
    return revealChosen(fields);
  }, [step]);

  async function save() {
    const input: MovementInput = {
      ...shape,
      amount: isAdjustment ? (adjustment?.delta ?? 0) : s.amount,
      date: editing?.date ?? currentTime(),
      accountId: usesAccount ? s.accountId : undefined,
      toAccountId: type === "transfer" ? s.toAccountId : undefined,
      personId: needsPerson ? s.personId : undefined,
      targetBalance: isAdjustment ? s.amount : undefined,
      priorDebt: canBePriorDebt && s.priorDebt,
      tithe: type === "income" && s.tithe,
      essential: s.essential,
      purpose: isFee ? "fee" : s.isTithe ? "tithing" : undefined,
      note: s.note,
      fee: type === "transfer" ? s.fee : 0,
    };
    setBusy(true);
    try {
      const res = await saveMovement(input, editId);
      onDone();
      toast(editId ? t.quickAdd.updated : t.quickAdd.saved, { onUndo: () => undo(res.undo) });
    } catch (e) {
      if (e instanceof ValidationFailed) {
        const first = e.errors[0];
        setError(isAdjustment && first === "amountRequired" ? t.accounts.noChange : t.errors[first]);
      } else {
        throw e;
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editId) return;
    const ok = await confirm(t.quickAdd.deleteConfirm, {
      confirmLabel: t.quickAdd.delete,
      danger: true,
    });
    if (!ok) return;
    const token = await deleteMovement(editId);
    onDone();
    toast(t.quickAdd.deleted, { onUndo: () => undo(token) });
  }

  const accountOptions = activeAccounts.map((a) => ({
    value: a.id,
    title: a.name,
    sub: data.fmt(balances.get(a.id) ?? 0),
    icon: Wallet,
  }));
  const signed = !isAdjustment && s.amount > 0 && side !== "move" ? (side === "in" ? "+" : "−") : "";
  const amountText = `${signed}${data.fmt(s.amount, { reveal: true })}`;
  const canContinue = isAdjustment || s.amount > 0;
  const title = editId ? t.quickAdd.titleEdit : t.quickAdd.titleNew;

  if (step === 1) {
    return (
      <AmountStep
        title={title}
        option={s.option}
        onSide={changeSide}
        onOption={changeOption}
        amountText={amountText}
        onAmount={(update) => {
          setError(null);
          setS((prev) => ({ ...prev, amount: update(prev.amount) }));
        }}
        canContinue={canContinue}
        onNext={() => setStep(2)}
        onClose={onDone}
      />
    );
  }

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <FlowBar
        title={title}
        left={
          <IconButton icon={ChevronLeft} iconSize={34} label={t.quickAdd.backToAmount} onClick={() => setStep(1)} />
        }
        right={<IconButton icon={X} iconSize={30} label={t.quickAdd.close} onClick={onDone} />}
      />

      <div ref={fieldsRef} tabIndex={-1} className={styles.scroll}>
        {/* Tapping the summary also goes back to change the amount or option. */}
        <button type="button" className={styles.summary} onClick={() => setStep(1)}>
          <span className={styles.label}>{t.entryOption[s.option]}</span>
          <strong className={`money ${side === "in" ? "money-in" : ""}`}>{amountText}</strong>
          <Pencil size={20} aria-hidden />
        </button>

        {needsPerson && (
          <Field label={t.quickAdd.person}>
            {activePeople.length ? (
              <PersonPicker
                people={activePeople}
                value={s.personId}
                onChange={(personId) => set({ personId })}
              />
            ) : (
              <p className={styles.help}>{t.quickAdd.noPeople}</p>
            )}
          </Field>
        )}

        {personPreview && (
          <div className={personPreview.overshoots ? styles.warning : styles.hint} role="status">
            {personPreview.name}:{" "}
            {t.quickAdd.personState(Math.sign(personPreview.before), data.fmt(Math.abs(personPreview.before), { reveal: true }))}
            {" → "}
            <strong>
              {t.quickAdd.personState(Math.sign(personPreview.after), data.fmt(Math.abs(personPreview.after), { reveal: true }))}
            </strong>
            {personPreview.overshoots && <p>{t.quickAdd.overshoot(personPreview.name)}</p>}
          </div>
        )}

        {canBePriorDebt && personPreview && (personPreview.overshoots || s.priorDebt) && (
          <Toggle
            checked={s.priorDebt}
            onChange={(priorDebt) => set({ priorDebt })}
            title={t.quickAdd.priorDebt}
            hint={t.quickAdd.priorDebtHint(personPreview.name)}
          />
        )}

        {hasMethod(s.option) && (
          <Field label={t.paymentMethod.label}>
            <ChipGroup
              label={t.paymentMethod.label}
              options={(["money", "goods"] as const).map((m) => ({ value: m, label: t.paymentMethod[m] }))}
              value={s.method}
              onChange={(method) => set({ method })}
            />
            {s.method === "goods" && <span className={styles.help}>{t.paymentMethod.goodsHint}</span>}
          </Field>
        )}

        {isForgiveness && <p className={styles.help}>{t.forgivenHint}</p>}

        {usesAccount && (
          <div className={styles.cards}>
            <Field label={type === "transfer" ? t.quickAdd.fromAccount : t.quickAdd.account}>
              <ChoiceCards
                label={type === "transfer" ? t.quickAdd.fromAccount : t.quickAdd.account}
                options={accountOptions}
                value={s.accountId}
                onChange={(accountId) =>
                  set({
                    accountId,
                    ...(s.toAccountId === accountId
                      ? { toAccountId: activeAccounts.find((a) => a.id !== accountId)?.id }
                      : {}),
                  })
                }
              />
            </Field>
          </div>
        )}

        {adjustment && (
          <div className={styles.hint}>
            {t.quickAdd.currentBalance}: {data.fmt(adjustment.current, { reveal: true })} ·{" "}
            {t.quickAdd.difference}:{" "}
            <strong>{data.fmt(adjustment.delta, { signed: true, reveal: true })}</strong>
          </div>
        )}

        {type === "transfer" && (
          <div className={styles.cards}>
            <Field label={t.quickAdd.toAccount}>
              <ChoiceCards
                label={t.quickAdd.toAccount}
                options={accountOptions.filter((o) => o.value !== s.accountId)}
                value={s.toAccountId}
                onChange={(toAccountId) => set({ toAccountId })}
              />
            </Field>
          </div>
        )}

        {type === "expense" && (
          <div className={styles.checks}>
            <Toggle
              checked={s.essential && !s.isTithe}
              disabled={s.isTithe}
              onChange={(essential) => set({ essential })}
              title={t.quickAdd.essential}
              hint={t.quickAdd.essentialHint}
            />
            {!isFee && (
              <Toggle
                checked={s.isTithe}
                onChange={(isTithe) => set({ isTithe })}
                title={t.quickAdd.isTithe}
                hint={t.quickAdd.isTitheHint}
              />
            )}
          </div>
        )}

        {type === "income" && (
          <Toggle
            checked={s.tithe}
            onChange={(tithe) => set({ tithe })}
            title={t.quickAdd.tithe}
            hint={s.amount > 0 ? t.quickAdd.titheHint(data.fmt(titheOf(s.amount), { reveal: true })) : undefined}
          />
        )}

        {type === "transfer" && (
          <Field label={t.quickAdd.fee} htmlFor="qa-fee">
            <input
              id="qa-fee"
              inputMode="numeric"
              autoComplete="off"
              className={inputClass}
              value={s.fee ? data.fmt(s.fee, { reveal: true }) : ""}
              placeholder={data.fmt(0, { reveal: true })}
              onChange={(e) => set({ fee: parseAmount(e.target.value) })}
              aria-describedby="qa-fee-hint"
            />
            <span id="qa-fee-hint" className={styles.help}>
              {t.quickAdd.feeHint}
            </span>
          </Field>
        )}
        <Field label={t.quickAdd.note} htmlFor="qa-note">
          <input
            id="qa-note"
            className={inputClass}
            value={s.note}
            placeholder={t.quickAdd.notePlaceholder}
            onChange={(e) => set({ note: e.target.value })}
            maxLength={200}
            enterKeyHint="done"
          />
        </Field>
        <div>
          <div className={styles.label}>{t.quickAdd.date}</div>
          <div className={styles.date}>{formatRowDate(date)}</div>
        </div>
        {editId && (
          <Button variant="danger" full icon={Trash2} onClick={remove}>
            {t.quickAdd.delete}
          </Button>
        )}
      </div>

      <div className={styles.footer}>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" full disabled={busy}>
          {t.quickAdd.save}
        </Button>
      </div>
    </form>
  );
}
