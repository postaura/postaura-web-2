CREATE TABLE `payments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`purpose` enum('subscription','topup','extra_images') NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`status` enum('pending','paid','failed','canceled') NOT NULL DEFAULT 'pending',
	`fulfilled` boolean NOT NULL DEFAULT false,
	`invoiceId` varchar(64),
	`gatewayPaymentId` varchar(64),
	`meta` text,
	`paymentUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payments_id` PRIMARY KEY(`id`)
);
