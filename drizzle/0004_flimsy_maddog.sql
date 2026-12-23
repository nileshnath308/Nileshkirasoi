ALTER TABLE `orders` ADD `payment_method` text DEFAULT 'online' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `driver_pin` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `driver_at` integer;--> statement-breakpoint
ALTER TABLE `orders` ADD `share_id` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `share_until` integer;