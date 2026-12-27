import type { ReactNode } from "react";
import styles from "./QuickAdd.module.css";

/** Bar of a full-screen flow: one icon button each side, centered title. */
export function FlowBar({ title, left, right }: { title: string; left: ReactNode; right?: ReactNode }) {
  return (
    <header className={styles.bar}>
      {left}
      <h2 className={styles.title}>{title}</h2>
      {right}
    </header>
  );
}
