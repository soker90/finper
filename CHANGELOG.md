# Changelog

## [2.7.0] - 2026-12-03

### Added

- **api/client/db**: Add the Investments module to track private loans, deposits, Treasury bills and other assets. Contributions and recoveries are linked to bank movements in the configured non-computable category; one movement may be allocated across multiple operations of the same investment up to its full amount. Collected returns can link to income movements or movements in that configured category, while generated returns can be recorded without a movement. These links are validated when operations are created; if a bank movement is later deleted, the investment operation remains in the portfolio totals with its link cleared.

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

- **client**: Enable horizontal scrolling and keyboard accessibility in tracking tables on mobile. ([#965](https://github.com/soker90/finper/pull/965)).
