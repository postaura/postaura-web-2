ALTER TABLE `scheduled_posts` MODIFY COLUMN `status` enum('queued','scheduled','posting','posted','failed') NOT NULL DEFAULT 'queued';--> statement-breakpoint
ALTER TABLE `businesses` ADD `zernioProfileId` varchar(255);--> statement-breakpoint
ALTER TABLE `scheduled_posts` ADD `zernioPostId` varchar(255);--> statement-breakpoint
ALTER TABLE `scheduled_posts` ADD `errorMessage` text;--> statement-breakpoint
ALTER TABLE `scheduled_posts` ADD `postedAt` timestamp;--> statement-breakpoint
ALTER TABLE `social_connections` ADD `zernioAccountId` varchar(255);