CREATE TABLE `itens` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tipo` text NOT NULL,
	`titulo` text NOT NULL,
	`ano` integer,
	`capa_url` text,
	`nota` real,
	`comentario` text,
	`concluido_em` text,
	`completou_100` integer DEFAULT false NOT NULL,
	`exemplo` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `listas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nome` text NOT NULL,
	`filtro` text DEFAULT 'tudo' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `posicoes` (
	`lista_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	`tier` text NOT NULL,
	`ordem` integer NOT NULL,
	PRIMARY KEY(`lista_id`, `item_id`),
	FOREIGN KEY (`lista_id`) REFERENCES `listas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `itens`(`id`) ON UPDATE no action ON DELETE cascade
);
