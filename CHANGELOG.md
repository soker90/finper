# Changelog

## [Unreleased]
- **api**: Preserve bank transactions referenced by settled credit-card movements when deleting linked investment operations or investments, and recalculate affected subscription dates after linked transactions are removed.
- **client**: Clarify that deleting a linked investment operation always reverses its account-balance impact, while the bank movement is deleted only when no other operation references it.
- **client**: Place all four Dashboard summary KPIs in a single row under a unified summary heading, removing the visual split between Patrimonio and Mes actual.


### Added

- **api/client**: Include the current value of investments and pension plans in the Dashboard net worth, with a breakdown of liquidity, investments, pension plans and liabilities. Investment value includes outstanding capital and generated returns not yet collected. Linked non-computable contributions, capital recoveries and collected returns reconcile account balances without affecting income or expense totals; collected income is not applied twice.

### Fixed

- **api/db**: Require each investment operation to use one complete, exclusive bank movement. Historical linked non-computable operations are reconciled once during migration. Deleting a linked operation reverses its account impact and removes the bank movement when no other legacy operation still references it; deleting an investment also removes its linked operations and bank movements, with account balances reversed atomically.
- **api**: Reconcile account balances atomically when adding or editing investment operations linked to non-computable movements, and prevent changing the account of a linked movement. Use consolidated liabilities consistently in Dashboard trends.
- **client**: Keep the total liabilities KPI in Dashboard trends alongside the savings rate and pending tickets, while also including liabilities in the Patrimonio breakdown. Keep mock Dashboard liquidity, investments, pensions, liabilities and net worth internally consistent. Show stocks, other investments and pension plans together in a compact Dashboard section with a known portfolio total and one category KPI card, reusing the Dashboard's existing KPI component and visual language. Show stock performance in euros and percentage, split other investments into outstanding capital and pending returns, and present the portfolio total inside a KPI card consistent with the Dashboard. Use category-specific accent colors and structured KPI footers: separate performance from the main value, show stock gains/losses in euros and percentage, and split other investments into capital and pending returns. Simplify investment KPI cards with a compact shared footer, remove redundant subtitles, and reduce excess vertical space, tighten the stock performance chip spacing, separate other-investment amounts with a subtle dot, and reuse the filled success/error trend-chip style from monthly income and expenses for investment gains and losses. Keep the detailed pension card in its original budget/distribution position. Avoid duplicate charts and tables; global return is intentionally omitted until every category exposes comparable contribution and valuation data.

## [2.7.2] - 2026-12-15

### Changed

