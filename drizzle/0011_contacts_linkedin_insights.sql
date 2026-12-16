CREATE TABLE `contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`prospect_id` text NOT NULL,
	`name` text NOT NULL,
	`role` text,
	`phone` text,
	`email` text,
	`linkedin_url` text,
	`category` text,
	`priority` text,
	`stage` text DEFAULT 'identified' NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`prospect_id`) REFERENCES `prospects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `contacts_prospect_idx` ON `contacts` (`prospect_id`);--> statement-breakpoint
CREATE TABLE `insights` (
	`id` text PRIMARY KEY NOT NULL,
	`prospect_id` text NOT NULL,
	`contact_id` text,
	`kind` text NOT NULL,
	`content` text NOT NULL,
	`author_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`prospect_id`) REFERENCES `prospects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `insights_prospect_idx` ON `insights` (`prospect_id`);--> statement-breakpoint
ALTER TABLE `activities` ADD `contact_id` text REFERENCES contacts(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `prospects` ADD `linkedin_url` text;