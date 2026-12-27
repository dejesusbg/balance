"use client";

import {
  CircleDollarSign,
  CloudUpload,
  Database,
  FileSpreadsheet,
  FolderOpen,
  HardDrive,
  Save,
  ScanHeart,
  ShieldCheck,
  Trash2,
  UserRound,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAppData } from "@/components/AppData";
import { useFeedback } from "@/components/Feedback";
import { TopBar } from "@/components/TopBar";
import { Button, ChipGroup } from "@/components/ui";
import { IconCircle, MenuRow, Tile } from "@/components/ui/blocks";
import { Sheet } from "@/components/ui/Sheet";
import { loadSampleData, resetAll } from "@/db/admin";
import { exportBackup, exportCsv, InvalidBackup, parseBackup, restoreBackup } from "@/db/backup";
import { updateSettings } from "@/db/repo";
import type { CurrencyConfig } from "@/domain/types";
import { t } from "@/i18n";
import { formatDayHeader, formatLongDate } from "@/lib/dates";
import { persistState, requestPersist, type PersistState } from "@/lib/storage";
import styles from "./ajustes.module.css";

const CURRENCIES: CurrencyConfig[] = [
  { code: "COP", symbol: "$", locale: "es-CO" },
  { code: "USD", symbol: "US$", locale: "es-CO" },
  { code: "EUR", symbol: "€", locale: "es-CO" },
];
const currencyLabel = (c: CurrencyConfig) => `${c.code} (${c.symbol})`;

type OpenSheet = "backup" | "storage" | "currency" | "data";

export default function SettingsPage() {
  const data = useAppData();
  const { confirm, toast } = useFeedback();
  const fileRef = useRef<HTMLInputElement>(null);
  const [persist, setPersist] = useState<PersistState | null>(null);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    persistState().then(setPersist);
  }, []);

  if (!data) return null;
  const { settings } = data;
  const lastBackup = settings.lastExportAt
    ? t.backup.last(formatDayHeader(settings.lastExportAt))
    : t.backup.never;

  const open = (next: OpenSheet) => {
    setImportError(null);
    setSheet(next);
  };
  // Toasts sit under an open dialog, so every action closes its sheet first.
  const finish = (message: string) => {
    setSheet(null);
    toast(message);
  };

  async function saveBackup() {
    if (await exportBackup()) finish(t.backup.saved);
  }

  async function run(message: string, action: () => Promise<void>) {
    if (!(await confirm(message, { danger: true }))) return;
    await action();
    finish(t.settings.done);
  }

  async function importFile(file: File) {
    setImportError(null);
    try {
      const backup = parseBackup(await file.text());
      const when = backup.exportedAt ? formatLongDate(backup.exportedAt) : file.name;
      if (!(await confirm(t.backup.importConfirm(when), { danger: true }))) return;
      await restoreBackup(backup);
      finish(t.backup.imported);
    } catch (e) {
      if (!(e instanceof InvalidBackup)) throw e;
      setImportError(e.message === "newer version" ? t.backup.newer : t.backup.invalid);
    }
  }

  return (
    <>
      <TopBar root icon="close" />
      <h1 className={`page-title ${styles.title}`}>{t.settings.title}</h1>

      <div className={styles.columns}>
        <div className={styles.profile}>
          <IconCircle icon={UserRound} tone="brand" />
          <div>
            <div className={styles.profileName}>{t.app.name}</div>
            <div className={styles.profileSub}>{t.settings.movementsHere(data.movements.length)}</div>
          </div>
        </div>
        <div className={styles.tile}>
          <Tile icon={CloudUpload} title={t.backup.save} sub={lastBackup} onClick={saveBackup} />
        </div>
      </div>

      <div className={`${styles.columns} ${styles.menus}`}>
        <div>
          <MenuRow href="/cuentas" icon={Wallet} title={t.settings.accounts} sub={t.settings.accountsHint} />
          <MenuRow href="/personas" icon={UsersRound} title={t.settings.people} sub={t.settings.peopleHint} />
          <MenuRow href="/diezmo" icon={ScanHeart} title={t.settings.tithing} sub={t.settings.tithingHint} />
        </div>
        <div>
          <MenuRow
            icon={Save}
            title={t.backup.title}
            sub={t.backup.menuHint}
            onClick={() => open("backup")}
          />
          <MenuRow
            icon={HardDrive}
            title={t.backup.storage}
            sub={t.backup.storageShort[persist ?? "unsupported"]}
            onClick={() => open("storage")}
          />
          <MenuRow
            icon={CircleDollarSign}
            title={t.settings.currency}
            sub={currencyLabel(settings.currency)}
            onClick={() => open("currency")}
          />
          <MenuRow
            icon={Database}
            title={t.settings.data}
            sub={t.settings.loadSample}
            onClick={() => open("data")}
          />
          <MenuRow
            icon={Trash2}
            tone="danger"
            title={t.settings.resetAll}
            onClick={() => run(t.settings.resetAllConfirm, resetAll)}
          />
        </div>
      </div>

      {/* Outside the sheet, so picking a file never depends on it being open. */}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) importFile(file);
        }}
      />

      <Sheet open={sheet === "backup"} onClose={() => setSheet(null)} title={t.backup.title}>
        <div className={styles.sheet}>
          <p className={styles.hint}>{t.backup.why}</p>
          <p className={styles.status}>{lastBackup}</p>
          <div className={styles.buttons}>
            <Button full icon={CloudUpload} onClick={saveBackup}>
              {t.backup.save}
            </Button>
            <Button full variant="secondary" icon={FolderOpen} onClick={() => fileRef.current?.click()}>
              {t.backup.import}
            </Button>
            {importError && (
              <p className={styles.error} role="alert">
                {importError}
              </p>
            )}
            <Button full variant="secondary" icon={FileSpreadsheet} onClick={() => exportCsv()}>
              {t.backup.csv.export}
            </Button>
          </div>
        </div>
      </Sheet>

      <Sheet open={sheet === "storage"} onClose={() => setSheet(null)} title={t.backup.storage}>
        <div className={styles.sheet}>
          <p className={styles.hint}>
            {persist === "persisted"
              ? t.backup.storagePersisted
              : persist === "not-persisted"
                ? t.backup.storageNotPersisted
                : t.backup.storageUnknown}
          </p>
          {persist === "not-persisted" && (
            <Button full icon={ShieldCheck} onClick={async () => setPersist(await requestPersist())}>
              {t.backup.storageRequest}
            </Button>
          )}
        </div>
      </Sheet>

      <Sheet open={sheet === "currency"} onClose={() => setSheet(null)} title={t.settings.currency}>
        <div className={styles.sheet}>
          <p className={styles.hint}>{t.settings.currencyHint}</p>
          <ChipGroup
            label={t.settings.currency}
            wrap
            options={CURRENCIES.map((c) => ({ value: c.code, label: currencyLabel(c) }))}
            value={settings.currency.code}
            onChange={(code) => updateSettings({ currency: CURRENCIES.find((c) => c.code === code)! })}
          />
        </div>
      </Sheet>

      <Sheet open={sheet === "data"} onClose={() => setSheet(null)} title={t.settings.data}>
        <div className={styles.sheet}>
          <p className={styles.hint}>{t.settings.loadSampleHint}</p>
          <Button full icon={Database} onClick={() => run(t.settings.loadSampleConfirm, () => loadSampleData())}>
            {t.settings.loadSample}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
