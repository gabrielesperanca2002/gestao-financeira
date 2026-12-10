/**
 * Fachada mutações ERP: store local ou HTTP quando `VITE_ERP_DATA_SOURCE=api`.
 */
import { nextCompraStatus } from '@/lib/domain/compraStatus'
import { apiClient, ApiHttpError } from '@/lib/api/client'
import { getErpDataSource } from '@/lib/api/config'
import { invalidateErpSnapshot } from '@/lib/api/queryClient'
import type {
  ConfirmarVendaInput,
  ConfirmarVendaResult,
  RegistrarAjusteInput,
  RegistrarAjusteResult,
  SaveCompraInput,
} from '@/lib/persistence/erpStore'
import {
  advanceCompraStatus as advanceCompraStatusLocal,
  cancelarVenda as cancelarVendaLocal,
  confirmarVenda as confirmarVendaLocal,
  deleteCanalVenda as deleteCanalVendaLocal,
  deleteContaCompra as deleteContaCompraLocal,
  cancelarDespesa as cancelarDespesaLocal,
  ignorarConciliacaoItem as ignorarConciliacaoItemLocal,
  marcarRecebivelRecebido as marcarRecebivelRecebidoLocal,
  pagarFatura as pagarFaturaLocal,
  registrarConciliacaoImportacao as registrarConciliacaoImportacaoLocal,
  saveDespesaFromForm as saveDespesaFromFormLocal,
  vincularConciliacaoItem as vincularConciliacaoItemLocal,
  registrarAjusteEstoque as registrarAjusteEstoqueLocal,
  saveCompraFromForm as saveCompraFromFormLocal,
  upsertCanalVenda as upsertCanalVendaLocal,
  upsertCartao as upsertCartaoLocal,
  upsertContaCompra as upsertContaCompraLocal,
  upsertProduto as upsertProdutoLocal,
} from '@/lib/persistence/erpStore'
import type {
  CanalVenda,
  Cartao,
  Compra,
  ConciliacaoImportacao,
  ContaCompra,
  DespesaOperacional,
  Produto,
  Venda,
} from '@/lib/persistence/types'
import type { SaveDespesaInput } from '@/lib/persistence/erpStore'

function isApi(): boolean {
  return getErpDataSource() === 'api'
}

async function afterApiMutation(): Promise<void> {
  await invalidateErpSnapshot()
}

export function upsertContaCompra(
  input: Omit<ContaCompra, 'id'> & { id?: string },
): void {
  if (!isApi()) {
    upsertContaCompraLocal(input)
    return
  }
  void (async () => {
    if (input.id) {
      await apiClient.patch(`/api/v1/contas-compra/${input.id}`, input)
    } else {
      await apiClient.post('/api/v1/contas-compra', input)
    }
    await afterApiMutation()
  })()
}

export function deleteContaCompra(id: string): void {
  if (!isApi()) {
    deleteContaCompraLocal(id)
    return
  }
  void (async () => {
    await apiClient.delete(`/api/v1/contas-compra/${id}`)
    await afterApiMutation()
  })()
}

export function upsertCanalVenda(
  input: Omit<CanalVenda, 'id'> & { id?: string },
): void {
  if (!isApi()) {
    upsertCanalVendaLocal(input)
    return
  }
  void (async () => {
    if (input.id) {
      await apiClient.patch(`/api/v1/canais-venda/${input.id}`, input)
    } else {
      await apiClient.post('/api/v1/canais-venda', input)
    }
    await afterApiMutation()
  })()
}

export function deleteCanalVenda(id: string): void {
  if (!isApi()) {
    deleteCanalVendaLocal(id)
    return
  }
  void (async () => {
    await apiClient.delete(`/api/v1/canais-venda/${id}`)
    await afterApiMutation()
  })()
}

export async function upsertCartao(
  input: Omit<Cartao, 'id'> & { id?: string },
): Promise<void> {
  if (!isApi()) {
    upsertCartaoLocal(input)
    return
  }
  if (input.id) {
    await apiClient.patch(`/api/v1/cartoes/${input.id}`, input)
  } else {
    await apiClient.post('/api/v1/cartoes', input)
  }
  await afterApiMutation()
}

