CREATE TABLE `businesses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`field` varchar(255) NOT NULL,
	`heroType` enum('service','product') NOT NULL,
	`description` text,
	`tone` varchar(120),
	`colorPrimary` varchar(32),
	`colorSecondary` varchar(32),
	`colorAccent` varchar(32),
	`logoUrl` text,
	`logoKey` varchar(512),
	`productImageUrl` text,
	`productImageKey` varchar(512),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `businesses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`businessId` int,
	`idea` text NOT NULL,
	`type` varchar(64) NOT NULL,
	`mode` varchar(64) NOT NULL,
	`platform` varchar(64) NOT NULL,
	`prompt` text NOT NULL,
	`result` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contents_id` PRIMARY KEY(`id`)
);
