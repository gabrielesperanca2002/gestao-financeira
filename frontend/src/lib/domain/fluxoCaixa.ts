import { competenciaFromDate } from '@/lib/persistence/competencia'
import type { ErpStoreData, MovimentoCaixa } from '@/lib/persistence/types'

export type ListarMovimentosOptions = {
  competencia?: string
  dataInicio?: string
  dataFim?: string
}

function competenciaFromDataIso(dataIso: string): string {
  return competenciaFromDate(dataIso, 0)
}

function inPeriodo(
  data: string,
  opts: ListarMovimentosOptions,
): boolean {
  if (opts.dataInicio && data < opts.dataInicio) return false
  if (opts.dataFim && data > opts.dataFim) return false
  if (opts.competencia && competenciaFromDataIso(data) !== opts.competencia) {
    return false
  }
  return true
}

function sortMovimentos(movimentos: MovimentoCaixa[]): MovimentoCaixa[] {
  return [...movimentos].sort((a, b) => {
    if (a.data !== b.data) return a.data.localeCompare(b.data)
    return a.id.localeCompare(b.id)
  })
}

export function listarMovimentosCaixa(
  store: ErpStoreData,
  opts: ListarMovimentosOptions = {},
): MovimentoCaixa[] {
  const movimentos: MovimentoCaixa[] = []

  for (const rec of store.recebiveis) {
    if (rec.status !== 'recebido' || !rec.dataRecebida) continue
    if (!inPeriodo(rec.dataRecebida, opts)) continue
    movimentos.push({
      id: `rec:${rec.id}`,
      data: rec.dataRecebida,
      tipo: 'entrada',
      valor: rec.valor,
      origem: rec.origem,
      referenciaTipo: 'recebivel',
      referenciaId: rec.id,
      descricao: rec.referencia
        ? `${rec.origem} — ${rec.referencia}`
        : rec.origem,
    })
  }

  for (const fat of store.faturasPagas) {
    if (!inPeriodo(fat.dataPagamento, opts)) continue
    const cartao = store.cartoes.find((c) => c.id === fat.cartaoId)
    movimentos.push({
      id: `fat:${fat.cartaoId}:${fat.competencia}`,
      data: fat.dataPagamento,
      tipo: 'saida',
      valor: fat.valorTotal,
      origem: 'Fatura cartao',
      referenciaTipo: 'fatura',
      referenciaId: `${fat.cartaoId}:${fat.competencia}`,
      descricao: `Fatura ${cartao?.titular ?? fat.cartaoId} ${fat.competencia}`,
    })
  }

  for (const desp of store.despesasOperacionais ?? []) {
    if (desp.status !== 'paga' || !desp.dataPagamento) continue
    if (!inPeriodo(desp.dataPagamento, opts)) continue
    movimentos.push({
      id: `desp:${desp.id}`,
      data: desp.dataPagamento,
      tipo: 'saida',
      valor: desp.valor,
      origem: 'Despesa operacional',
      referenciaTipo: 'despesa',
      referenciaId: desp.id,
      descricao: desp.descricao,
    })
  }

  for (const ad of store.adiantamentos) {
    if (ad.status !== 'liquidado' || !ad.liquidadoEm) continue
    if (!inPeriodo(ad.liquidadoEm, opts)) continue
    movimentos.push({
      id: `liq-ad:${ad.id}`,
      data: ad.liquidadoEm,
      tipo: 'saida',
      valor: ad.valor,
      origem: 'Liquidacao adiantamento',
      referenciaTipo: 'reembolso',
      referenciaId: ad.id,
      descricao: ad.descricao,
    })
  }

  for (const emp of store.emprestimosSelf) {
    if (emp.status !== 'liquidado' || !emp.liquidadoEm) continue
    if (!inPeriodo(emp.liquidadoEm, opts)) continue
    movimentos.push({
      id: `liq-emp:${emp.id}`,
      data: emp.liquidadoEm,
      tipo: 'saida',
      valor: emp.valor,
      origem: 'Liquidacao emprestimo',
      referenciaTipo: 'emprestimo',
      referenciaId: emp.id,
      descricao: emp.descricao,
    })
  }

  return sortMovimentos(movimentos)
}

export function entradasCaixaPeriodo(
  store: ErpStoreData,
  opts: ListarMovimentosOptions,
): number {
  return listarMovimentosCaixa(store, opts)
    .filter((m) => m.tipo === 'entrada')
    .reduce((acc, m) => acc + m.valor, 0)
}

export function saidasCaixaPeriodo(
  store: ErpStoreData,
  opts: ListarMovimentosOptions,
): number {
  return listarMovimentosCaixa(store, opts)
    .filter((m) => m.tipo === 'saida')
    .reduce((acc, m) => acc + m.valor, 0)
}

export function saldoAcumuladoPorDia(
  movimentos: readonly MovimentoCaixa[],
): { data: string; saldo: number }[] {
  let saldo = 0
  const byDay = new Map<string, number>()

  for (const mov of movimentos) {
    const sinal = mov.tipo === 'entrada' ? mov.valor : -mov.valor
    saldo += sinal
    byDay.set(mov.data, saldo)
  }

  return [...byDay.entries()].map(([data, saldoDia]) => ({
    data,
    saldo: saldoDia,
  }))
}