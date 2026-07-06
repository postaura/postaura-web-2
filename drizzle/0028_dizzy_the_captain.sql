CREATE TABLE `team_invites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('admin','mediator') NOT NULL,
	`invitedBy` int NOT NULL,
	`invitedByName` varchar(255),
	`applied` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `team_invites_id` PRIMARY KEY(`id`),
	CONSTRAINT `team_invites_email_unique` UNIQUE(`email`)
);
