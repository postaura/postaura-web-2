ALTER TABLE `payments` MODIFY COLUMN `purpose` enum('subscription','subscription_recurring','topup','extra_images') NOT NULL;--> statement-breakpoint
ALTER TABLE `payments` ADD `recurringId` varchar(64);--> statement-breakpoint
ALTER TABLE `users` ADD `recurringId` varchar(64);--> statement-breakpoint
ALTER TABLE `users` ADD `recurringStatus` enum('none','active','canceled','failed') DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `autoRenew` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `pendingDowngradeTier` enum('none','starter','growth','pro','business','advanced') DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `lastRecurringChargeAt` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD `recurringFailedAttempts` int DEFAULT 0 NOT NULL;