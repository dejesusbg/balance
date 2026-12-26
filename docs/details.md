# How Balance works inside

[Back to the README](../README.md)

- **Next.js 16** with `output: "export"`, so it's plain HTML/JS and needs no server.
- **Dexie** over IndexedDB, with schema versions and migrations (backups from older versions migrate too).
- **Workbox** service worker generated after the build, so every screen works offline.
- **Vitest** for the logic. Balances are never stored: they're derived from movements, and the tests check that every balance always equals the sum of its movements.
- Visual design adapted from a design system made in Claude Design ([notes](design.md)), with dark mode and colors checked for color blindness.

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
npm test        # 117 tests for the money logic
npm run build   # static site in out/, with the offline service worker
```

It's a static export, so any static host works. Netlify reads `netlify.toml` and needs no setup.
