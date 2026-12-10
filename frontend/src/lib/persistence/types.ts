export type ContaCompra = {
  id: string
  nome: string
  emprestimoConsigoMesmo: boolean
  ativo: boolean
}

export type CanalVenda = {
  id: string
  nome: string
  ativo: boolean
}

export type CartaoTipo = 'pessoal' | 'empresarial'

export type Cartao = {
  id: string
  titular: string
  instituicao: string
  tipo: CartaoTipo
  diaFechamento: number
  diaVencimento: number
  status: 'ativo' | 'inativo'
}

export type Produto = {
  id: string
  nome: string
  sku?: string
  link?: string
  precoAlvo?: number
  ativo: boolean
}

export type LoteCusto = {
  id: string
  produtoId: string
  compraId: string
  data: string
  quantidade: number
  quantidadeRestante: number
  custoUnitario: number
  custoTotal: number
}

export type MovimentacaoTipo =
  | 'entrada_compra'
  | 'entrada_ajuste'
  | 'saida_venda'
  | 'saida_ajuste'
  | 'devolucao_venda'
  | 'perda'

export type MovimentacaoEstoque = {
  id: string
  produtoId: string
  tipo: MovimentacaoTipo
  quantidade: number
  data: string
  compraId?: string
  vendaId?: string
  observacao?: string
}

export type VendaStatus = 'rascunho' | 'confirmada' | 'cancelada'

export type VendaItemFifoAlocacao = {
  loteId: string
  quantidade: number
}

export type VendaItem = {
  produtoId: string
  quantidade: number
  precoUnitario: number
  cmvTotal?: number
  alocacoesFifo?: VendaItemFifoAlocacao[]
}

export type Venda = {
  id: string
  data: string
  canal: string
  itens: VendaItem[]
  taxas?: number
  valorTotal: number
  status: VendaStatus
}

export type CompraStatus = 'rascunho' | 'comprada' | 'recebida' | 'em_estoque'

export type FormaPagamentoCompra = 'pix' | 'cartao' | 'boleto' | 'conta'

export type Compra = {
  id: string
  fornecedor: string
  data: string
  produtoNome: string
  produtoId?: string
  quantidade: number
  valorUnitario: number
  /** Lucro ou margem informativa em R$ (D2), preenchida manualmente. */
  lucroInformado?: number
  /** Links ou notas de onde vai revender (ex. anuncio ML). */
  localRevenda?: string
  custosExtras: { descricao: string; valor: number }[]
  total: number
  formaPagamento: FormaPagamentoCompra
  cartaoId?: string
  contaCompraId?: string
  numeroParcelas: number
  pagamentoPessoal: boolean
  status: CompraStatus
}

export type Parcela = {
  id: string
  compraId: string
  cartaoId: string
  indice: number
  totalParcelas: number
  valor: number
  competencia: string
  status: 'pendente' | 'paga'
  produtoResumo: string
}

export type FaturaPagaChave = {
  cartaoId: string
  competencia: string
}

export type FaturaPaga = {
  cartaoId: string
  competencia: string
  dataPagamento: string
  valorTotal: number
}

export type DespesaStatus = 'pendente' | 'paga' | 'cancelada'

export type DespesaOperacional = {
  id: string
  descricao: string
  categoria: string
  valor: number
  dataCompetencia: string
  dataPagamento?: string
  status: DespesaStatus
  observacao?: string
}

export type AuditoriaAcao =
  | 'criar'
  | 'editar'
  | 'cancelar'
  | 'pagar'
  | 'liquidar'
  | 'ajustar'

export type AuditoriaCampoDelta = {
  campo: string
  antes?: string
  depois?: string
}

export type AuditoriaEntrada = {
  id: string
  quando: string
  entidade: string
  entidadeId: string
  acao: AuditoriaAcao
  campos: AuditoriaCampoDelta[]
}

export type ConciliacaoItemStatus = 'pendente' | 'vinculado' | 'ignorado'

export type ConciliacaoItem = {
  id: string
  importacaoId: string
  dataExtrato: string
  valor: number
  descricaoExtrato: string
  status: ConciliacaoItemStatus
  movimentoCaixaId?: string
  motivoIgnorado?: string
}

