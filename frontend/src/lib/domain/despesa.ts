import type { DespesaOperacional } from '@/lib/persistence/types'

export function despesasCompetencia(
  despesas: readonly DespesaOperacional[],
  competencia: string,
): number {
  return despesas
    .filter(
      (d) =>
        d.status !== 'cancelada' &&
        d.dataCompetencia.slice(0, 7) === competencia,
    )
    .reduce((acc, d) => acc + d.valor, 0)
}