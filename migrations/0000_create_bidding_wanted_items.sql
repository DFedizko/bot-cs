CREATE TABLE `bidding_wanted_items` (
	`account_id` integer NOT NULL,
	`market_hash_name` text NOT NULL,
	`max_for_type` text NOT NULL,
	`max_for_percentage` text,
	`max_for_value_cents` integer,
	`enabled` integer DEFAULT true NOT NULL,
	`added_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`account_id`, `market_hash_name`),
	CONSTRAINT "bidding_wanted_items_max_for_type" CHECK("bidding_wanted_items"."max_for_type" IN ('percentage', 'value')),
	CONSTRAINT "bidding_wanted_items_one_max_for" CHECK(("bidding_wanted_items"."max_for_type" = 'percentage' AND "bidding_wanted_items"."max_for_percentage" IS NOT NULL AND "bidding_wanted_items"."max_for_value_cents" IS NULL) OR ("bidding_wanted_items"."max_for_type" = 'value' AND "bidding_wanted_items"."max_for_value_cents" IS NOT NULL AND "bidding_wanted_items"."max_for_percentage" IS NULL))
);
