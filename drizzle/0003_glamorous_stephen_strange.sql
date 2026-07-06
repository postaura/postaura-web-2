ALTER TABLE `contents` ADD `resultImageUrl` text;--> statement-breakpoint
ALTER TABLE `contents` ADD `resultImageKey` varchar(512);--> statement-breakpoint
ALTER TABLE `contents` ADD `watermarked` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `contents` ADD `status` enum('pending','done','failed') DEFAULT 'done' NOT NULL;