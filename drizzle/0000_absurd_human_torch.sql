CREATE TABLE `cafe` (
	`id` integer PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`settings` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`receipt_hash` text NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL,
	`status` text NOT NULL,
	`customer` text NOT NULL,
	`phone` text NOT NULL,
	`service` text NOT NULL,
	`table_label` text NOT NULL,
	`notes` text NOT NULL,
	`lines` text NOT NULL,
	`total` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_receipt_hash_unique` ON `orders` (`receipt_hash`);--> statement-breakpoint
CREATE INDEX `orders_status_updated` ON `orders` (`status`,`updated`);--> statement-breakpoint
CREATE INDEX `orders_phone_created` ON `orders` (`phone`,`created`);