CREATE TABLE `novatek_private_cases` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`revision` integer NOT NULL,
	`label` text NOT NULL,
	`object_key` text NOT NULL,
	`size` integer NOT NULL,
	`updated` text NOT NULL,
	`archived` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `novatek_private_locks` (
	`owner` text PRIMARY KEY NOT NULL,
	`token` text DEFAULT '' NOT NULL,
	`until` integer DEFAULT 0 NOT NULL
);
