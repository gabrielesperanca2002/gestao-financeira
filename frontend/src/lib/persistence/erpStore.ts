import {
  canTransitionCompraStatus,
  nextCompraStatus,
} from '@/lib/domain/compraStatus'
import {
  getSaldo,
  temEntradaCompraParaCompra,
  validarItensContraSaldo,
} from '@/lib/domain/estoque'
import { splitAmountBrl } from '@/lib/domain/parcelas'
import {
  aplicarFifoEmLotes,
  calcularFifoItem,
  estornarFifoEmLotes,
} from '@/lib/domain/vendaCmv'
import { recordAuditoria } from '@/lib/persistence/audit'
import { competenciaFromDate } from '@/lib/persistence/competencia'
import {
  emptyStore,
  ensureStoreV3,
  loadStoreFromStorage,
  saveStoreToStorage,
} from '@/lib/persistence/storage'
import type {
  Adiantamento,
  CanalVenda,
  Cartao,
  Compra,
  ConciliacaoImportacao,
  ConciliacaoItem,
  ContaCompra,
  DespesaOperacional,
  EmprestimoSelf,
  ErpStoreData,
  ErpStoreSnapshot,
  FaturaPaga,
  LoteCusto,
  MovimentacaoEstoque,
  MovimentacaoTipo,
  Obrigacao,
  Parcela,
  Produto,
  Recebivel,
  Venda,
  VendaItem,
} from '@/lib/persistence/types'

export type SaveCompraInput = Omit<
  Compra,
  'id' | 'status' | 'total' | 'produtoId'
> & {
  totalCalculado: number
}

type Listener = () => void

let memory: ErpStoreData = emptyStore()
let snapshot: ErpStoreSnapshot = emptyStore()
let hydrated = false
const listeners = new Set<Listener>()

function syncSnapshot(): void {
  snapshot = structuredClone(memory)
}

function newId(): string {
  return crypto.randomUUID()
}

function emit(): void {
  saveStoreToStorage(memory)
  syncSnapshot()
  listeners.forEach((listener) => listener())
}

function memoryNeedsV3Repair(data: ErpStoreData): boolean {
  return (
    data.version !== 3 ||
    !Array.isArray(data.despesasOperacionais) ||
    !Array.isArray(data.auditoria) ||
    !Array.isArray(data.conciliacoes)
  )
}

function repairMemoryToV3IfNeeded(): void {
  if (!memoryNeedsV3Repair(memory)) return
  memory = ensureStoreV3(memory)
  saveStoreToStorage(memory)
  syncSnapshot()
  listeners.forEach((listener) => listener())
}

function ensureHydrated(): void {
  if (hydrated) {
    repairMemoryToV3IfNeeded()
    return
  }
  const loaded = loadStoreFromStorage()
  if (loaded.ok) {
    memory = loaded.data
  } else {
    memory = emptyStore()
    saveStoreToStorage(memory)
  }
  repairMemoryToV3IfNeeded()
  syncSnapshot()
  hydrated = true
}

