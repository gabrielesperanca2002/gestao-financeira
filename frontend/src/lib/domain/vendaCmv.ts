import type { LoteCusto } from '@/lib/persistence/types'

export type FifoItemAlocacao = {
  loteId: string
  quantidade: number
  custoUnitario: number
}

export type FifoVendaItemResult = {
  alocacoes: FifoItemAlocacao[]
  cmvTotal: number
}

/** Aplica FIFO em copia dos lotes; ordena por data ascendente. */
export function calcularFifoItem(
  lotes: readonly LoteCusto[],
  produtoId: string,
  quantidade: number,
): FifoVendaItemResult {
  const ordenados = [...lotes]
    .filter((l) => l.produtoId === produtoId && l.quantidadeRestante > 0)
    .sort((a, b) => a.data.localeCompare(b.data))

  let restante = quantidade
  const alocacoes: FifoItemAlocacao[] = []
  let cmvTotal = 0

  for (const lote of ordenados) {
    if (restante <= 0) break
    const tirar = Math.min(restante, lote.quantidadeRestante)
    if (tirar <= 0) continue
    alocacoes.push({
      loteId: lote.id,
      quantidade: tirar,
      custoUnitario: lote.custoUnitario,
    })
    cmvTotal += tirar * lote.custoUnitario
    restante -= tirar
  }

  if (restante > 0) {
    throw new Error('FIFO insuficiente para quantidade solicitada')
  }

  return { alocacoes, cmvTotal: Math.round(cmvTotal * 100) / 100 }
}

export function aplicarFifoEmLotes(
  lotes: LoteCusto[],
  alocacoes: FifoItemAlocacao[],
): void {
  for (const aloc of alocacoes) {
    const lote = lotes.find((l) => l.id === aloc.loteId)
    if (!lote) continue
    lote.quantidadeRestante -= aloc.quantidade
    if (lote.quantidadeRestante < 0) {
      throw new Error('quantidadeRestante negativa')
    }
  }
}

export function estornarFifoEmLotes(
  lotes: LoteCusto[],
  alocacoes: FifoItemAlocacao[],
): void {
  for (const aloc of alocacoes) {
    const lote = lotes.find((l) => l.id === aloc.loteId)
    if (!lote) continue
    lote.quantidadeRestante += aloc.quantidade
  }
}