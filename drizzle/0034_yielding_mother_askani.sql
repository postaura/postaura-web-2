CREATE TABLE `appleTransactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`transactionId` varchar(64) NOT NULL,
	`originalTransactionId` varchar(64),
	`productId` varchar(128) NOT NULL,
	`purpose` enum('subscription','topup','extra_images') NOT NULL,
	`environment` varchar(16),
	`fulfilled` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `appleTransactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `appleTransactions_transactionId_unique` UNIQUE(`transactionId`)
);
