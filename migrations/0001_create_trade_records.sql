CREATE TABLE `trade_record_events` (
	`global_position` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`stream_id` text NOT NULL,
	`stream_version` integer NOT NULL,
	`event_type` text NOT NULL,
	`schema_version` integer NOT NULL,
	`payload` text NOT NULL,
	`fact_key` text NOT NULL,
	`occurred_at` integer NOT NULL,
	`recorded_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trade_record_events_fact_key_unique` ON `trade_record_events` (`fact_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `trade_record_events_stream_version` ON `trade_record_events` (`stream_id`,`stream_version`);--> statement-breakpoint
CREATE TABLE `trade_record_failed_events` (
	`id` integer PRIMARY KEY NOT NULL,
	`event_name` text NOT NULL,
	`payload` text NOT NULL,
	`error` text NOT NULL,
	`attempts` integer NOT NULL,
	`first_failed_at` integer NOT NULL,
	`last_failed_at` integer NOT NULL,
	`resolved_at` integer
);
--> statement-breakpoint
CREATE TABLE `trade_records` (
	`trade_record_id` text PRIMARY KEY NOT NULL,
	`account_id` integer NOT NULL,
	`market_hash_name` text NOT NULL,
	`wear_float` real,
	`origin` text NOT NULL,
	`status` text NOT NULL,
	`purchase_id` integer,
	`asset_id` text,
	`deposit_id` integer,
	`purchase_cents` integer,
	`purchase_recommended_cents` integer,
	`listed_cents` integer,
	`sale_cents` integer,
	`credited_cents` integer,
	`bought_at` integer,
	`received_at` integer,
	`trade_lock_ends_at` integer,
	`listed_at` integer,
	`sold_at` integer,
	`delivered_at` integer,
	`reversal_window_ends_at` integer,
	`credited_at` integer,
	`profit_cents` integer,
	`return_bps` integer,
	`cycle_time_ms` integer,
	`daily_return_ppm` integer,
	`notes` text,
	`stream_version` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "trade_records_origin" CHECK("trade_records"."origin" IN ('bot', 'manual', 'unknown')),
	CONSTRAINT "trade_records_status" CHECK("trade_records"."status" IN ('bought', 'receiving', 'trade_locked', 'tradable', 'listed', 'sold', 'reversible', 'credited', 'cancelled', 'disputed', 'reversed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trade_records_purchase_id_unique` ON `trade_records` (`purchase_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `trade_records_asset_id_unique` ON `trade_records` (`asset_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `trade_records_deposit_id_unique` ON `trade_records` (`deposit_id`);--> statement-breakpoint
CREATE INDEX `trade_records_account_status` ON `trade_records` (`account_id`,`status`);--> statement-breakpoint
CREATE INDEX `trade_records_market_hash_name` ON `trade_records` (`market_hash_name`);--> statement-breakpoint
CREATE INDEX `trade_records_daily_return` ON `trade_records` (`daily_return_ppm`);