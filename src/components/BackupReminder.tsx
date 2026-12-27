"use client";

import { CloudUpload, X } from "lucide-react";
import { useState } from "react";
import { exportBackup } from "@/db/backup";
import { updateSettings } from "@/db/repo";
import { t } from "@/i18n";
import { useAppData } from "./AppData";
import { useFeedback } from "./Feedback";
import { IconButton } from "./ui";
import styles from "./BackupReminder.module.css";

const DAY = 86_400_000;
/** Remind when the last backup is at least this old. */
export const BACKUP_REMINDER_DAYS = 7;

/**
 * Card on Inicio's hero: data only lives on this device, so nudge to save a
 * copy weekly. Tapping it saves; the X hides it until tomorrow. `className`
 * is the look of the hero cards it sits next to.
 */
export function BackupReminder({ className }: { className: string }) {
  const data = useAppData();
  const { toast } = useFeedback();
  const [now] = useState(() => Date.now());
  if (!data || data.movements.length === 0) return null;

  const { lastExportAt, backupSnoozedUntil } = data.settings;
  const days = lastExportAt ? Math.floor((now - lastExportAt) / DAY) : null;
  const due = days === null || days >= BACKUP_REMINDER_DAYS;
  if (!due || (backupSnoozedUntil && backupSnoozedUntil > now)) return null;

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={className}
        onClick={async () => {
          if (await exportBackup()) toast(t.backup.saved);
        }}
      >
        <CloudUpload size={24} aria-hidden />
        <span>{t.backup.reminderShort(days)}</span>
      </button>
      <IconButton
        icon={X}
        label={t.backup.later}
        size={40}
        iconSize={22}
        className={styles.later}
        onClick={() => updateSettings({ backupSnoozedUntil: Date.now() + DAY })}
      />
    </div>
  );
}
