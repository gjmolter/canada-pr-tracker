# Permanent Residency Tracker

## Runtime and checks

Use Node.js 26 (`nvm use`) and Bun with the committed text lockfile. The upgrade was checked with Bun 1.3.14.

```bash
bun install --frozen-lockfile
bun run lint
bun run typecheck
bun run test
bun run build
```

The regression tests preserve the existing date-counting model, trip boundaries and backup format. Run them with `TZ=America/Vancouver` when checking daylight-saving behavior. Browser storage uses the existing `canada-stay-tracker-v1` key.

The cross-spawn and source-map-js overrides keep the compatible security fixes selected until their upstream dependency requirements advance. Remove them only after confirming the resolved dependency graph remains patched.

A tiny **Next.js** app that helps you sketch and plan your **PR maintenance** (730 days in rolling 1825-day windows) and **citizenship physical presence** (1095 days, with half credit for eligible pre-PR time in Canada, capped at 365). You add your important dates and trips; the app does the counting.

![A screenshot of the app's interface](public/screenshot.png)

## Run it locally

```bash
bun i
bun dev
```

Open the URL the terminal prints (usually `http://localhost:3000`).

```bash
bun build   # production check
bun start   # run production build
```

## Your data

Everything is stored in **your browser** (`localStorage`). There is no server or account. Use **Export** in the app if you want a backup JSON file.

## Disclaimer

This is a **planning tool**, not legal advice. IRCC rules and your situation can differ. Check official sources when it matters.
