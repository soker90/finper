CREATE TABLE `investment_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`user` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user`) REFERENCES `users`(`username`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `investment_settings_user_idx` ON `investment_settings` (`user`);--> statement-breakpoint
CREATE TABLE `investment_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`investment_id` text NOT NULL,
	`transaction_id` text,
	`type` text NOT NULL,
	`amount` real NOT NULL,
	`date` integer NOT NULL,
	`notes` text,
	`user` text NOT NULL,
	FOREIGN KEY (`investment_id`) REFERENCES `investments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`user`) REFERENCES `users`(`username`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `investment_transactions_investment_idx` ON `investment_transactions` (`investment_id`);--> statement-breakpoint
CREATE INDEX `investment_transactions_transaction_idx` ON `investment_transactions` (`transaction_id`);--> statement-breakpoint
CREATE INDEX `investment_transactions_user_idx` ON `investment_transactions` (`user`);--> statement-breakpoint
CREATE TABLE `investments` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`start_date` integer NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`notes` text,
	`user` text NOT NULL,
	FOREIGN KEY (`user`) REFERENCES `users`(`username`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `investments_user_idx` ON `investments` (`user`);