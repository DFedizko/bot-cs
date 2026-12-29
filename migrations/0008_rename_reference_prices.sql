ALTER TABLE `trade_records` RENAME COLUMN "purchase_recommended_cents" TO "purchase_reference_cents";--> statement-breakpoint
ALTER TABLE `trade_records` RENAME COLUMN "purchase_above_recommended_bps" TO "purchase_above_reference_bps";--> statement-breakpoint
DROP INDEX `trade_records_above_recommended`;--> statement-breakpoint
CREATE INDEX `trade_records_above_reference` ON `trade_records` (`purchase_above_reference_bps`);