CREATE TABLE IF NOT EXISTS `novatek_merchant_connections` (
	`owner` text PRIMARY KEY NOT NULL,
	`account` text NOT NULL,
	`mode` text NOT NULL,
	`business` text NOT NULL,
	`status` text NOT NULL,
	`created` integer NOT NULL,
	`checked` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `novatek_merchant_connections_account_unique` ON `novatek_merchant_connections` (`account`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `novatek_merchant_oauth` (
	`state_hash` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`browser_hash` text NOT NULL,
	`mode` text NOT NULL,
	`created` integer NOT NULL,
	`expires` integer NOT NULL,
	`used` integer DEFAULT 0 NOT NULL,
	`account` text,
	`business` text
);
