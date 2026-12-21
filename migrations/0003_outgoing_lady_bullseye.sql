CREATE TABLE `trade_record_purchase_attempts` (
	`account_id` integer NOT NULL,
	`deposit_id` integer NOT NULL,
	`attempted_at` integer NOT NULL,
	PRIMARY KEY(`account_id`, `deposit_id`)
);
