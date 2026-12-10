import type { Parcela } from '@/lib/persistence/types'

export type GrupoParcelasPendentes = {
  compraId: string
  produtoResumo: string
  parcelas: Parcela[]
  total: number
}

/** Agrupa parcelas pendentes por compra (uma linha recolhivel por lancamento). */
export function gruposParcelasPendentes(
  parcelas: readonly Parcela[],
): GrupoParcelasPendentes[] {
  const byCompra = new Map<string, Parcela[]>()

  for (const parcela of parcelas) {
    if (parcela.status !== 'pendente') continue
    const list = byCompra.get(parcela.compraId) ?? []
    list.push(parcela)
    byCompra.set(parcela.compraId, list)
  }

  return [...byCompra.entries()]
    .map(([compraId, list]) => {
      const ordenadas = [...list].sort((a, b) => a.indice - b.indice)
      return {
        compraId,
        produtoResumo: ordenadas[0]?.produtoResumo ?? compraId,
        parcelas: ordenadas,
        total: ordenadas.reduce((acc, p) => acc + p.valor, 0),
      }
    })
    .sort((a, b) => a.produtoResumo.localeCompare(b.produtoResumo, 'pt-BR'))
}

export function intervaloCompetenciasParcelas(parcelas: readonly Parcela[]): string {
  if (parcelas.length === 0) return '—'
  const sorted = [...parcelas].sort((a, b) => a.competencia.localeCompare(b.competencia))
  const first = sorted[0]?.competencia
  const last = sorted[sorted.length - 1]?.competencia
  if (!first) return '—'
  if (first === last) return first
  return `${first} — ${last}`
}

/** Soma parcelas pendentes na competencia (fatura do mes), opcionalmente por cartao. */
export function totalFaturaCartaoCompetencia(
  parcelas: readonly Parcela[],
  competencia: string,
  cartaoId?: string,
): number {
  return parcelas
    .filter(
      (p) =>
        p.status === 'pendente' &&
        p.competencia === competencia &&
        (cartaoId == null || cartaoId === '' || p.cartaoId === cartaoId),
    )
    .reduce((acc, p) => acc + p.valor, 0)
}