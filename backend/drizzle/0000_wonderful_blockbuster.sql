CREATE TYPE "public"."adiantamento_status" AS ENUM('pendente', 'parcialmente_reembolsado', 'liquidado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."cartao_status" AS ENUM('ativo', 'inativo');--> statement-breakpoint
CREATE TYPE "public"."cartao_tipo" AS ENUM('pessoal', 'empresarial');--> statement-breakpoint
CREATE TYPE "public"."compra_status" AS ENUM('rascunho', 'comprada', 'recebida', 'em_estoque');--> statement-breakpoint
CREATE TYPE "public"."conciliacao_item_status" AS ENUM('pendente', 'vinculado', 'ignorado');--> statement-breakpoint
CREATE TYPE "public"."despesa_status" AS ENUM('pendente', 'paga', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."emprestimo_self_status" AS ENUM('aberto', 'parcial', 'liquidado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."forma_pagamento_compra" AS ENUM('pix', 'cartao', 'boleto', 'conta');--> statement-breakpoint
CREATE TYPE "public"."movimentacao_tipo" AS ENUM('entrada_compra', 'entrada_ajuste', 'saida_venda', 'saida_ajuste', 'devolucao_venda', 'perda');--> statement-breakpoint
CREATE TYPE "public"."obrigacao_origem" AS ENUM('parcela', 'reembolso', 'emprestimo', 'outro');--> statement-breakpoint
CREATE TYPE "public"."obrigacao_status" AS ENUM('pendente', 'paga', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."parcela_status" AS ENUM('pendente', 'paga');--> statement-breakpoint
CREATE TYPE "public"."recebivel_status" AS ENUM('pendente', 'recebido', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."reembolso_status" AS ENUM('pendente', 'parcial', 'liquidado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."venda_status" AS ENUM('rascunho', 'confirmada', 'cancelada');--> statement-breakpoint
CREATE TABLE "adiantamentos" (
	"id" uuid PRIMARY KEY NOT NULL,
	"compra_id" uuid NOT NULL,
	"valor" numeric(12, 2) NOT NULL,
	"valor_liquidado" numeric(12, 2) DEFAULT '0' NOT NULL,
	"status" "adiantamento_status" DEFAULT 'pendente' NOT NULL,
	"descricao" text NOT NULL,
	"liquidado_em" text
);
--> statement-breakpoint
CREATE TABLE "auditoria_entradas" (
	"id" uuid PRIMARY KEY NOT NULL,
	"quando" timestamp with time zone DEFAULT now() NOT NULL,
	"entidade" text NOT NULL,
	"entidade_id" text NOT NULL,
	"acao" text NOT NULL,
	"campos" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "canais_venda" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cartoes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"titular" text NOT NULL,
	"instituicao" text NOT NULL,
	"tipo" "cartao_tipo" NOT NULL,
	"dia_fechamento" integer NOT NULL,
	"dia_vencimento" integer NOT NULL,
	"status" "cartao_status" DEFAULT 'ativo' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "compra_custos_extras" (
	"id" uuid PRIMARY KEY NOT NULL,
	"compra_id" uuid NOT NULL,
	"descricao" text NOT NULL,
	"valor" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "compras" (
	"id" uuid PRIMARY KEY NOT NULL,
	"fornecedor" text NOT NULL,
	"data" text NOT NULL,
	"produto_nome" text NOT NULL,
	"produto_id" uuid,
	"quantidade" integer NOT NULL,
	"valor_unitario" numeric(12, 2) NOT NULL,
	"lucro_percentual" numeric(8, 2),
	"total" numeric(12, 2) NOT NULL,
	"forma_pagamento" "forma_pagamento_compra" NOT NULL,
	"cartao_id" uuid,
	"conta_compra_id" uuid,
	"numero_parcelas" integer DEFAULT 1 NOT NULL,
	"pagamento_pessoal" boolean DEFAULT false NOT NULL,
	"status" "compra_status" DEFAULT 'comprada' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conciliacao_importacoes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nome_arquivo" text NOT NULL,
	"importado_em" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conciliacao_itens" (
	"id" uuid PRIMARY KEY NOT NULL,
	"importacao_id" uuid NOT NULL,
	"data_extrato" text NOT NULL,
	"valor" numeric(12, 2) NOT NULL,
	"descricao_extrato" text NOT NULL,
	"status" "conciliacao_item_status" DEFAULT 'pendente' NOT NULL,
	"movimento_caixa_id" text,
	"motivo_ignorado" text
);
--> statement-breakpoint
CREATE TABLE "contas_compra" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"emprestimo_consigo_mesmo" boolean DEFAULT false NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "despesas_operacionais" (
	"id" uuid PRIMARY KEY NOT NULL,
	"descricao" text NOT NULL,
	"categoria" text NOT NULL,
	"valor" numeric(12, 2) NOT NULL,
	"data_competencia" text NOT NULL,
	"data_pagamento" text,
	"status" "despesa_status" DEFAULT 'pendente' NOT NULL,
	"observacao" text
);
--> statement-breakpoint
CREATE TABLE "emprestimos_self" (
	"id" uuid PRIMARY KEY NOT NULL,
	"compra_id" uuid NOT NULL,
	"conta_compra_id" uuid NOT NULL,
	"valor" numeric(12, 2) NOT NULL,
	"valor_devolvido" numeric(12, 2) DEFAULT '0' NOT NULL,
	"status" "emprestimo_self_status" DEFAULT 'aberto' NOT NULL,
	"descricao" text NOT NULL,
	"liquidado_em" text
);
--> statement-breakpoint
CREATE TABLE "faturas_pagas" (
	"cartao_id" uuid NOT NULL,
	"competencia" text NOT NULL,
	"data_pagamento" text NOT NULL,
	"valor_total" numeric(12, 2) NOT NULL,
	CONSTRAINT "faturas_pagas_cartao_competencia" UNIQUE("cartao_id","competencia")
);
--> statement-breakpoint
CREATE TABLE "lotes_custo" (
	"id" uuid PRIMARY KEY NOT NULL,
	"produto_id" uuid NOT NULL,
	"compra_id" uuid NOT NULL,
	"data" text NOT NULL,
	"quantidade" integer NOT NULL,
	"quantidade_restante" integer NOT NULL,
	"custo_unitario" numeric(12, 2) NOT NULL,
	"custo_total" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "movimentacoes_estoque" (
	"id" uuid PRIMARY KEY NOT NULL,
	"produto_id" uuid NOT NULL,
	"tipo" "movimentacao_tipo" NOT NULL,
	"quantidade" integer NOT NULL,
	"data" text NOT NULL,
	"compra_id" uuid,
	"venda_id" uuid,
	"observacao" text
);
--> statement-breakpoint
CREATE TABLE "obrigacoes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"origem" "obrigacao_origem" NOT NULL,
	"referencia_id" uuid,
	"descricao" text NOT NULL,
	"valor" numeric(12, 2) NOT NULL,
	"vencimento" text NOT NULL,
	"status" "obrigacao_status" DEFAULT 'pendente' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parcelas" (
	"id" uuid PRIMARY KEY NOT NULL,
	"compra_id" uuid NOT NULL,
	"cartao_id" uuid NOT NULL,
	"indice" integer NOT NULL,
	"total_parcelas" integer NOT NULL,
	"valor" numeric(12, 2) NOT NULL,
	"competencia" text NOT NULL,
	"status" "parcela_status" DEFAULT 'pendente' NOT NULL,
	"produto_resumo" text NOT NULL,
	CONSTRAINT "parcelas_compra_indice" UNIQUE("compra_id","indice")
);
--> statement-breakpoint
CREATE TABLE "produtos" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"sku" text,
	"link" text,
	"preco_alvo" numeric(12, 2),
	"ativo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recebiveis" (
	"id" uuid PRIMARY KEY NOT NULL,
	"origem" text NOT NULL,
	"referencia" text,
	"valor" numeric(12, 2) NOT NULL,
	"data_prevista" text NOT NULL,
	"data_recebida" text,
	"status" "recebivel_status" DEFAULT 'pendente' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reembolsos" (
	"id" uuid PRIMARY KEY NOT NULL,
	"adiantamento_id" uuid NOT NULL,
	"compra_id" uuid NOT NULL,
	"valor" numeric(12, 2) NOT NULL,
	"status" "reembolso_status" DEFAULT 'pendente' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "venda_item_alocacoes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"venda_item_id" uuid NOT NULL,
	"lote_id" uuid NOT NULL,
	"quantidade" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "venda_itens" (
	"id" uuid PRIMARY KEY NOT NULL,
	"venda_id" uuid NOT NULL,
	"produto_id" uuid NOT NULL,
	"quantidade" integer NOT NULL,
	"preco_unitario" numeric(12, 2) NOT NULL,
	"cmv_total" numeric(12, 2)
);
--> statement-breakpoint
CREATE TABLE "vendas" (
	"id" uuid PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"canal" text NOT NULL,
	"taxas" numeric(12, 2),
	"valor_total" numeric(12, 2) NOT NULL,
	"status" "venda_status" DEFAULT 'rascunho' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "adiantamentos" ADD CONSTRAINT "adiantamentos_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compra_custos_extras" ADD CONSTRAINT "compra_custos_extras_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compras" ADD CONSTRAINT "compras_produto_id_produtos_id_fk" FOREIGN KEY ("produto_id") REFERENCES "public"."produtos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compras" ADD CONSTRAINT "compras_cartao_id_cartoes_id_fk" FOREIGN KEY ("cartao_id") REFERENCES "public"."cartoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compras" ADD CONSTRAINT "compras_conta_compra_id_contas_compra_id_fk" FOREIGN KEY ("conta_compra_id") REFERENCES "public"."contas_compra"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conciliacao_itens" ADD CONSTRAINT "conciliacao_itens_importacao_id_conciliacao_importacoes_id_fk" FOREIGN KEY ("importacao_id") REFERENCES "public"."conciliacao_importacoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emprestimos_self" ADD CONSTRAINT "emprestimos_self_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emprestimos_self" ADD CONSTRAINT "emprestimos_self_conta_compra_id_contas_compra_id_fk" FOREIGN KEY ("conta_compra_id") REFERENCES "public"."contas_compra"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "faturas_pagas" ADD CONSTRAINT "faturas_pagas_cartao_id_cartoes_id_fk" FOREIGN KEY ("cartao_id") REFERENCES "public"."cartoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes_custo" ADD CONSTRAINT "lotes_custo_produto_id_produtos_id_fk" FOREIGN KEY ("produto_id") REFERENCES "public"."produtos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes_custo" ADD CONSTRAINT "lotes_custo_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimentacoes_estoque" ADD CONSTRAINT "movimentacoes_estoque_produto_id_produtos_id_fk" FOREIGN KEY ("produto_id") REFERENCES "public"."produtos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimentacoes_estoque" ADD CONSTRAINT "movimentacoes_estoque_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parcelas" ADD CONSTRAINT "parcelas_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parcelas" ADD CONSTRAINT "parcelas_cartao_id_cartoes_id_fk" FOREIGN KEY ("cartao_id") REFERENCES "public"."cartoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reembolsos" ADD CONSTRAINT "reembolsos_adiantamento_id_adiantamentos_id_fk" FOREIGN KEY ("adiantamento_id") REFERENCES "public"."adiantamentos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reembolsos" ADD CONSTRAINT "reembolsos_compra_id_compras_id_fk" FOREIGN KEY ("compra_id") REFERENCES "public"."compras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "venda_item_alocacoes" ADD CONSTRAINT "venda_item_alocacoes_venda_item_id_venda_itens_id_fk" FOREIGN KEY ("venda_item_id") REFERENCES "public"."venda_itens"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "venda_item_alocacoes" ADD CONSTRAINT "venda_item_alocacoes_lote_id_lotes_custo_id_fk" FOREIGN KEY ("lote_id") REFERENCES "public"."lotes_custo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "venda_itens" ADD CONSTRAINT "venda_itens_venda_id_vendas_id_fk" FOREIGN KEY ("venda_id") REFERENCES "public"."vendas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "venda_itens" ADD CONSTRAINT "venda_itens_produto_id_produtos_id_fk" FOREIGN KEY ("produto_id") REFERENCES "public"."produtos"("id") ON DELETE no action ON UPDATE no action;