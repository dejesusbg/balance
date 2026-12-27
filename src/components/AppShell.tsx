"use client";

import {
  ArrowLeftRight,
  ChartPie,
  HeartPulse,
  House,
  Plus,
  ScanHeart,
  Settings,
  UsersRound,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { t } from "@/i18n";
import wordmark from "../../design/wordmark.svg";
import { useQuickAdd } from "./quick-add/QuickAdd";
import { Button } from "./ui";
import styles from "./AppShell.module.css";

const ITEMS = [
  { href: "/", label: t.nav.home, icon: House },
  { href: "/movimientos", label: t.nav.movements, icon: ArrowLeftRight },
  { href: "/cuentas", label: t.settings.accounts, icon: Wallet },
  { href: "/personas", label: t.settings.people, icon: UsersRound },
  { href: "/reportes", label: t.nav.reports, icon: ChartPie },
  { href: "/salud", label: t.health.title, icon: HeartPulse },
  { href: "/diezmo", label: t.settings.tithing, icon: ScanHeart },
  { href: "/ajustes", label: t.nav.settings, icon: Settings },
];

/** Color at the top of each screen: purple hero, lavender band or white. */
const TOP_COLOR: Record<string, string> = { "/": "#820ad1", "/personas": "#f3ecff", "/reportes": "#f3ecff" };

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/**
 * Page frame. On phones there's no tab bar: Inicio is the hub, every other
 * screen has a TopBar with back and add. On desktop a sidebar replaces both.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { openNew } = useQuickAdd();
  return (
    <div className="app-shell">
      {/* The status bar takes the color of the screen under it. */}
      <meta name="theme-color" content={TOP_COLOR[pathname] ?? "#ffffff"} />
      <aside className={styles.sidebar}>
        <Link href="/" className={styles.brand} aria-label={t.app.name}>
          <Image src={wordmark} alt="" height={26} priority />
        </Link>
        <Button full icon={Plus} onClick={() => openNew()}>
          {t.quickAdd.openShort}
        </Button>
        <nav className={styles.nav} aria-label={t.nav.label}>
          {ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={styles.item}
              aria-current={isActive(pathname, href) ? "page" : undefined}
            >
              <Icon size={24} aria-hidden />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <main className="app-main">{children}</main>
    </div>
  );
}