export type ConciliacaoImportacao = {
  id: string
  nomeArquivo: string
  importadoEm: string
  itens: ConciliacaoItem[]
}

export type MovimentoCaixaTipo = 'entrada' | 'saida'

export type MovimentoCaixaReferencia =
  | 'recebivel'
  | 'fatura'
  | 'despesa'
  | 'reembolso'
  | 'emprestimo'

export type MovimentoCaixa = {
  id: string
  data: string
  tipo: MovimentoCaixaTipo
  valor: number
  origem: string
  referenciaTipo: MovimentoCaixaReferencia
  referenciaId: string
  descricao: string
}

export type AdiantamentoStatus =
  | 'pendente'
  | 'parcialmente_reembolsado'
  | 'liquidado'
  | 'cancelado'

export type Adiantamento = {
  id: string
  compraId: string
  valor: number
  valorLiquidado: number
  status: AdiantamentoStatus
  descricao: string
  liquidadoEm?: string
}

export type EmprestimoSelfStatus = 'aberto' | 'parcial' | 'liquidado' | 'cancelado'

export type EmprestimoSelf = {
  id: string
  compraId: string
  contaCompraId: string
  valor: number
  valorDevolvido: number
  status: EmprestimoSelfStatus
  descricao: string
  liquidadoEm?: string
}

export type ObrigacaoStatus = 'pendente' | 'paga' | 'cancelada'

export type Obrigacao = {
  id: string
  origem: 'parcela' | 'reembolso' | 'emprestimo' | 'outro'
  referenciaId?: string
  descricao: string
  valor: number
  vencimento: string
  status: ObrigacaoStatus
}

export type RecebivelStatus = 'pendente' | 'recebido' | 'cancelado'

export type Recebivel = {
  id: string
  origem: string
  referencia?: string
  valor: number
  dataPrevista: string
  dataRecebida?: string
  status: RecebivelStatus
}

export type ReembolsoStatus = 'pendente' | 'parcial' | 'liquidado' | 'cancelado'

export type Reembolso = {
  id: string
  adiantamentoId: string
  compraId: string
  valor: number
  status: ReembolsoStatus
}

export type ErpStoreDataV1 = {
  version: 1
  contasCompra: ContaCompra[]
  canaisVenda: CanalVenda[]
  cartoes: Cartao[]
  produtos: Produto[]
  lotesCusto: Omit<LoteCusto, 'quantidadeRestante'>[]
  compras: Compra[]
  parcelas: Parcela[]
  faturasPagas: FaturaPagaChave[]
  adiantamentos: Adiantamento[]
  emprestimosSelf: EmprestimoSelf[]
  obrigacoes: Obrigacao[]
  recebiveis: Recebivel[]
  reembolsos: Reembolso[]
}

export type ErpStoreDataV2 = {
  version: 2
  contasCompra: ContaCompra[]
  canaisVenda: CanalVenda[]
  cartoes: Cartao[]
  produtos: Produto[]
  lotesCusto: LoteCusto[]
  compras: Compra[]
  parcelas: Parcela[]
  faturasPagas: FaturaPagaChave[]
  adiantamentos: Adiantamento[]
  emprestimosSelf: EmprestimoSelf[]
  obrigacoes: Obrigacao[]
  recebiveis: Recebivel[]
  reembolsos: Reembolso[]
  movimentacoesEstoque: MovimentacaoEstoque[]
  vendas: Venda[]
}

export type ErpStoreData = {
  version: 3
  contasCompra: ContaCompra[]
  canaisVenda: CanalVenda[]
  cartoes: Cartao[]
  produtos: Produto[]
  lotesCusto: LoteCusto[]
  compras: Compra[]
  parcelas: Parcela[]
  faturasPagas: FaturaPaga[]
  adiantamentos: Adiantamento[]
  emprestimosSelf: EmprestimoSelf[]
  obrigacoes: Obrigacao[]
  recebiveis: Recebivel[]
  reembolsos: Reembolso[]
  movimentacoesEstoque: MovimentacaoEstoque[]
  vendas: Venda[]
  despesasOperacionais: DespesaOperacional[]
  auditoria: AuditoriaEntrada[]
  conciliacoes: ConciliacaoImportacao[]
}

export type ErpStoreSnapshot = Readonly<ErpStoreData>