- **client**: Move the Investments movement-category setting into a configuration dialog, standardize investment cards, portfolio metrics and forms with the shared application components, and improve spacing and typography across the module. ([#979](https://github.com/soker90/finper/pull/979))

## [2.7.1] - 2026-12-15

### Added

- **client**: Add the Trade Republic bank icon to account and card bank displays, and make it available in the bank icon selector. ([#978](https://github.com/soker90/finper/pull/978))

## [2.7.0] - 2026-12-13

### Added

- **api/client/db**: Add the Investments module to track private loans, deposits, Treasury bills and other assets. Capital contributions and recoveries link to movements in the configured non-computable category; a movement can be allocated across multiple operations of the same investment up to its full amount, but cannot be shared across investments. Collected returns can link to income movements or movements in that configured category, while generated returns can be recorded without a movement.

### Fixed

- **api/client/db**: Allow finalizing investments only after all capital has been recovered, warn about generated returns that remain uncollected, and preserve the linked movement and operation history. Prevent deletion of linked bank movements, expose failures when loading eligible movements, and allow clearing the configured non-computable category.
- **client**: Explain when a non-computable category must be configured and why movements may not be eligible. Clarify that linked movement amounts are filled from the available balance and can be reduced for partial allocation.

## [2.6.7] - 2026-12-13

### Changed

- **api/db**: Remove the pension-transfer rate limiter and its dedicated SQLite storage. Transfers remain authenticated and validated without an arbitrary per-minute request quota.

---

## [2.6.6] - 2026-12-10

### Fixed

- **api**: Keep subscription candidate listing read-only; pending candidates are removed when their associated movement is deleted. ([#972](https://github.com/soker90/finper/pull/972))

---

## [2.6.5] - 2026-12-10

### Fixed

- **api**: Remove legacy subscription candidates whose movements no longer exist when listing suggestions, and delete pending candidates atomically with their movement. ([#971](https://github.com/soker90/finper/pull/971))

---

## [2.6.4] - 2026-12-03

### Fixed

- **api/client**: Calculate tracking totals by subtracting all tagged income from tagged expenses, while keeping category breakdowns and percentages based only on expenses. Show gross expenses and income separately in the detail. ([#969](https://github.com/soker90/finper/pull/969))

---

## [2.6.3] - 2026-12-03

### Fixed

- **api**: Include income and non-computable movements in tracking tags. Non-computable movements remain visible in details but contribute zero to totals. ([#966](https://github.com/soker90/finper/pull/966))

---

## [2.6.2] - 2026-11-27

### Fixed

- **client**: Enable horizontal scrolling and keyboard accessibility in tracking tables on mobile. ([#965](https://github.com/soker90/finper/pull/965))

---

## [2.6.1] - 2026-11-16

### Fixed

- **client**: Show the electricity price-guarantee duration in months in tariff comparisons, avoiding confusion with billing frequency. ([#963](https://github.com/soker90/finper/pull/963))

---

## [2.6.0] - 2026-11-09

### Added

- **api/client/db**: Transfer all assets from one pension plan to another, entering the destination units and unit value manually. The transfer consolidates the source plan into a movement in the destination plan while preserving employee/company contribution totals.
- **client**: Open the pension plan detail directly when the account has a single plan, and show the 20 most recent movements with a «Cargar más» action to reveal older entries.

---


All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.5.2] - 2026-10-11

### Fixed

- **api**: Account for refunds when an income transaction is assigned to an expense category. Net spending, dashboard aggregates, tag analytics and budget actuals decrease without inflating general income totals, while preserving bank account balance cash flow. ([#941](https://github.com/soker90/finper/pull/941))

---

## [2.5.1] - 2026-10-09

### Fixed

- **bot**: Preserve Spanish receipt dates in day/month/year order and reject invalid calendar dates instead of storing a misinterpreted date. ([#932](https://github.com/soker90/finper/pull/932))

---

## [2.5.0] - 2026-09-10

### Added

- **client/api/db**: Split transactions. A movement can be divided into two or more category lines whose amounts must sum to the parent total. Account balance uses the parent amount; budgets, dashboard category stats and tag stats use the split lines (no double-counting). Store, note and yield stay on the parent. Mixed types and yields-with-splits are out of scope.
- **db**: New `transaction_splits` table. Parent `categoryId` is the first line; tags live on each line (parent `tags: []` when split).
- **api**: `POST`/`PUT /api/transactions` accept optional `splits[]` (`{ category, amount, tags? }`, min 2). Category filter also matches split lines. Yield matching excludes split transactions; subscription matching includes split categories.
- **client**: «Dividir movimiento» in transaction create/edit with remaining amount, «Asignar resto», and a split badge on list items. Parent tags are hidden in split mode and copied onto the first line when enabling.
- **client/api/db**: Credit card pending movements can also be split. New `credit_card_movement_splits` table; `payDebt` copies the lines onto the generated transaction so stats stay correct after settlement.
- **api/client**: Missing split category returns `404` instead of a type-mismatch error. `GET /api/transactions` exposes `yieldId` so the client hides «Dividir movimiento» on yield-linked transactions. Splits limit to max 5 lines.

### Fixed

- **api**: `DELETE /api/categories/:id` returns `409` when the category is still referenced (transactions, split lines, credit card movements...) instead of an unhandled SQLite foreign key error.

---

## [2.4.3] - 2026-09-09

### Added

- **client**: Santander bank logo. Accounts and credit cards with bank "santander" now show the official Santander icon everywhere (accounts list, cards, dashboard, transactions, loans), and it is available in the card logo selector.

### Fixed

- **client**: Make the Yields "Rendimientos" KPI test deterministic by querying inside the KPI card instead of matching the raw number across the page.

---

## [2.4.2] - 2026-09-03

### Fixed

- **api**: Sort tracking tag categories (`byCategory`) by amount descending so Seguimientos cards show the highest-spend categories first.
- **client**: Sort Dashboard budget cards by actual spend descending before showing the top 10 categories.

---

## [2.4.1] - 2026-08-31

### Fixed

- **api**: Paying a credit card debt no longer overwrites the original movement date on the generated transaction; each movement keeps the date the expense actually happened, while the settlement date (`paidAt`) still records when the payment occurred. Previously created transactions are not retroactively changed.
- **client**: Add more spacing between the credit card icon and the date in the movements list.

---

## [2.4.0] - 2026-08-22

### Added

- **client/api/db**: Pension Plans module. Full multi-plan support with customizable colors, transaction management (employee and company contributions, unit valuation), portfolio summary KPIs, and dashboard integration.
- **db**: New `pension_plans` table, foreign key `plan_id` on `pensions`, and backfill migrations from legacy single-plan pension records.
- **api**: New `pension-plans` module endpoints (`/api/pension-plans/*`) replacing the legacy pensions module, supporting CRUD operations for plans and scoped movements.
- **client**: Dedicated Pension Plans overview with plan cards, summary stats, recent movements table, plan creation/editing modals with color picker, movement modals, and a detailed plan view with individual statistics and history.

---

## [2.3.1] - 2026-08-19

### Fixed

- **docker/ci**: Remove obsolete `build-args: API_HOST` from GitHub Actions docker workflow so client Docker image uses the default `/api/` upstream proxy.
- **client**: Add fallback `|| '/api/'` to `API_HOST` in client config to prevent empty baseURL when `VITE_API_HOST` is not set.

---

## [2.3.0] - 2026-08-19

### Added

- **client/api**: Credit Cards module. Comprehensive credit card management including debt tracking, billing cycles, settlement generation, store name auto-resolution, tag support, and credit card stats integration on the main Dashboard (`CreditCardMiniCard`).
- **api**: New `credit-cards` module endpoints (`/api/credit-cards/*`) backed by `credit_cards` and `credit_card_movements` SQLite tables.
- **client**: Dedicated credit cards page, movement modal matching bank transaction fields, and responsive table/card layout for mobile screens.

---

## [2.2.0] - 2026-08-15

### Added

- **client/api**: Passkey (WebAuthn) login. Users can enable a device passkey right after signing in with username/password; from then on the login screen offers "Entrar con huella" and authenticates with the device's fingerprint/biometric sensor instead of typing credentials again, with a "usar contraseña" fallback always available. ([#881](https://github.com/soker90/finper/pull/881))
- **api**: New `passkeys` module (`/api/auth/webauthn/*`) using `@simplewebauthn/server` to generate/verify registration and authentication ceremonies, backed by a new `passkeys` table (per-device credentials, FK to `users.username`).
- **client**: WebAuthn feature detection (`utils/webauthn.ts`), passkey registration/login in `authService`, and a dedicated login flow (`PasskeyLogin`) with graceful self-healing if a device's passkey is revoked or missing server-side.

### Changed

- **api**: JWT session timeout reduced from `1h` to `30m`.
- **api**: `WEBAUTHN_CHALLENGE_SECRET`/`JWT_SECRET` are now required in production — the server fails fast at startup instead of silently signing challenge tokens with a public default secret.
- **client**: nginx now scopes the `no-cache` header to `index.html` and the service worker files only; hashed static assets (`.js`, `.css`, images) get long-lived, immutable caching. Fixed a pre-existing regex that never actually matched `sw.js`/`registerSW.js`.
- **client**: PWA service worker now sets `skipWaiting`/`clientsClaim`/`cleanupOutdatedCaches` so a new deployment takes effect on the next load instead of requiring the app to be fully closed or reopened.

### Dependencies

- Add `@simplewebauthn/server` (api) and `@simplewebauthn/browser` (client).

---

## [2.1.1] - 2026-08-04

### Fixed

- **client**: Purge invalid or malformed JWT tokens (`"undefined"`, `"null"`, empty strings) from `localStorage` automatically, prevent `jwtDecode` runtime crashes, and resolve infinite loading state on `<SplashScreen />` when initializing offline or after request errors. ([#871](https://github.com/soker90/finper/pull/871))

---

## [2.1.0] - 2026-07-18

### Added

- **client/api**: New yields (rendimientos) module: settlements management, annual breakdown tables, category and tax-category support for cashback yields, date range/category filters, and direct linking of transactions to yields.
- **client/api**: Track remunerated accounts (TAE, average balance and accrued interest).

### Changed

- **client**: Modularize yields forms, filters, tables and headers into smaller components.

### Dependencies

- Bump `recharts` from 3.8.1 to 3.9.2 ([#841](https://github.com/soker90/finper/pull/841), [#855](https://github.com/soker90/finper/pull/855)).
- Bump `yahoo-finance2` from 3.15.3 to 3.15.4 ([#845](https://github.com/soker90/finper/pull/845)).
- Bump `better-sqlite3` from 12.10.0 to 12.11.1 ([#842](https://github.com/soker90/finper/pull/842)).
- Bump `vite` from 8.0.16 to 8.1.3 ([#846](https://github.com/soker90/finper/pull/846)).
- Bump `vitest` and `@vitest/coverage-v8` from 4.1.6 to 4.1.10 ([#844](https://github.com/soker90/finper/pull/844), [#849](https://github.com/soker90/finper/pull/849)).
- Bump `ts-jest` from 29.4.10 to 29.4.11 ([#848](https://github.com/soker90/finper/pull/848)).
- Bump `tsx` from 4.22.0 to 4.22.5 ([#843](https://github.com/soker90/finper/pull/843)).
- Bump `@types/node` from 25.8.0 to 26.1.0 ([#847](https://github.com/soker90/finper/pull/847)).
- Bump `morgan` from 1.10.1 to 1.11.0 ([#852](https://github.com/soker90/finper/pull/852)).
- Bump `actions/setup-node` from 6 to 7 ([#853](https://github.com/soker90/finper/pull/853)).

---

## [2.0.4] - 2026-07-04

### Changed

- **client**: Simplify `runwayTime` using `Intl.ListFormat` and a `pluralize` helper. ([#834](https://github.com/soker90/finper/pull/834))
- **ci**: Configure Dependabot to scan the root directory for pnpm workspaces. ([#835](https://github.com/soker90/finper/pull/835))

### Dependencies

- Bump `typescript-eslint` from 8.59.3 to 8.62.0 ([#837](https://github.com/soker90/finper/pull/837)).
- Bump `yahoo-finance2` from 3.14.1 to 3.15.3 ([#839](https://github.com/soker90/finper/pull/839)).
- Bump `@ant-design/icons` from 6.2.2 to 6.3.1 ([#836](https://github.com/soker90/finper/pull/836)).
- Bump `uuid` from 14.0.0 to 14.0.1 ([#838](https://github.com/soker90/finper/pull/838)).

---

## [2.0.3] - 2026-07-04

### Fixed

- **api**: Improve application shutdown process to prevent database corruption. The server now ensures all pending data is safely saved to the database before completely closing down. ([#831](https://github.com/soker90/finper/pull/831))
- **docker**: Configure a 15-second shutdown grace period for containers to allow the database enough time to finish saving all pending data safely. ([#831](https://github.com/soker90/finper/pull/831))

---

## [2.0.2] - 2026-07-02

### Fixed

- **client**: Fix store filter in transactions page. Initialize search filter state with empty default filters instead of an empty object to avoid undefined parameters on initial render. ([#830](https://github.com/soker90/finper/pull/830))

---

## [2.0.1] - 2026-06-12

### Fixed

- **api**: Move `drizzle-orm` and `better-sqlite3` from `devDependencies` to `dependencies`. Both packages are imported at runtime in `server.ts` to apply Drizzle migrations on startup. The Docker production stage (`pnpm deploy --prod`) excludes `devDependencies`, causing the container to crash immediately with `MODULE_NOT_FOUND`. ([#819](https://github.com/soker90/finper/pull/819))
- **client**: Restore transaction amount colors broken by the MUI v9 upgrade. ([#817](https://github.com/soker90/finper/pull/817))

### Changed

- **docker**: Remove hardcoded `ENV DATABASE_FILE` from the `Dockerfile` — the database path is a deployment concern, not an image concern. ([#819](https://github.com/soker90/finper/pull/819))
- **docker**: Pin pnpm to `10.29.3` in the `Dockerfile` instead of `@latest` for deterministic builds. ([#819](https://github.com/soker90/finper/pull/819))
- **docker**: `DATABASE_FILE` in `docker-compose.yml` and `docker-compose.prod.yml` is now interpolated from `.env` with a default of `/home/node/app/data/finper.db` (`${DATABASE_FILE:-/home/node/app/data/finper.db}`). The SQLite file path inside the volume can now be overridden via `.env` without editing the compose file. ([#819](https://github.com/soker90/finper/pull/819))

### Documentation

- **env**: Updated `.env.example` to document `DATABASE_FILE` usage for both local and Docker deployments. ([#819](https://github.com/soker90/finper/pull/819))
- **docs**: Replaced stale MongoDB environment variable table in `AGENTS.md` and `docs/ARCHITECTURE.md` with the current SQLite variables. ([#819](https://github.com/soker90/finper/pull/819))

---

## [2.0.0] - 2026-06-12

Full migration from MongoDB/Mongoose to **Drizzle ORM + SQLite**. See
[#802](https://github.com/soker90/finper/pull/802) for the complete changeset.
