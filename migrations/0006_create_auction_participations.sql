CREATE TABLE `bidding_auction_participations` (
	`auction_id` integer PRIMARY KEY NOT NULL,
	`account_id` integer NOT NULL,
	`max_bid_cents` integer NOT NULL,
	`ends_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
