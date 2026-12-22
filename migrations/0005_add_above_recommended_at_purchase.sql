ALTER TABLE `trade_records` ADD `purchase_above_recommended_bps` integer;--> statement-breakpoint
CREATE INDEX `trade_records_above_recommended` ON `trade_records` (`purchase_above_recommended_bps`);