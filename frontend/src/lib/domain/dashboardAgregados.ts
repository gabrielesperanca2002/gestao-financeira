import { despesasCompetencia } from '@/lib/domain/despesa'
import {
  entradasCaixaPeriodo,
  saidasCaixaPeriodo,
} from '@/lib/domain/fluxoCaixa'
import { competenciaFromDate } from '@/lib/persistence/competencia'
import type { ErpStoreData, LoteCusto, Recebivel, Venda } from '@/lib/persistence/types'

export function competenciaFromDataIso(dataIso: string): string {
  return competenciaFromDate(dataIso, 0)
}

export function receitaCompetencia(
  vendas: readonly Venda[],
  competencia: string,
): number {
  return vendas
    .filter(
      (v) =>
        v.status === 'confirmada' && competenciaFromDataIso(v.data) === competencia,
    )
    .reduce((acc, v) => acc + v.valorTotal, 0)
}

export function entradasCaixa(
  recebiveis: readonly Recebivel[],
  competencia: string,
): number {
  return recebiveis
    .filter(
      (r) =>
        r.status === 'recebido' &&
        r.dataRecebida != null &&
        competenciaFromDataIso(r.dataRecebida) === competencia,
    )
    .reduce((acc, r) => acc + r.valor, 0)
}

export function valorEstoqueCusto(lotes: readonly LoteCusto[]): number {
  return lotes.reduce(
    (acc, l) => acc + l.quantidadeRestante * l.custoUnitario,
    0,
  )
}

export function competenciaAtual(): string {
  return competenciaFromDate(new Date().toISOString().slice(0, 10), 0)
}

export function resumoCompetenciaAtual(store: ErpStoreData): {
  receita: number
  despesas: number
  entradasCaixa: number
  saidasCaixa: number
  saldoProjetadoCaixa: number
  estoqueCusto: number
} {
  const comp = competenciaAtual()
  const entradas = entradasCaixaPeriodo(store, { competencia: comp })
  const saidas = saidasCaixaPeriodo(store, { competencia: comp })
  return {
    receita: receitaCompetencia(store.vendas, comp),
    despesas: despesasCompetencia(store.despesasOperacionais, comp),
    entradasCaixa: entradas,
    saidasCaixa: saidas,
    saldoProjetadoCaixa: entradas - saidas,
    estoqueCusto: valorEstoqueCusto(store.lotesCusto),
  }
}