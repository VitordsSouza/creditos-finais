CREATE TABLE `vinculos` (
	`item_id` integer NOT NULL,
	`fonte` text NOT NULL,
	`codigo` text NOT NULL,
	PRIMARY KEY(`fonte`, `codigo`),
	FOREIGN KEY (`item_id`) REFERENCES `itens`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vinculos_item_fonte` ON `vinculos` (`item_id`,`fonte`);--> statement-breakpoint
-- Escrito à mão: o SQLite exige um valor padrão para criar um campo obrigatório em uma tabela com dados.
ALTER TABLE `itens` ADD `criado_em` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `itens` ADD `alterado_em` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Os itens que já existiam contam como adicionados no dia da atualização.
UPDATE `itens` SET `criado_em` = unixepoch() * 1000, `alterado_em` = unixepoch() * 1000;
