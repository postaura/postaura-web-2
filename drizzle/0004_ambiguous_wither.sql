ALTER TABLE `users` ADD `planTier` enum('none','starter','growth','pro','business','advanced') DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `billingCycle` enum('none','monthly','yearly') DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `quotaTotal` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `quotaUsed` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `extraImages` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `renewsAt` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD `subscriptionEndsAt` timestamp;