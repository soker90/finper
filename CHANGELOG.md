# Changelog

## [Unreleased]

### Added

- **api/client**: Include the current value of investments and pension plans in the Dashboard net worth, with a breakdown of liquidity, investments, pension plans and liabilities. Investment value includes outstanding capital and generated returns not yet collected. Linked non-computable contributions, capital recoveries and collected returns reconcile account balances without affecting income or expense totals; collected income is not applied twice.

### Fixed

- **api/db**: Require each investment operation to use one complete, exclusive bank movement. Historical linked non-computable operations are reconciled once during migration. Deleting a linked operation reverses its account impact and removes the bank movement when no other legacy operation still references it; deleting an investment also removes its linked operations and bank movements, with account balances reversed atomically.
- **api**: Reconcile account balances atomically when adding or editing investment operations linked to non-computable movements, and prevent changing the account of a linked movement. Use consolidated liabilities consistently in Dashboard trends.
- **client**: Remove the duplicated liabilities KPI from Dashboard trends; the current debt total is shown only in the Patrimonio summary. Keep mock Dashboard liquidity, investments, pensions, liabilities and net worth internally consistent.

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

### Fixed

- **api/db**: Reconcile account balances atomically when adding or editing investment operations linked to non-computable movements, and prevent changing the account of a linked movement. Use consolidated liabilities consistently in Dashboard trends.
- **client**: Remove the duplicated liabilities KPI from Dashboard trends; the current debt total is shown only in the Patrimonio summary. Keep mock Dashboard liquidity, investments, pensions, liabilities and net worth internally consistent.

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
