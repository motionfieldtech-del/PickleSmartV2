CREATE TABLE `banner_settings` (
	`id` int NOT NULL,
	`imageUrl` text NOT NULL,
	`title` varchar(160) NOT NULL,
	`recommendationPath` varchar(255) NOT NULL,
	`isVisible` int NOT NULL DEFAULT 1,
	`updatedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `banner_settings_id` PRIMARY KEY(`id`)
);