export function upsertProduto(
  input: Omit<Produto, 'id'> & { id?: string },
): void {
  if (!isApi()) {
    upsertProdutoLocal(input)
    return
  }
  void (async () => {
    if (input.id) {
      await apiClient.patch(`/api/v1/produtos/${input.id}`, input)
    } else {
      await apiClient.post('/api/v1/produtos', input)
    }
    await afterApiMutation()
  })()
}

export async function saveCompraFromForm(
  input: SaveCompraInput,
): Promise<Compra> {
  if (!isApi()) {
    return saveCompraFromFormLocal(input)
  }
  const created = await apiClient.post<Compra>('/api/v1/compras', {
    fornecedor: input.fornecedor,
    data: input.data,
    produtoNome: input.produtoNome,
    quantidade: input.quantidade,
    valorUnitario: input.valorUnitario,
    lucroInformado: input.lucroInformado,
    localRevenda: input.localRevenda,
    custosExtras: input.custosExtras,
    totalCalculado: input.totalCalculado,
    formaPagamento: input.formaPagamento,
    cartaoId: input.cartaoId,
    contaCompraId: input.contaCompraId,
    numeroParcelas: input.numeroParcelas,
    pagamentoPessoal: input.pagamentoPessoal,
  })
  await afterApiMutation()
  return created
}

export function advanceCompraStatus(compraId: string): Compra | null {
  if (!isApi()) {
    return advanceCompraStatusLocal(compraId)
  }
  void (async () => {
    const compras = await apiClient.get<Compra[]>(`/api/v1/compras`)
    const compra = compras.find((c) => c.id === compraId)
    if (!compra) return
    const next = nextCompraStatus(compra.status)
    if (!next) return
    if (next === 'em_estoque') {
      await apiClient.post(`/api/v1/compras/${compraId}/receber`, {})
    } else {
      await apiClient.patch(`/api/v1/compras/${compraId}`, { status: next })
    }
    await afterApiMutation()
  })()
  return null
}

export function pagarFatura(
  cartaoId: string,
  competencia: string,
  dataPagamento?: string,
): boolean {
  if (!isApi()) {
    return pagarFaturaLocal(cartaoId, competencia, dataPagamento)
  }
  void (async () => {
    await apiClient.post(
      `/api/v1/cartoes/${cartaoId}/faturas/${competencia}/pagar`,
      { dataPagamento },
    )
    await afterApiMutation()
  })()
  return true
}

export async function confirmarVenda(
  input: ConfirmarVendaInput,
): Promise<ConfirmarVendaResult> {
  if (!isApi()) {
    return confirmarVendaLocal(input)
  }
  try {
    const res = await apiClient.post<{ id: string; status: string }>(
      '/api/v1/vendas',
      input,
    )
    await afterApiMutation()
    return {
      ok: true,
      venda: {
        id: res.id,
        data: input.data,
        canal: input.canal,
        itens: [],
        valorTotal: 0,
        status: 'confirmada',
      } satisfies Venda,
    }
  } catch (err) {
    if (err instanceof ApiHttpError && err.status === 422) {
      const body = err.body as {
        error?: { details?: ConfirmarVendaResult }
      }
      const details = body.error?.details
      if (details && 'ok' in details && details.ok === false) {
        return details
      }
      return {
        ok: false,
        code: 'saldo_insuficiente',
        produtoId: '',
        saldo: 0,
        solicitado: 0,
      }
    }
    throw err
  }
}

export function cancelarVenda(vendaId: string): boolean {
  if (!isApi()) {
    return cancelarVendaLocal(vendaId)
  }
  void (async () => {
    await apiClient.post(`/api/v1/vendas/${vendaId}/cancelar`, {})
    await afterApiMutation()
  })()
  return true
}

export async function registrarAjusteEstoque(
  input: RegistrarAjusteInput,
): Promise<RegistrarAjusteResult> {
  if (!isApi()) {
    return registrarAjusteEstoqueLocal(input)
  }
  try {
    await apiClient.post('/api/v1/estoque/ajustes', input)
    await afterApiMutation()
    return {
      ok: true,
      movimentacao: {
        id: '',
        produtoId: input.produtoId,
        tipo: input.tipo,
        quantidade: input.quantidade,
        data: input.data,
        observacao: input.observacao,
      },
    }
  } catch (err) {
    if (err instanceof ApiHttpError && err.status === 422) {
      const body = err.body as {
        error?: { details?: { saldo?: number } }
      }
      return {
        ok: false,
        code: 'saldo_insuficiente',
        saldo: body.error?.details?.saldo ?? 0,
      }
    }
    throw err
  }
}

