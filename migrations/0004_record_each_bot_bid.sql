PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_trade_record_purchase_attempts` (
	`id` integer PRIMARY KEY NOT NULL,
	`account_id` integer NOT NULL,
	`deposit_id` integer NOT NULL,
	`bid_cents` integer,
	`attempted_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_trade_record_purchase_attempts`("account_id", "deposit_id", "attempted_at") SELECT "account_id", "deposit_id", "attempted_at" FROM `trade_record_purchase_attempts`;--> statement-breakpoint
DROP TABLE `trade_record_purchase_attempts`;--> statement-breakpoint
ALTER TABLE `__new_trade_record_purchase_attempts` RENAME TO `trade_record_purchase_attempts`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `trade_record_purchase_attempts_bid_unique` ON `trade_record_purchase_attempts` (`account_id`,`deposit_id`,`bid_cents`);