export function subscribeErpStore(listener: Listener): () => void {
  ensureHydrated()
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getErpStoreSnapshot(): ErpStoreSnapshot {
  ensureHydrated()
  return snapshot
}

export function resetErpStore(): void {
  memory = emptyStore()
  hydrated = true
  syncSnapshot()
  emit()
}

function faturaKey(cartaoId: string, competencia: string): string {
  return `${cartaoId}:${competencia}`
}

export function isFaturaPaga(cartaoId: string, competencia: string): boolean {
  ensureHydrated()
  const key = faturaKey(cartaoId, competencia)
  return memory.faturasPagas.some(
    (f) => faturaKey(f.cartaoId, f.competencia) === key,
  )
}

export function upsertContaCompra(
  input: Omit<ContaCompra, 'id'> & { id?: string },
): ContaCompra {
  ensureHydrated()
  const item: ContaCompra = {
    id: input.id ?? newId(),
    nome: input.nome,
    emprestimoConsigoMesmo: input.emprestimoConsigoMesmo,
    ativo: input.ativo,
  }
  const idx = memory.contasCompra.findIndex((c) => c.id === item.id)
  if (idx >= 0) {
    memory.contasCompra[idx] = item
  } else {
    memory.contasCompra.push(item)
  }
  emit()
  return item
}

export function deleteContaCompra(id: string): void {
  ensureHydrated()
  memory.contasCompra = memory.contasCompra.filter((c) => c.id !== id)
  emit()
}

export function upsertCanalVenda(
  input: Omit<CanalVenda, 'id'> & { id?: string },
): CanalVenda {
  ensureHydrated()
  const item: CanalVenda = {
    id: input.id ?? newId(),
    nome: input.nome,
    ativo: input.ativo,
  }
  const idx = memory.canaisVenda.findIndex((c) => c.id === item.id)
  if (idx >= 0) {
    memory.canaisVenda[idx] = item
  } else {
    memory.canaisVenda.push(item)
  }
  emit()
  return item
}

export function deleteCanalVenda(id: string): void {
  ensureHydrated()
  memory.canaisVenda = memory.canaisVenda.filter((c) => c.id !== id)
  emit()
}

export function upsertCartao(
  input: Omit<Cartao, 'id'> & { id?: string },
): Cartao {
  ensureHydrated()
  const item: Cartao = {
    id: input.id ?? newId(),
    titular: input.titular,
    instituicao: input.instituicao,
    tipo: input.tipo,
    diaFechamento: input.diaFechamento,
    diaVencimento: input.diaVencimento,
    status: input.status,
  }
  const idx = memory.cartoes.findIndex((c) => c.id === item.id)
  if (idx >= 0) {
    memory.cartoes[idx] = item
  } else {
    memory.cartoes.push(item)
  }
  emit()
  return item
}

export function upsertProduto(
  input: Omit<Produto, 'id'> & { id?: string },
): Produto {
  ensureHydrated()
  const item: Produto = {
    id: input.id ?? newId(),
    nome: input.nome,
    sku: input.sku,
    link: input.link,
    precoAlvo: input.precoAlvo,
    ativo: input.ativo,
  }
  const idx = memory.produtos.findIndex((p) => p.id === item.id)
  if (idx >= 0) {
    memory.produtos[idx] = item
  } else {
    memory.produtos.push(item)
  }
  emit()
  return item
}

export function deleteProduto(id: string): void {
  ensureHydrated()
  memory.produtos = memory.produtos.filter((p) => p.id !== id)
  memory.lotesCusto = memory.lotesCusto.filter((l) => l.produtoId !== id)
  emit()
}

export function saveCompraFromForm(input: SaveCompraInput): Compra {
  ensureHydrated()

  const compraId = newId()
  let produto = memory.produtos.find(
    (p) => p.nome.toLowerCase() === input.produtoNome.trim().toLowerCase(),
  )
  if (!produto) {
    produto = upsertProduto({
      nome: input.produtoNome.trim(),
      ativo: true,
    })
  }

  const total = input.totalCalculado
  const custoUnitario =
    input.quantidade > 0 ? total / input.quantidade : total

  const lote: LoteCusto = {
    id: newId(),
    produtoId: produto.id,
    compraId,
    data: input.data,
    quantidade: input.quantidade,
    quantidadeRestante: 0,
    custoUnitario: Math.round(custoUnitario * 100) / 100,
    custoTotal: total,
  }
  memory.lotesCusto.push(lote)

  const compra: Compra = {
    id: compraId,
    fornecedor: input.fornecedor,
    data: input.data,
    produtoNome: input.produtoNome,
    produtoId: produto.id,
    quantidade: input.quantidade,
    valorUnitario: input.valorUnitario,
    lucroInformado: input.lucroInformado,
    localRevenda: input.localRevenda,
    custosExtras: input.custosExtras,
    total,
    formaPagamento: input.formaPagamento,
    cartaoId: input.cartaoId,
    contaCompraId: input.contaCompraId,
    numeroParcelas: input.numeroParcelas,
    pagamentoPessoal: input.pagamentoPessoal,
    status: 'comprada',
  }
  memory.compras.push(compra)
  recordAuditoria(memory, {
    entidade: 'compra',
    entidadeId: compraId,
    acao: 'criar',
    campos: [
      { campo: 'fornecedor', depois: compra.fornecedor },
      { campo: 'total', depois: String(compra.total) },
    ],
  })

  const cartao =
    input.cartaoId != null
      ? memory.cartoes.find((c) => c.id === input.cartaoId)
      : undefined

  if (input.formaPagamento === 'cartao' && cartao && input.numeroParcelas >= 1) {
    const valores = splitAmountBrl(total, input.numeroParcelas)
    valores.forEach((valor, index) => {
      const parcela: Parcela = {
        id: newId(),
        compraId,
        cartaoId: cartao.id,
        indice: index + 1,
        totalParcelas: input.numeroParcelas,
        valor,
        competencia: competenciaFromDate(input.data, index),
        status: 'pendente',
        produtoResumo: input.produtoNome,
      }
      memory.parcelas.push(parcela)

      const obrigacao: Obrigacao = {
        id: newId(),
        origem: 'parcela',
        referenciaId: parcela.id,
        descricao: `Parcela ${parcela.indice}/${parcela.totalParcelas} — ${input.produtoNome}`,
        valor: parcela.valor,
        vencimento: `${parcela.competencia}-28`,
        status: 'pendente',
      }
      memory.obrigacoes.push(obrigacao)
    })
  } else if (input.formaPagamento !== 'cartao') {
    const obrigacao: Obrigacao = {
      id: newId(),
      origem: 'outro',
      referenciaId: compraId,
      descricao: `Compra ${input.fornecedor} — ${input.produtoNome}`,
      valor: total,
      vencimento: input.data,
      status: 'pendente',
    }
    memory.obrigacoes.push(obrigacao)
  }

  const geraAdiantamento =
    input.pagamentoPessoal || (cartao != null && cartao.tipo === 'pessoal')

  if (geraAdiantamento) {
    const adiantamento: Adiantamento = {
      id: newId(),
      compraId,
      valor: total,
      valorLiquidado: 0,
      status: 'pendente',
      descricao: `Adiantamento — compra ${input.produtoNome}`,
    }
    memory.adiantamentos.push(adiantamento)
  }

  if (input.contaCompraId) {
    const conta = memory.contasCompra.find((c) => c.id === input.contaCompraId)
    if (conta?.emprestimoConsigoMesmo) {
      const emp: EmprestimoSelf = {
        id: newId(),
        compraId,
        contaCompraId: conta.id,
        valor: total,
        valorDevolvido: 0,
        status: 'aberto',
        descricao: `Devolver — ${conta.nome}`,
      }
      memory.emprestimosSelf.push(emp)

      const obrigacao: Obrigacao = {
        id: newId(),
        origem: 'emprestimo',
        referenciaId: emp.id,
        descricao: `Empréstimo consigo mesmo — ${conta.nome}`,
        valor: total,
        vencimento: input.data,
        status: 'pendente',
      }
      memory.obrigacoes.push(obrigacao)
    }
  }

  emit()
  return compra
}

export function advanceCompraStatus(compraId: string): Compra | null {
  ensureHydrated()
  const compra = memory.compras.find((c) => c.id === compraId)
  if (!compra) return null

  const next = nextCompraStatus(compra.status)
  if (!next || !canTransitionCompraStatus(compra.status, next)) return null

  compra.status = next
  if (next === 'em_estoque') {
    aplicarEntradaCompra(compraId)
  }
  emit()
  return compra
}

function aplicarEntradaCompra(compraId: string): boolean {
  const compra = memory.compras.find((c) => c.id === compraId)
  if (!compra || !compra.produtoId) return false

  if (temEntradaCompraParaCompra(memory.movimentacoesEstoque, compraId)) {
    return false
  }

  const lote = memory.lotesCusto.find((l) => l.compraId === compraId)
  if (!lote) return false

  const mov: MovimentacaoEstoque = {
    id: newId(),
    produtoId: compra.produtoId,
    tipo: 'entrada_compra',
    quantidade: compra.quantidade,
    data: compra.data,
    compraId,
  }
  memory.movimentacoesEstoque.push(mov)
  lote.quantidadeRestante = compra.quantidade
  return true
}

export function registrarEntradaCompra(compraId: string): boolean {
  ensureHydrated()
  const applied = aplicarEntradaCompra(compraId)
  if (applied) emit()
  return applied
}

export type RegistrarAjusteInput = {
  produtoId: string
  tipo: Extract<MovimentacaoTipo, 'entrada_ajuste' | 'saida_ajuste' | 'perda'>
  quantidade: number
  data: string
  observacao?: string
}

export type RegistrarAjusteResult =
  | { ok: true; movimentacao: MovimentacaoEstoque }
  | { ok: false; code: 'saldo_insuficiente'; saldo: number }

export function registrarAjusteEstoque(
  input: RegistrarAjusteInput,
): RegistrarAjusteResult {
  ensureHydrated()
  const qty = Math.floor(input.quantidade)
  if (qty <= 0) {
    return { ok: false, code: 'saldo_insuficiente', saldo: 0 }
  }

  if (input.tipo === 'saida_ajuste' || input.tipo === 'perda') {
    const saldo = getSaldo(memory.movimentacoesEstoque, input.produtoId)
    if (qty > saldo) {
      return { ok: false, code: 'saldo_insuficiente', saldo }
    }
  }

  const mov: MovimentacaoEstoque = {
    id: newId(),
    produtoId: input.produtoId,
    tipo: input.tipo,
    quantidade: qty,
    data: input.data,
    observacao: input.observacao,
  }
  memory.movimentacoesEstoque.push(mov)
  recordAuditoria(memory, {
    entidade: 'estoque',
    entidadeId: mov.id,
    acao: 'ajustar',
    campos: [
      { campo: 'tipo', depois: mov.tipo },
      { campo: 'quantidade', depois: String(mov.quantidade) },
    ],
  })
  emit()
  return { ok: true, movimentacao: mov }
}

export type ConfirmarVendaInput = {
  data: string
  canal: string
  itens: { produtoId: string; quantidade: number; precoUnitario: number }[]
  taxas?: number
}

export type ConfirmarVendaResult =
  | { ok: true; venda: Venda }
  | {
      ok: false
      code: 'saldo_insuficiente'
      produtoId: string
      saldo: number
      solicitado: number
    }

export function confirmarVenda(input: ConfirmarVendaInput): ConfirmarVendaResult {
  ensureHydrated()
  const itensNormalizados = input.itens.map((i) => ({
    produtoId: i.produtoId,
    quantidade: Math.floor(i.quantidade),
    precoUnitario: i.precoUnitario,
  }))

  const saldoCheck = validarItensContraSaldo(
    memory.movimentacoesEstoque,
    itensNormalizados,
  )
  if (!saldoCheck.ok) {
    return {
      ok: false,
      code: 'saldo_insuficiente',
      produtoId: saldoCheck.produtoId,
      saldo: saldoCheck.saldo,
      solicitado: saldoCheck.solicitado,
    }
  }

  const vendaId = newId()
  const lotesTrabalho = memory.lotesCusto.map((l) => ({ ...l }))
  const plano: {
    item: (typeof itensNormalizados)[number]
    fifo: ReturnType<typeof calcularFifoItem>
  }[] = []

  try {
    for (const item of itensNormalizados) {
      const fifo = calcularFifoItem(lotesTrabalho, item.produtoId, item.quantidade)
      aplicarFifoEmLotes(lotesTrabalho, fifo.alocacoes)
      plano.push({ item, fifo })
    }
  } catch {
    return {
      ok: false,
      code: 'saldo_insuficiente',
      produtoId: itensNormalizados[0]?.produtoId ?? '',
      saldo: 0,
      solicitado: itensNormalizados[0]?.quantidade ?? 0,
    }
  }

  memory.lotesCusto = lotesTrabalho
  const itensVenda: VendaItem[] = []

  for (const { item, fifo } of plano) {
    itensVenda.push({
      produtoId: item.produtoId,
      quantidade: item.quantidade,
      precoUnitario: item.precoUnitario,
      cmvTotal: fifo.cmvTotal,
      alocacoesFifo: fifo.alocacoes.map((a) => ({
        loteId: a.loteId,
        quantidade: a.quantidade,
      })),
    })

    memory.movimentacoesEstoque.push({
      id: newId(),
      produtoId: item.produtoId,
      tipo: 'saida_venda',
      quantidade: item.quantidade,
      data: input.data,
      vendaId,
    })
  }

  const valorItens = itensVenda.reduce(
    (acc, i) => acc + i.quantidade * i.precoUnitario,
    0,
  )
  const taxas = input.taxas ?? 0
  const valorTotal = Math.round((valorItens - taxas) * 100) / 100

  const venda: Venda = {
    id: vendaId,
    data: input.data,
    canal: input.canal.trim(),
    itens: itensVenda,
    taxas: taxas > 0 ? taxas : undefined,
    valorTotal,
    status: 'confirmada',
  }
  memory.vendas.push(venda)

  const recebivel: Recebivel = {
    id: newId(),
    origem: 'Venda',
    referencia: venda.id,
    valor: valorTotal,
    dataPrevista: input.data,
    status: 'pendente',
  }
  memory.recebiveis.push(recebivel)
  recordAuditoria(memory, {
    entidade: 'venda',
    entidadeId: venda.id,
    acao: 'criar',
    campos: [{ campo: 'valorTotal', depois: String(valorTotal) }],
  })

  emit()
  return { ok: true, venda }
}

export function cancelarVenda(vendaId: string): boolean {
  ensureHydrated()
  const venda = memory.vendas.find((v) => v.id === vendaId)
  if (!venda || venda.status !== 'confirmada') return false

  const dataEstorno = new Date().toISOString().slice(0, 10)
  for (const item of venda.itens) {
    memory.movimentacoesEstoque.push({
      id: newId(),
      produtoId: item.produtoId,
      tipo: 'devolucao_venda',
      quantidade: item.quantidade,
      data: dataEstorno,
      vendaId,
    })

    if (item.alocacoesFifo?.length) {
      estornarFifoEmLotes(
        memory.lotesCusto,
        item.alocacoesFifo.map((a) => ({ ...a, custoUnitario: 0 })),
      )
    }
  }

  venda.status = 'cancelada'
  memory.recebiveis.forEach((r) => {
    if (r.referencia === vendaId) {
      r.status = 'cancelado'
    }
  })
  recordAuditoria(memory, {
    entidade: 'venda',
    entidadeId: vendaId,
    acao: 'cancelar',
    campos: [{ campo: 'status', antes: 'confirmada', depois: 'cancelada' }],
  })
  emit()
  return true
}

export function marcarRecebivelRecebido(
  recebivelId: string,
  dataRecebida?: string,
): boolean {
  ensureHydrated()
  const rec = memory.recebiveis.find((r) => r.id === recebivelId)
  if (!rec || rec.status !== 'pendente') return false
  rec.status = 'recebido'
  rec.dataRecebida = dataRecebida ?? new Date().toISOString().slice(0, 10)
  recordAuditoria(memory, {
    entidade: 'recebivel',
    entidadeId: recebivelId,
    acao: 'pagar',
    campos: [
      { campo: 'status', antes: 'pendente', depois: 'recebido' },
      { campo: 'dataRecebida', depois: rec.dataRecebida },
    ],
  })
  emit()
  return true
}

export function pagarFatura(
  cartaoId: string,
  competencia: string,
  dataPagamento?: string,
): boolean {
  ensureHydrated()
  if (isFaturaPaga(cartaoId, competencia)) {
    return false
  }

  const parcelasAlvo = memory.parcelas.filter(
    (p) =>
      p.cartaoId === cartaoId &&
      p.competencia === competencia &&
      p.status === 'pendente',
  )

  if (parcelasAlvo.length === 0) {
    return false
  }

  parcelasAlvo.forEach((parcela) => {
    parcela.status = 'paga'
    memory.obrigacoes.forEach((ob) => {
      if (ob.referenciaId === parcela.id && ob.origem === 'parcela') {
        ob.status = 'paga'
      }
    })
  })

  const valorTotal = parcelasAlvo.reduce((acc, p) => acc + p.valor, 0)
  const data =
    dataPagamento ?? new Date().toISOString().slice(0, 10)
  const fatura: FaturaPaga = {
    cartaoId,
    competencia,
    dataPagamento: data,
    valorTotal,
  }
  memory.faturasPagas.push(fatura)
  recordAuditoria(memory, {
    entidade: 'fatura',
    entidadeId: `${cartaoId}:${competencia}`,
    acao: 'pagar',
    campos: [
      { campo: 'valorTotal', depois: String(valorTotal) },
      { campo: 'dataPagamento', depois: data },
    ],
  })
  emit()
  return true
}

export function liquidarAdiantamento(
  adiantamentoId: string,
  dataLiquidacao?: string,
): void {
  ensureHydrated()
  const ad = memory.adiantamentos.find((a) => a.id === adiantamentoId)
  if (!ad || ad.status === 'liquidado') return

  const data =
    dataLiquidacao ?? new Date().toISOString().slice(0, 10)
  ad.valorLiquidado = ad.valor
  ad.status = 'liquidado'
  ad.liquidadoEm = data

  memory.reembolsos.push({
    id: newId(),
    adiantamentoId: ad.id,
    compraId: ad.compraId,
    valor: ad.valor,
    status: 'liquidado',
  })

  memory.obrigacoes.forEach((ob) => {
    if (ob.referenciaId === ad.id && ob.origem === 'reembolso') {
      ob.status = 'paga'
    }
  })
  recordAuditoria(memory, {
    entidade: 'adiantamento',
    entidadeId: adiantamentoId,
    acao: 'liquidar',
    campos: [
      { campo: 'status', depois: 'liquidado' },
      { campo: 'liquidadoEm', depois: data },
    ],
  })

  emit()
}

export function liquidarEmprestimoSelf(
  emprestimoId: string,
  dataLiquidacao?: string,
): void {
  ensureHydrated()
  const emp = memory.emprestimosSelf.find((e) => e.id === emprestimoId)
  if (!emp || emp.status === 'liquidado') return

  const data =
    dataLiquidacao ?? new Date().toISOString().slice(0, 10)
  emp.valorDevolvido = emp.valor
  emp.status = 'liquidado'
  emp.liquidadoEm = data

  memory.obrigacoes.forEach((ob) => {
    if (ob.referenciaId === emp.id && ob.origem === 'emprestimo') {
      ob.status = 'paga'
    }
  })
  recordAuditoria(memory, {
    entidade: 'emprestimo',
    entidadeId: emprestimoId,
    acao: 'liquidar',
    campos: [
      { campo: 'status', depois: 'liquidado' },
      { campo: 'liquidadoEm', depois: data },
    ],
  })

  emit()
}

export type SaveDespesaInput = Omit<DespesaOperacional, 'id'> & { id?: string }

export function saveDespesaFromForm(input: SaveDespesaInput): DespesaOperacional {
  ensureHydrated()
  const isEdit = input.id != null
  const id = input.id ?? newId()
  const despesa: DespesaOperacional = {
    id,
    descricao: input.descricao.trim(),
    categoria: input.categoria.trim(),
    valor: input.valor,
    dataCompetencia: input.dataCompetencia,
    dataPagamento: input.status === 'paga' ? input.dataPagamento : undefined,
    status: input.status,
    observacao: input.observacao?.trim() || undefined,
  }

  const idx = memory.despesasOperacionais.findIndex((d) => d.id === id)
  const anterior = idx >= 0 ? memory.despesasOperacionais[idx] : undefined
  if (idx >= 0) {
    memory.despesasOperacionais[idx] = despesa
  } else {
    memory.despesasOperacionais.push(despesa)
  }

  const campos =
    isEdit && anterior
      ? [
          { campo: 'descricao', antes: anterior.descricao, depois: despesa.descricao },
          { campo: 'valor', antes: String(anterior.valor), depois: String(despesa.valor) },
          { campo: 'status', antes: anterior.status, depois: despesa.status },
        ]
      : [
          { campo: 'descricao', depois: despesa.descricao },
          { campo: 'valor', depois: String(despesa.valor) },
        ]

  recordAuditoria(memory, {
    entidade: 'despesa',
    entidadeId: id,
    acao: isEdit ? 'editar' : 'criar',
    campos,
  })

  if (despesa.status === 'paga' && anterior?.status !== 'paga') {
    recordAuditoria(memory, {
      entidade: 'despesa',
      entidadeId: id,
      acao: 'pagar',
      campos: [
        { campo: 'dataPagamento', depois: despesa.dataPagamento ?? '' },
      ],
    })
  }

  emit()
  return despesa
}

export function cancelarDespesa(despesaId: string): boolean {
  ensureHydrated()
  const desp = memory.despesasOperacionais.find((d) => d.id === despesaId)
  if (!desp || desp.status === 'cancelada') return false
  const antes = desp.status
  desp.status = 'cancelada'
  recordAuditoria(memory, {
    entidade: 'despesa',
    entidadeId: despesaId,
    acao: 'cancelar',
    campos: [{ campo: 'status', antes, depois: 'cancelada' }],
  })
  emit()
  return true
}

function findConciliacaoItem(
  itemId: string,
): { importacao: ConciliacaoImportacao; item: ConciliacaoItem } | null {
  for (const imp of memory.conciliacoes) {
    const item = imp.itens.find((i) => i.id === itemId)
    if (item) return { importacao: imp, item }
  }
  return null
}

export function registrarConciliacaoImportacao(
  importacao: ConciliacaoImportacao,
): void {
  ensureHydrated()
  memory.conciliacoes.push(importacao)
  emit()
}

export function vincularConciliacaoItem(
  itemId: string,
  movimentoCaixaId: string,
): boolean {
  ensureHydrated()
  const found = findConciliacaoItem(itemId)
  if (!found) return false
  found.item.status = 'vinculado'
  found.item.movimentoCaixaId = movimentoCaixaId
  emit()
  return true
}

export function ignorarConciliacaoItem(
  itemId: string,
  motivo: string,
): boolean {
  ensureHydrated()
  const found = findConciliacaoItem(itemId)
  if (!found) return false
  found.item.status = 'ignorado'
  found.item.motivoIgnorado = motivo
  emit()
  return true
}

export function ensureRecebivelSeed(): void {
  ensureHydrated()
  if (memory.recebiveis.length > 0) return

  const recebivel: Recebivel = {
    id: newId(),
    origem: 'Venda manual (exemplo)',
    referencia: 'Pedido #demo',
    valor: 0,
    dataPrevista: new Date().toISOString().slice(0, 10),
    status: 'pendente',
  }
  memory.recebiveis.push(recebivel)
  emit()
}

export function sumParcelasPendentes(): number {
  ensureHydrated()
  return memory.parcelas
    .filter((p) => p.status === 'pendente')
    .reduce((acc, p) => acc + p.valor, 0)
}

export function sumEmprestimoSelfAberto(): number {
  ensureHydrated()
  return memory.emprestimosSelf
    .filter((e) => e.status === 'aberto' || e.status === 'parcial')
    .reduce((acc, e) => acc + (e.valor - e.valorDevolvido), 0)
}