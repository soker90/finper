CREATE TABLE `wealth_asset_valuations` (
  `id` text PRIMARY KEY NOT NULL,
  `user` text NOT NULL,
  `asset_type` text NOT NULL,
  `asset_id` text NOT NULL,
  `as_of` integer NOT NULL,
  `captured_at` integer NOT NULL,
  `value` real,
  `currency` text NOT NULL,
  `source` text NOT NULL,
  `status` text DEFAULT 'available' NOT NULL,
  `metadata` text DEFAULT '{}' NOT NULL,
  FOREIGN KEY (`user`) REFERENCES `users`(`username`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `wealth_asset_valuations_position_as_of_unique` ON `wealth_asset_valuations` (`user`, `asset_type`, `asset_id`, `as_of`);
--> statement-breakpoint
CREATE INDEX `wealth_asset_valuations_user_as_of_idx` ON `wealth_asset_valuations` (`user`, `as_of`);
--> statement-breakpoint
CREATE INDEX `wealth_asset_valuations_user_captured_idx` ON `wealth_asset_valuations` (`user`, `captured_at`);
