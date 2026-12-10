import type { LoteCusto, Produto, Venda } from '@/lib/persistence/types'

export function custoUnitarioRecente(
  lotes: readonly LoteCusto[],
  produtoId: string,
): number | null {
  const recente = [...lotes]
    .filter((l) => l.produtoId === produtoId)
    .sort((a, b) => b.data.localeCompare(a.data))[0]
  return recente?.custoUnitario ?? null
}

export function margemPrevistaProduto(
  produto: Produto,
  lotes: readonly LoteCusto[],
): number | null {
  const custo = custoUnitarioRecente(lotes, produto.id)
  if (custo == null) return null
  const preco = produto.precoAlvo ?? 0
  return Math.round((preco - custo) * 100) / 100
}

export function margemRealizadaVenda(venda: Venda): number {
  const cmv = venda.itens.reduce((acc, i) => acc + (i.cmvTotal ?? 0), 0)
  const taxas = venda.taxas ?? 0
  return Math.round((venda.valorTotal - cmv - taxas) * 100) / 100
}