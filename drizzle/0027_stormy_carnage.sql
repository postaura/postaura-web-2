CREATE TABLE `free_grant_signals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`fingerprint` varchar(64) NOT NULL,
	`ip` varchar(64) NOT NULL,
	`ipPrefix` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `free_grant_signals_id` PRIMARY KEY(`id`)
);
