# Khedmty POS

Arabic-first point of sale for Egyptian retail: cashier screen, invoices, stock, purchases, expenses, cash shifts and store reports.

Live: https://khedmty-swart.vercel.app

## What this repository is right now

The POS is the product. It runs on the `pos-complete-rebuild` branch, and `main` still holds the older freelance-services marketplace, which the POS does not use.

Two things follow from that, and they are worth knowing before changing anything:

- The app only admits the three POS roles (`SUPER_ADMIN`, `STORE_MANAGER`, `CASHIER`). `getCurrentUser` in `src/lib/auth.ts` returns null for customers and providers, so the marketplace pages that are still in the tree cannot be reached at runtime.
- `src/app/page.tsx` sends the root URL into the POS.

See `docs/pos-architecture.md` for the route map, the data model and the known gaps.

## Stack

- Next.js 15 (App Router), React 19, TypeScript
- Prisma 6 against Postgres (Supabase)
- Tailwind CSS 4
- Cookie sessions signed with `jose` (HS256), 7 day expiry
- bcrypt for passwords, `@simplewebauthn` for passkeys, Nodemailer for mail

## Running it

```bash
npm install
cp env.example .env.local     # then fill in the values
npm run dev
```

`env.example` lists every variable. The ones without which the app cannot start are `DATABASE_URL` and `AUTH_SECRET` (at least 32 characters, checked at runtime).

```bash
npm run build      # prisma generate, schema bootstrap scripts, next build
npm run start      # serve a production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm test           # node --test tests/*.test.mjs
```

`npm run build` runs `scripts/ensure-schema.mjs`, `scripts/ensure-pos-schema.mjs` and `scripts/ensure-pos-expenses.mjs` before building. Those scripts create tables with raw SQL and are the reason the build needs a reachable database. Read `docs/pos-architecture.md` before changing the schema.

## Layout

```
src/app/pos/            POS screens (dashboard, sales, cash, products, categories,
                        inventory, purchases, expenses, suppliers, reports, staff, settings)
src/app/api/pos/        POS route handlers, one folder per resource
src/components/pos-*    Client components for those screens
src/lib/auth.ts         Session creation and the current-user lookup
src/lib/prisma.ts       Prisma client, pooler settings, and runtime schema compatibility
src/lib/pos-calculations.mjs  Pure money and stock arithmetic, covered by tests
prisma/schema.prisma    Data model
scripts/                Schema bootstrap scripts run during build
tests/                  node:test suites, run by npm test
database/               Older one-off SQL, kept for reference
```

## Tests

`npm test` runs every `tests/*.test.mjs` with the Node test runner. Suites in `tests/` cover order pricing, order transitions, receipt analysis, and the POS money rules (sale totals, discount bounds, payment coverage, stock guards, shift cash, refund restoration).

Tests import the same `.mjs` modules the routes import, so they exercise the real rules rather than a copy.

## Deployment

Vercel, with the production domain pointing at this project. The build needs `DATABASE_URL` reachable at build time because of the schema scripts. There is no staging environment.