export function marcarRecebivelRecebido(
  recebivelId: string,
  dataRecebida?: string,
): boolean {
  if (!isApi()) {
    return marcarRecebivelRecebidoLocal(recebivelId, dataRecebida)
  }
  void (async () => {
    await apiClient.patch(
      `/api/v1/financeiro/recebiveis/${recebivelId}/receber`,
      { dataRecebida },
    )
    await afterApiMutation()
  })()
  return true
}

function toDespesaPayload(input: SaveDespesaInput) {
  return {
    descricao: input.descricao.trim(),
    categoria: input.categoria.trim(),
    valor: input.valor,
    dataCompetencia: input.dataCompetencia,
    dataPagamento: input.status === 'paga' ? input.dataPagamento : undefined,
    status: input.status,
    observacao: input.observacao?.trim() || undefined,
  }
}

export function saveDespesaFromForm(input: SaveDespesaInput): DespesaOperacional | void {
  if (!isApi()) {
    return saveDespesaFromFormLocal(input)
  }
  void (async () => {
    const payload = toDespesaPayload(input)
    if (input.id) {
      await apiClient.patch(`/api/v1/despesas-operacionais/${input.id}`, payload)
    } else {
      await apiClient.post('/api/v1/despesas-operacionais', payload)
    }
    await afterApiMutation()
  })()
}

export function cancelarDespesa(despesaId: string): boolean {
  if (!isApi()) {
    return cancelarDespesaLocal(despesaId)
  }
  void (async () => {
    await apiClient.delete(`/api/v1/despesas-operacionais/${despesaId}`)
    await afterApiMutation()
  })()
  return true
}

async function putConciliacaoImportacao(importacao: ConciliacaoImportacao): Promise<void> {
  await apiClient.put(`/api/v1/conciliacoes/${importacao.id}`, {
    nomeArquivo: importacao.nomeArquivo,
    importadoEm: importacao.importadoEm,
    itens: importacao.itens.map((item) => ({
      id: item.id,
      dataExtrato: item.dataExtrato,
      valor: item.valor,
      descricaoExtrato: item.descricaoExtrato,
      status: item.status,
      movimentoCaixaId: item.movimentoCaixaId,
      motivoIgnorado: item.motivoIgnorado,
    })),
  })
}

async function updateConciliacaoItem(
  itemId: string,
  mutate: (item: ConciliacaoImportacao['itens'][number]) => void,
): Promise<boolean> {
  const imports = await apiClient.get<ConciliacaoImportacao[]>('/api/v1/conciliacoes')
  const imp = imports.find((i) => i.itens.some((it) => it.id === itemId))
  if (!imp) return false
  const itens = imp.itens.map((item) => {
    if (item.id !== itemId) return item
    const next = { ...item }
    mutate(next)
    return next
  })
  await putConciliacaoImportacao({ ...imp, itens })
  return true
}

export function registrarConciliacaoImportacao(importacao: ConciliacaoImportacao): void {
  if (!isApi()) {
    registrarConciliacaoImportacaoLocal(importacao)
    return
  }
  void (async () => {
    await putConciliacaoImportacao(importacao)
    await afterApiMutation()
  })()
}

export function vincularConciliacaoItem(
  itemId: string,
  movimentoCaixaId: string,
): boolean {
  if (!isApi()) {
    return vincularConciliacaoItemLocal(itemId, movimentoCaixaId)
  }
  void (async () => {
    await updateConciliacaoItem(itemId, (item) => {
      item.status = 'vinculado'
      item.movimentoCaixaId = movimentoCaixaId
    })
    await afterApiMutation()
  })()
  return true
}

export function ignorarConciliacaoItem(itemId: string, motivo: string): boolean {
  if (!isApi()) {
    return ignorarConciliacaoItemLocal(itemId, motivo)
  }
  void (async () => {
    await updateConciliacaoItem(itemId, (item) => {
      item.status = 'ignorado'
      item.motivoIgnorado = motivo
    })
    await afterApiMutation()
  })()
  return true
}