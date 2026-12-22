CREATE TABLE `request_buckets` (
	`bucket` text PRIMARY KEY NOT NULL,
	`hits` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `request_expiry` ON `request_buckets` (`expires`);--> statement-breakpoint
ALTER TABLE `orders` ADD `area` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `shared_pin` text;