import { useId } from "react";
import type { AppData } from "@/components/AppData";
import { ChipGroup, Field, inputClass } from "@/components/ui";
import { OPTIONS_BY_SIDE, SIDES, type EntryOption, type Side } from "@/domain/entry";
import { SPEND_BUCKETS, type MovementFilter, type SpendBucket } from "@/domain/query";
import { t } from "@/i18n";
import { fromDateInput, toDateInput } from "@/lib/dates";
import styles from "./movimientos.module.css";

const ALL = "all";
const allOption = { value: ALL, label: t.movements.all };

/** Everything but the text, which is always on screen. */
export const NO_DETAILS = {
  side: undefined,
  options: undefined,
  accountId: undefined,
  personId: undefined,
  spend: undefined,
  from: undefined,
  to: undefined,
} satisfies Partial<MovementFilter>;

export const countDetails = (f: MovementFilter) =>
  (Object.keys(NO_DETAILS) as (keyof typeof NO_DETAILS)[]).filter((k) => f[k] !== undefined).length;

/** Detailed filters: a sheet on phones, a side panel on wide screens. */
export function Filters({
  data,
  filter,
  set,
}: {
  data: AppData;
  filter: MovementFilter;
  set: (patch: Partial<MovementFilter>) => void;
}) {
  const id = useId();
  const options = filter.side ? OPTIONS_BY_SIDE[filter.side] : SIDES.flatMap((v) => OPTIONS_BY_SIDE[v]);
  const option = filter.options?.[0];
  // Only expenses have a kind; any other choice hides it and drops it.
  const canSpend = (side?: Side, o?: EntryOption) => (o ? o === "expense" : !side || side === "out");
  return (
    <div className={styles.filters}>
      <Field label={t.movements.side}>
        <ChipGroup
          label={t.movements.side}
          wrap
          options={[allOption, ...SIDES.map((v) => ({ value: v, label: t.side[v] }))]}
          value={filter.side ?? ALL}
          onChange={(v) => {
            const side = v === ALL ? undefined : (v as Side);
            set({ side, options: undefined, ...(canSpend(side) ? {} : { spend: undefined }) });
          }}
        />
      </Field>
      <Field label={t.movements.option}>
        <ChipGroup
          label={t.movements.option}
          wrap
          options={[allOption, ...options.map((o) => ({ value: o, label: t.entryOption[o] }))]}
          value={option ?? ALL}
          onChange={(v) => {
            const o = v === ALL ? undefined : (v as EntryOption);
            set({ options: o && [o], ...(canSpend(filter.side, o) ? {} : { spend: undefined }) });
          }}
        />
      </Field>
      {canSpend(filter.side, option) && (
        <Field label={t.movements.spend}>
          <ChipGroup
            label={t.movements.spend}
            wrap
            options={[allOption, ...SPEND_BUCKETS.map((b) => ({ value: b, label: t.spend[b] }))]}
            value={filter.spend ?? ALL}
            onChange={(v) => set({ spend: v === ALL ? undefined : (v as SpendBucket) })}
          />
        </Field>
      )}
      <Field label={t.movements.account}>
        <ChipGroup
          label={t.movements.account}
          wrap
          options={[allOption, ...data.accounts.map((a) => ({ value: a.id, label: a.name }))]}
          value={filter.accountId ?? ALL}
          onChange={(v) => set({ accountId: v === ALL ? undefined : v })}
        />
      </Field>
      <Field label={t.movements.person}>
        <ChipGroup
          label={t.movements.person}
          wrap
          options={[allOption, ...data.people.map((p) => ({ value: p.id, label: p.name }))]}
          value={filter.personId ?? ALL}
          onChange={(v) => set({ personId: v === ALL ? undefined : v })}
        />
      </Field>
      <div className={styles.dates}>
        <Field label={t.movements.from} htmlFor={`${id}from`}>
          <input
            id={`${id}from`}
            type="date"
            className={inputClass}
            value={filter.from !== undefined ? toDateInput(filter.from) : ""}
            onChange={(e) => set({ from: e.target.value ? fromDateInput(e.target.value) : undefined })}
          />
        </Field>
        <Field label={t.movements.to} htmlFor={`${id}to`}>
          <input
            id={`${id}to`}
            type="date"
            className={inputClass}
            value={filter.to !== undefined ? toDateInput(filter.to) : ""}
            onChange={(e) => set({ to: e.target.value ? fromDateInput(e.target.value, true) : undefined })}
          />
        </Field>
      </div>
    </div>
  );
}
