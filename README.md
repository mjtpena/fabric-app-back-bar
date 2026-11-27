# Back Bar — Beverage Par Planner

Plan the bar from the guest list and an hour-by-hour demand curve, order in whole supplier cases with a safety buffer, and count pours on the night so you know which bottle runs dry and when.

![Screenshot](apps/back-bar/docs/screenshot.png)


## This repository

```text
apps/back-bar/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## 1. The problem & rules

Event bar orders are usually a guess: "a bottle per person" runs out of wine at 21:40 while leaving cartons of mixers untouched. Back Bar encodes hospitality beverage par and throughput math:
- **Demand curve:** `[2.0, 1.2, 1.0, ...]` drinks per drinker per hour (first-hour rush, then steady pour; partial final hours pro-rated).
- **Serves to units:** converts alcoholic mix, spirit-paired mixers (150 ml/serve), and soft/water (`0.25 × headcount/hr`) into bottles.
- **Buffer & whole cases:** 10% standard buffer (20% non-returnable mixers, 5% sale-or-return), minus on-hand stock, rounded up to whole `packSize` cases.
- **Throughput & ice:** `2.5` pours/min per bartender at 80% utilisation, plus `0.5 kg/guest + 0.3 kg/spirit serve` of ice.
- **Live burn:** 30-minute rolling pour rate projects stock-out time against close.

## 2. What it looks like

A warm timber-and-brass **Back Bar shelf** (SVG) with three lit glass shelves, per-kind bottle silhouettes, animated liquid levels, brass par ticks, actual-pour ghost lines, a mirror timeline scrubber, and a bar-top bartender & queue strip. Five lenses (`Remaining`, `Par vs on hand`, `Cost`, `Kind`, `Burn risk`), `View as` (`Bar manager` / `Bartender`), `Today` alerts, and an accessible `List` view.

Tools: **Par Sheet** (whole-case supplier order + CSV), **Speed Rail** (+1 / +5 pour logging), **Last Call** (stock-out forecast), **Ice Bin** (ice & cold-room plan), and **Bar Back** (end-of-night variance). Supports reduced motion and designed light/dark themes.

## 3. Prerequisites

- Microsoft Fabric Apps workload in a workspace on a capacity with Edit permission.
- Node.js 20+.

## 4. Run locally

```bash
# From repo root
npm install
cd apps/back-bar
npm run dev          # Demo mode with deterministic seed and persona switcher (port 5273)
npm run dev:fabric   # Against Fabric backend
```

## 5. Deploy

```bash
cd apps/back-bar
npx rayfin up --workspace-id <workspace-id>
```

## 6. Seed

```bash
npm run seed:fabric -- --admin-email you@org.com
```

## 7. How it works

| Entity | Purpose | Row-level security |
| --- | --- | --- |
| `BarPlan` | Event schedule, headcount, drink mix, bartender count | Read all authenticated; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `Product` | Beverage SKU, serve/unit ml, pack size, cost, on-hand | Read all authenticated; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `PourLog` | Live pour events logged during service | Read all authenticated; create/delete `claims.sub.eq(item.barSub)` |

Admin override and role checks (preventing bartenders from editing products) are enforced in `src/domain/store.ts`.

## 8. Known limits

- Admin override is enforced in the domain layer rather than the Rayfin policy DSL.
- Supplier CSV export is client-side only.

## 9. Later

- Direct supplier EDI/PO export and barcode bottle-weight scanning.

## 10. Gallery

**Title:** 12 Days of Fabric Apps: Day 5.1 – Back Bar

**Blurb:** Stop guessing the holiday bar order. Back Bar turns your guest list and hour-by-hour demand curve into whole supplier cases, checks first-hour bartender queues and ice weight, and lets bartenders log live pours on the night so you see which bottle runs dry before last call. Built with Fabric Apps for AI at Work.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
