ALTER TABLE `contents` ADD `falSubmittedAt` timestamp;--> statement-breakpoint
ALTER TABLE `contents` ADD `falRetries` int DEFAULT 0 NOT NULL;