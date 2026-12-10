import type { ErpStoreSnapshot } from '../shared/storeLoader.js'

export function despesasCompetencia(
  despesas: ErpStoreSnapshot['despesasOperacionais'],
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