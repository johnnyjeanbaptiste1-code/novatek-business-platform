CREATE TABLE `novatek_operation_alerts` (
	`id` text PRIMARY KEY NOT NULL,
	`severity` text NOT NULL,
	`title` text NOT NULL,
	`detail` text NOT NULL,
	`view` text NOT NULL,
	`first_seen` integer NOT NULL,
	`last_seen` integer NOT NULL,
	`resolved` integer
);
--> statement-breakpoint
CREATE TABLE `novatek_operation_evidence` (
	`id` text PRIMARY KEY NOT NULL,
	`checked` integer NOT NULL,
	`detail` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `novatek_owner_email_links` (
	`delivery_id` text PRIMARY KEY NOT NULL,
	`created` integer NOT NULL
);
