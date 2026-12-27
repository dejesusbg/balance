# How Balance works inside

[Back to the README](../README.md)

- **Next.js 16** with `output: "export"`, so it's plain HTML/JS and needs no server.
- **Dexie** over IndexedDB, with schema versions and migrations (backups from older versions migrate too).
- **Workbox** service worker generated after the build, so every screen works offline.
- **Vitest** for the logic. Balances are never stored: they're derived from movements, and the tests check that every balance always equals the sum of its movements.
- Light-only visual design inspired by the Nu app, with a sidebar layout on desktop (from 900px) and chart colors checked for color blindness.

```
src/domain/   pure, tested logic: ledger, debts (FIFO), reports, tithing, health rules
src/db/       schema, migrations, backups, sample data
src/app/      screens
src/i18n/     every UI string, in one file
```

## Run it yourself

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # 111 tests for the money logic
npm run build   # static site in out/, with the offline service worker
```

It's a static export, so any static host works. Netlify reads `netlify.toml` and needs no setup.
