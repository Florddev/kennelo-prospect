CREATE TABLE `establishment_types` (
	`key` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`icon` text DEFAULT 'PawPrint' NOT NULL,
	`position` real DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `grid_section_links` (
	`grid_id` text NOT NULL,
	`section_id` text NOT NULL,
	`position` real NOT NULL,
	PRIMARY KEY(`grid_id`, `section_id`),
	FOREIGN KEY (`grid_id`) REFERENCES `interview_grids`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`section_id`) REFERENCES `grid_sections`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `grid_section_links_section_idx` ON `grid_section_links` (`section_id`);--> statement-breakpoint
CREATE TABLE `grid_sections` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`client_title` text DEFAULT '' NOT NULL,
	`icon` text DEFAULT 'ClipboardList' NOT NULL,
	`duration_min` integer DEFAULT 5 NOT NULL,
	`always` integer DEFAULT false NOT NULL,
	`reveals_product` integer DEFAULT false NOT NULL,
	`briefing` text,
	`questions` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `grid_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`grid_id` text,
	`hash` text NOT NULL,
	`data` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`grid_id`) REFERENCES `interview_grids`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `grid_versions_hash_unique` ON `grid_versions` (`hash`);--> statement-breakpoint
CREATE TABLE `interview_grids` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`subtitle` text DEFAULT '' NOT NULL,
	`rules` text NOT NULL,
	`highlights` text NOT NULL,
	`debrief` text NOT NULL,
	`type_keys` text NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`position` real DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `establishment_types` (`key`, `label`, `icon`, `position`, `created_at`, `updated_at`) VALUES
  ('pension', 'Pension', 'Home', 1, unixepoch() * 1000, unixepoch() * 1000),
  ('daycare', 'Garderie', 'Sun', 2, unixepoch() * 1000, unixepoch() * 1000),
  ('breeder', 'Élevage', 'Baby', 3, unixepoch() * 1000, unixepoch() * 1000),
  ('groomer', 'Toilettage', 'Scissors', 4, unixepoch() * 1000, unixepoch() * 1000),
  ('trainer', 'Éducation canine', 'Whistle', 5, unixepoch() * 1000, unixepoch() * 1000),
  ('pet_sitter', 'Pet-sitting', 'Key', 6, unixepoch() * 1000, unixepoch() * 1000),
  ('shelter', 'Refuge', 'HandHeart', 7, unixepoch() * 1000, unixepoch() * 1000),
  ('other', 'Autre', 'PawPrint', 8, unixepoch() * 1000, unixepoch() * 1000);
