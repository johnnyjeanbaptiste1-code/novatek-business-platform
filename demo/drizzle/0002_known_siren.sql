CREATE TABLE `novatek_billing_contacts_live` (
	`user_id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`locale` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `novatek_billing_email_links_live` (
	`notification_id` text NOT NULL,
	`recipient` text NOT NULL,
	`delivery_id` text NOT NULL,
	PRIMARY KEY(`notification_id`, `recipient`)
);
--> statement-breakpoint
CREATE TABLE `novatek_checkout_sessions_live` (
	`user_id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`plan` text NOT NULL,
	`cycle` text NOT NULL,
	`url` text,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `novatek_checkout_attempts_live` (
	`user_id` text PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `novatek_stripe_events_live` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`created` integer NOT NULL,
	`object_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `novatek_billing_notifications_live` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`detail` text NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `novatek_subscriptions_live` (
	`user_id` text PRIMARY KEY NOT NULL,
	`customer_id` text,
	`subscription_id` text,
	`status` text DEFAULT 'none' NOT NULL,
	`plan` text,
	`cycle` text,
	`period_end` integer DEFAULT 0,
	`cancel_at_end` integer DEFAULT 0,
	`updated` integer DEFAULT 0,
	`lock_token` text,
	`lock_until` integer DEFAULT 0
);
--> statement-breakpoint
CREATE UNIQUE INDEX `novatek_subscriptions_live_customer_id_unique` ON `novatek_subscriptions_live` (`customer_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `novatek_subscriptions_live_subscription_id_unique` ON `novatek_subscriptions_live` (`subscription_id`);