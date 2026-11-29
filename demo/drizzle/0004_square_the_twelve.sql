CREATE TABLE IF NOT EXISTS `novatek_subscriber_email_links` (
	`delivery_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created` integer NOT NULL
);
