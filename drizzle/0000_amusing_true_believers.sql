CREATE TABLE `activities` (
	`id` text PRIMARY KEY NOT NULL,
	`prospect_id` text NOT NULL,
	`type` text NOT NULL,
	`content` text NOT NULL,
	`due_at` integer,
	`done_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`prospect_id`) REFERENCES `prospects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `activities_prospect_idx` ON `activities` (`prospect_id`);--> statement-breakpoint
CREATE TABLE `interviews` (
	`id` text PRIMARY KEY NOT NULL,
	`prospect_id` text NOT NULL,
	`grid_version` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`scheduled_at` integer,
	`started_at` integer,
	`ended_at` integer,
	`current_step` integer DEFAULT 0 NOT NULL,
	`answers` text NOT NULL,
	`debrief` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`prospect_id`) REFERENCES `prospects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `interviews_prospect_idx` ON `interviews` (`prospect_id`);--> statement-breakpoint
CREATE TABLE `prospects` (
	`id` text PRIMARY KEY NOT NULL,
	`establishment` text NOT NULL,
	`contact_name` text,
	`contact_role` text,
	`phone` text,
	`email` text,
	`website` text,
	`address` text,
	`postal_code` text,
	`city` text,
	`source` text,
	`segment` text,
	`status` text DEFAULT 'to_contact' NOT NULL,
	`notes` text,
	`referred_by_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `prospects_status_idx` ON `prospects` (`status`);