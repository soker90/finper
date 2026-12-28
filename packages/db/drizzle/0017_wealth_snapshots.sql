CREATE TABLE `wealth_snapshots` (
  `id` text PRIMARY KEY NOT NULL,
  `user` text NOT NULL,
  `period_key` text NOT NULL,
  `captured_at` integer NOT NULL,
  `currency` text DEFAULT 'EUR' NOT NULL,
  `liquidity` real NOT NULL,
  `investment_value` real NOT NULL,
  `investment_capital` real NOT NULL,
  `investment_pending_returns` real NOT NULL,
  `pension_value` real NOT NULL,
  `stocks_value` real,
  `receivables` real NOT NULL,
  `debts_payable` real NOT NULL,
  `loans_pending` real NOT NULL,
  `credit_card_debt` real NOT NULL,
  `total_assets` real NOT NULL,
  `total_liabilities` real NOT NULL,
  `net_worth` real,
  `valuation_complete` integer DEFAULT true NOT NULL,
  `breakdown` text NOT NULL,
  FOREIGN KEY (`user`) REFERENCES `users`(`username`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `wealth_snapshots_user_period_unique` ON `wealth_snapshots` (`user`, `period_key`);
--> statement-breakpoint
CREATE INDEX `wealth_snapshots_user_captured_idx` ON `wealth_snapshots` (`user`, `captured_at`);
