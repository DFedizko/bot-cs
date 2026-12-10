CREATE TABLE `trade_record_sync_cursors` (
	`account_id` integer PRIMARY KEY NOT NULL,
	`last_synced_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `trade_records_bought_at` ON `trade_records` (`bought_at`);--> statement-breakpoint
CREATE INDEX `trade_records_sold_at` ON `trade_records` (`sold_at`);--> statement-breakpoint
CREATE INDEX `trade_records_return` ON `trade_records` (`return_bps`);