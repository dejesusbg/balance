import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import localFont from "next/font/local";
import { t } from "@/i18n";
import { AppDataProvider } from "@/components/AppData";
import { AppShell } from "@/components/AppShell";
import { FeedbackProvider } from "@/components/Feedback";
import { QuickAddProvider } from "@/components/quick-add/QuickAdd";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

// Self-hosted at build time, so it works offline.
const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

// Hanken's "•" is a square. This one-glyph font goes first and draws it round
// (hidden amounts, row separators); everything else falls through to Hanken.
const dot = localFont({
  src: "../theme/dot.woff2",
  variable: "--font-dot",
  weight: "100 900",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+2022" }],
});

export const metadata: Metadata = {
  title: t.app.name,
  description: t.app.description,
  appleWebApp: { capable: true, title: t.app.name, statusBarStyle: "default" },
  icons: { icon: { url: "/icon.svg", type: "image/svg+xml" }, apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${dot.variable} ${hanken.variable}`}>
      <body>
        <AppDataProvider>
          <FeedbackProvider>
            <QuickAddProvider>
              <AppShell>{children}</AppShell>
            </QuickAddProvider>
          </FeedbackProvider>
        </AppDataProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
