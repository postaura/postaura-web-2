ALTER TABLE `contents` ADD `isPublic` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `contents` ADD `publishedAt` timestamp;--> statement-breakpoint
ALTER TABLE `contents` ADD `showCreator` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `contents` ADD `creatorName` varchar(255);--> statement-breakpoint
ALTER TABLE `contents` ADD `views` int DEFAULT 0 NOT NULL;