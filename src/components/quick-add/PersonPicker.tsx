"use client";

import { useState } from "react";
import type { ID, Person } from "@/domain/types";
import { t } from "@/i18n";
import { Avatar } from "../ui/Avatar";
import { SearchField } from "../ui/blocks";
import styles from "./PersonPicker.module.css";

/** With more people than this, a search box appears above the row. */
const SEARCH_FROM = 9;

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Row of avatars with the name below; scrolls on phones, wraps on desktop. */
export function PersonPicker({
  people,
  value,
  onChange,
}: {
  people: Person[];
  value: ID | undefined;
  onChange: (id: ID) => void;
}) {
  const [query, setQuery] = useState("");
  const shown = people.filter((p) => p.id === value || plain(p.name).includes(plain(query.trim())));
  return (
    <>
      {people.length >= SEARCH_FROM && (
        <SearchField
          label={t.quickAdd.searchPerson}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          // Enter here would save the movement.
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        />
      )}
      <div role="radiogroup" aria-label={t.quickAdd.person} className={styles.people}>
        {shown.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={value === p.id}
            className={styles.person}
            onClick={() => onChange(p.id)}
          >
            <span className={styles.ring}>
              <Avatar name={p.name} size={56} />
            </span>
            <span className={styles.name}>{p.name}</span>
          </button>
        ))}
      </div>
    </>
  );
}
