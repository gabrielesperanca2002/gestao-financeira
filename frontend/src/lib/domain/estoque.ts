import type { MovimentacaoEstoque, MovimentacaoTipo } from '@/lib/persistence/types'

const ENTRADAS: MovimentacaoTipo[] = [
  'entrada_compra',
  'entrada_ajuste',
  'devolucao_venda',
]

const SAIDAS: MovimentacaoTipo[] = ['saida_venda', 'saida_ajuste', 'perda']

export function deltaSaldoPorTipo(tipo: MovimentacaoTipo, quantidade: number): number {
  if (ENTRADAS.includes(tipo)) return quantidade
  if (SAIDAS.includes(tipo)) return -quantidade
  return 0
}

export function saldoProduto(
  movimentacoes: readonly MovimentacaoEstoque[],
  produtoId: string,
): number {
  return movimentacoes.reduce((acc, mov) => {
    if (mov.produtoId !== produtoId) return acc
    return acc + deltaSaldoPorTipo(mov.tipo, mov.quantidade)
  }, 0)
}

/** Alias usado na spec (getSaldo por produto). */
export function getSaldo(
  movimentacoes: readonly MovimentacaoEstoque[],
  produtoId: string,
): number {
  return saldoProduto(movimentacoes, produtoId)
}

export function validarItensContraSaldo(
  movimentacoes: readonly MovimentacaoEstoque[],
  itens: { produtoId: string; quantidade: number }[],
): { ok: true } | { ok: false; produtoId: string; saldo: number; solicitado: number } {
  for (const item of itens) {
    const saldo = saldoProduto(movimentacoes, item.produtoId)
    if (item.quantidade > saldo) {
      return {
        ok: false,
        produtoId: item.produtoId,
        saldo,
        solicitado: item.quantidade,
      }
    }
  }
  return { ok: true }
}

export function temEntradaCompraParaCompra(
  movimentacoes: readonly MovimentacaoEstoque[],
  compraId: string,
): boolean {
  return movimentacoes.some(
    (m) => m.tipo === 'entrada_compra' && m.compraId === compraId,
  )
}