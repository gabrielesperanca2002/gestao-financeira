/**
 * Schema Drizzle v3 — espelha `frontend/src/lib/persistence/types.ts` (ErpStoreData).
 */
import { boolean, integer, jsonb, numeric, pgEnum, pgTable, text, timestamp, unique, uuid, } from 'drizzle-orm/pg-core';
export const cartaoTipoEnum = pgEnum('cartao_tipo', ['pessoal', 'empresarial']);
export const cartaoStatusEnum = pgEnum('cartao_status', ['ativo', 'inativo']);
export const compraStatusEnum = pgEnum('compra_status', [
    'rascunho',
    'comprada',
    'recebida',
    'em_estoque',
]);
export const formaPagamentoEnum = pgEnum('forma_pagamento_compra', [
    'pix',
    'cartao',
    'boleto',
    'conta',
]);
export const parcelaStatusEnum = pgEnum('parcela_status', ['pendente', 'paga']);
export const movimentacaoTipoEnum = pgEnum('movimentacao_tipo', [
    'entrada_compra',
    'entrada_ajuste',
    'saida_venda',
    'saida_ajuste',
    'devolucao_venda',
    'perda',
]);
export const vendaStatusEnum = pgEnum('venda_status', [
    'rascunho',
    'confirmada',
    'cancelada',
]);
export const despesaStatusEnum = pgEnum('despesa_status', [
    'pendente',
    'paga',
    'cancelada',
]);
export const adiantamentoStatusEnum = pgEnum('adiantamento_status', [
    'pendente',
    'parcialmente_reembolsado',
    'liquidado',
    'cancelado',
]);
export const emprestimoSelfStatusEnum = pgEnum('emprestimo_self_status', [
    'aberto',
    'parcial',
    'liquidado',
    'cancelado',
]);
export const obrigacaoStatusEnum = pgEnum('obrigacao_status', [
    'pendente',
    'paga',
    'cancelada',
]);
export const obrigacaoOrigemEnum = pgEnum('obrigacao_origem', [
    'parcela',
    'reembolso',
    'emprestimo',
    'outro',
]);
export const recebivelStatusEnum = pgEnum('recebivel_status', [
    'pendente',
    'recebido',
    'cancelado',
]);
export const reembolsoStatusEnum = pgEnum('reembolso_status', [
    'pendente',
    'parcial',
    'liquidado',
    'cancelado',
]);
export const conciliacaoItemStatusEnum = pgEnum('conciliacao_item_status', [
    'pendente',
    'vinculado',
    'ignorado',
]);
/** ContaCompra */
export const contasCompra = pgTable('contas_compra', {
    id: uuid('id').primaryKey(),
    nome: text('nome').notNull(),
    emprestimoConsigoMesmo: boolean('emprestimo_consigo_mesmo').notNull().default(false),
    ativo: boolean('ativo').notNull().default(true),
});
/** CanalVenda */
export const canaisVenda = pgTable('canais_venda', {
    id: uuid('id').primaryKey(),
    nome: text('nome').notNull(),
    ativo: boolean('ativo').notNull().default(true),
});
/** Cartao */
export const cartoes = pgTable('cartoes', {
    id: uuid('id').primaryKey(),
    titular: text('titular').notNull(),
    instituicao: text('instituicao').notNull(),
    tipo: cartaoTipoEnum('tipo').notNull(),
    diaFechamento: integer('dia_fechamento').notNull(),
    diaVencimento: integer('dia_vencimento').notNull(),
    status: cartaoStatusEnum('status').notNull().default('ativo'),
});
/** Produto */
export const produtos = pgTable('produtos', {
    id: uuid('id').primaryKey(),
    nome: text('nome').notNull(),
    sku: text('sku'),
    link: text('link'),
    precoAlvo: numeric('preco_alvo', { precision: 12, scale: 2 }),
    ativo: boolean('ativo').notNull().default(true),
});
/** Compra */
export const compras = pgTable('compras', {
    id: uuid('id').primaryKey(),
    fornecedor: text('fornecedor').notNull(),
    data: text('data').notNull(),
    produtoNome: text('produto_nome').notNull(),
    produtoId: uuid('produto_id').references(() => produtos.id),
    quantidade: integer('quantidade').notNull(),
    valorUnitario: numeric('valor_unitario', { precision: 12, scale: 2 }).notNull(),
    /** Valor informativo em R$ (D2), coluna legada `lucro_percentual`. */
    lucroInformado: numeric('lucro_percentual', { precision: 12, scale: 2 }),
    localRevenda: text('local_revenda'),
    total: numeric('total', { precision: 12, scale: 2 }).notNull(),
    formaPagamento: formaPagamentoEnum('forma_pagamento').notNull(),
    cartaoId: uuid('cartao_id').references(() => cartoes.id),
    contaCompraId: uuid('conta_compra_id').references(() => contasCompra.id),
    numeroParcelas: integer('numero_parcelas').notNull().default(1),
    pagamentoPessoal: boolean('pagamento_pessoal').notNull().default(false),
    status: compraStatusEnum('status').notNull().default('comprada'),
});
export const compraCustosExtras = pgTable('compra_custos_extras', {
    id: uuid('id').primaryKey(),
    compraId: uuid('compra_id')
        .notNull()
        .references(() => compras.id, { onDelete: 'cascade' }),
    descricao: text('descricao').notNull(),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
});
/** LoteCusto */
export const lotesCusto = pgTable('lotes_custo', {
    id: uuid('id').primaryKey(),
    produtoId: uuid('produto_id')
        .notNull()
        .references(() => produtos.id),
    compraId: uuid('compra_id')
        .notNull()
        .references(() => compras.id),
    data: text('data').notNull(),
    quantidade: integer('quantidade').notNull(),
    quantidadeRestante: integer('quantidade_restante').notNull(),
    custoUnitario: numeric('custo_unitario', { precision: 12, scale: 2 }).notNull(),
    custoTotal: numeric('custo_total', { precision: 12, scale: 2 }).notNull(),
});
/** Parcela — unique (compra_id, indice) */
export const parcelas = pgTable('parcelas', {
    id: uuid('id').primaryKey(),
    compraId: uuid('compra_id')
        .notNull()
        .references(() => compras.id, { onDelete: 'cascade' }),
    cartaoId: uuid('cartao_id')
        .notNull()
        .references(() => cartoes.id),
    indice: integer('indice').notNull(),
    totalParcelas: integer('total_parcelas').notNull(),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    competencia: text('competencia').notNull(),
    status: parcelaStatusEnum('status').notNull().default('pendente'),
    produtoResumo: text('produto_resumo').notNull(),
}, (t) => [unique('parcelas_compra_indice').on(t.compraId, t.indice)]);
/** FaturaPaga — unique (cartao_id, competencia) */
export const faturasPagas = pgTable('faturas_pagas', {
    cartaoId: uuid('cartao_id')
        .notNull()
        .references(() => cartoes.id),
    competencia: text('competencia').notNull(),
    dataPagamento: text('data_pagamento').notNull(),
    valorTotal: numeric('valor_total', { precision: 12, scale: 2 }).notNull(),
}, (t) => [unique('faturas_pagas_cartao_competencia').on(t.cartaoId, t.competencia)]);
export const adiantamentos = pgTable('adiantamentos', {
    id: uuid('id').primaryKey(),
    compraId: uuid('compra_id')
        .notNull()
        .references(() => compras.id),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    valorLiquidado: numeric('valor_liquidado', { precision: 12, scale: 2 }).notNull().default('0'),
    status: adiantamentoStatusEnum('status').notNull().default('pendente'),
    descricao: text('descricao').notNull(),
    liquidadoEm: text('liquidado_em'),
});
export const emprestimosSelf = pgTable('emprestimos_self', {
    id: uuid('id').primaryKey(),
    compraId: uuid('compra_id')
        .notNull()
        .references(() => compras.id),
    contaCompraId: uuid('conta_compra_id')
        .notNull()
        .references(() => contasCompra.id),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    valorDevolvido: numeric('valor_devolvido', { precision: 12, scale: 2 }).notNull().default('0'),
    status: emprestimoSelfStatusEnum('status').notNull().default('aberto'),
    descricao: text('descricao').notNull(),
    liquidadoEm: text('liquidado_em'),
});
export const reembolsos = pgTable('reembolsos', {
    id: uuid('id').primaryKey(),
    adiantamentoId: uuid('adiantamento_id')
        .notNull()
        .references(() => adiantamentos.id),
    compraId: uuid('compra_id')
        .notNull()
        .references(() => compras.id),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    status: reembolsoStatusEnum('status').notNull().default('pendente'),
});
export const obrigacoes = pgTable('obrigacoes', {
    id: uuid('id').primaryKey(),
    origem: obrigacaoOrigemEnum('origem').notNull(),
    referenciaId: uuid('referencia_id'),
    descricao: text('descricao').notNull(),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    vencimento: text('vencimento').notNull(),
    status: obrigacaoStatusEnum('status').notNull().default('pendente'),
});
export const recebiveis = pgTable('recebiveis', {
    id: uuid('id').primaryKey(),
    origem: text('origem').notNull(),
    referencia: text('referencia'),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    dataPrevista: text('data_prevista').notNull(),
    dataRecebida: text('data_recebida'),
    status: recebivelStatusEnum('status').notNull().default('pendente'),
});
export const movimentacoesEstoque = pgTable('movimentacoes_estoque', {
    id: uuid('id').primaryKey(),
    produtoId: uuid('produto_id')
        .notNull()
        .references(() => produtos.id),
    tipo: movimentacaoTipoEnum('tipo').notNull(),
    quantidade: integer('quantidade').notNull(),
    data: text('data').notNull(),
    compraId: uuid('compra_id').references(() => compras.id),
    vendaId: uuid('venda_id'),
    observacao: text('observacao'),
});
export const vendas = pgTable('vendas', {
    id: uuid('id').primaryKey(),
    data: text('data').notNull(),
    canal: text('canal').notNull(),
    taxas: numeric('taxas', { precision: 12, scale: 2 }),
    valorTotal: numeric('valor_total', { precision: 12, scale: 2 }).notNull(),
    status: vendaStatusEnum('status').notNull().default('rascunho'),
});
export const vendaItens = pgTable('venda_itens', {
    id: uuid('id').primaryKey(),
    vendaId: uuid('venda_id')
        .notNull()
        .references(() => vendas.id, { onDelete: 'cascade' }),
    produtoId: uuid('produto_id')
        .notNull()
        .references(() => produtos.id),
    quantidade: integer('quantidade').notNull(),
    precoUnitario: numeric('preco_unitario', { precision: 12, scale: 2 }).notNull(),
    cmvTotal: numeric('cmv_total', { precision: 12, scale: 2 }),
});
export const vendaItemAlocacoes = pgTable('venda_item_alocacoes', {
    id: uuid('id').primaryKey(),
    vendaItemId: uuid('venda_item_id')
        .notNull()
        .references(() => vendaItens.id, { onDelete: 'cascade' }),
    loteId: uuid('lote_id')
        .notNull()
        .references(() => lotesCusto.id),
    quantidade: integer('quantidade').notNull(),
});
/** DespesaOperacional */
export const despesasOperacionais = pgTable('despesas_operacionais', {
    id: uuid('id').primaryKey(),
    descricao: text('descricao').notNull(),
    categoria: text('categoria').notNull(),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    dataCompetencia: text('data_competencia').notNull(),
    dataPagamento: text('data_pagamento'),
    status: despesaStatusEnum('status').notNull().default('pendente'),
    observacao: text('observacao'),
});
export const auditoriaEntradas = pgTable('auditoria_entradas', {
    id: uuid('id').primaryKey(),
    quando: timestamp('quando', { withTimezone: true }).notNull().defaultNow(),
    entidade: text('entidade').notNull(),
    entidadeId: text('entidade_id').notNull(),
    acao: text('acao').notNull(),
    campos: jsonb('campos').notNull().$type(),
});
export const conciliacaoImportacoes = pgTable('conciliacao_importacoes', {
    id: uuid('id').primaryKey(),
    nomeArquivo: text('nome_arquivo').notNull(),
    importadoEm: text('importado_em').notNull(),
});
export const conciliacaoItens = pgTable('conciliacao_itens', {
    id: uuid('id').primaryKey(),
    importacaoId: uuid('importacao_id')
        .notNull()
        .references(() => conciliacaoImportacoes.id, { onDelete: 'cascade' }),
    dataExtrato: text('data_extrato').notNull(),
    valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
    descricaoExtrato: text('descricao_extrato').notNull(),
    status: conciliacaoItemStatusEnum('status').notNull().default('pendente'),
    movimentoCaixaId: text('movimento_caixa_id'),
    motivoIgnorado: text('motivo_ignorado'),
});
