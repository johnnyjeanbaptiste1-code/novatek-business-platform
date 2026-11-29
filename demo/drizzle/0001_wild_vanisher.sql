CREATE TABLE `novatek_portal_files` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`portal` text NOT NULL,
	`request` text NOT NULL,
	`uploader` text NOT NULL,
	`label` text NOT NULL,
	`mime` text NOT NULL,
	`size` integer NOT NULL,
	`object_key` text NOT NULL,
	`hash` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `novatek_portal_files_request_unique` ON `novatek_portal_files` (`request`);