ALTER TABLE `users` ADD `avatar_updated_at` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `view_defaults` text DEFAULT '{}' NOT NULL;