import { describe, expect, it } from 'vitest'

import {
  gruposParcelasPendentes,
  intervaloCompetenciasParcelas,
  totalFaturaCartaoCompetencia,
} from '@/lib/domain/cartoesAgregados'
import type { Parcela } from '@/lib/persistence/types'

const base: Omit<Parcela, 'id' | 'cartaoId' | 'competencia' | 'valor' | 'status'> = {
  compraId: 'c1',
  indice: 1,
  totalParcelas: 1,
  produtoResumo: 'Item',
}

describe('gruposParcelasPendentes', () => {
  it('agrupa por compraId e soma total', () => {
    const parcelas: Parcela[] = [
      {
        ...base,
        compraId: 'compra-a',
        id: 'p1',
        cartaoId: 'card',
        indice: 1,
        totalParcelas: 2,
        competencia: '2026-01',
        valor: 10,
        status: 'pendente',
      },
      {
        ...base,
        compraId: 'compra-a',
        id: 'p2',
        cartaoId: 'card',
        indice: 2,
        totalParcelas: 2,
        competencia: '2026-02',
        valor: 10,
        status: 'pendente',
      },
      {
        ...base,
        compraId: 'compra-b',
        id: 'p3',
        cartaoId: 'card',
        competencia: '2026-01',
        valor: 5,
        status: 'pendente',
      },
    ]
    const grupos = gruposParcelasPendentes(parcelas)
    expect(grupos).toHaveLength(2)
    expect(grupos.find((g) => g.compraId === 'compra-a')?.total).toBe(20)
    expect(grupos.find((g) => g.compraId === 'compra-a')?.parcelas.map((p) => p.indice)).toEqual([
      1, 2,
    ])
  })
})

describe('intervaloCompetenciasParcelas', () => {
  it('retorna intervalo quando ha mais de um mes', () => {
    const parcelas: Parcela[] = [
      {
        ...base,
        id: 'p1',
        cartaoId: 'c',
        competencia: '2026-03',
        valor: 1,
        status: 'pendente',
      },
      {
        ...base,
        id: 'p2',
        cartaoId: 'c',
        competencia: '2026-01',
        valor: 1,
        status: 'pendente',
      },
    ]
    expect(intervaloCompetenciasParcelas(parcelas)).toBe('2026-01 — 2026-03')
  })
})

describe('totalFaturaCartaoCompetencia', () => {
  it('soma só pendentes da competencia', () => {
    const parcelas: Parcela[] = [
      {
        ...base,
        id: 'p1',
        cartaoId: 'card-a',
        competencia: '2026-03',
        valor: 100,
        status: 'pendente',
      },
      {
        ...base,
        id: 'p2',
        cartaoId: 'card-a',
        competencia: '2026-04',
        valor: 50,
        status: 'pendente',
      },
      {
        ...base,
        id: 'p3',
        cartaoId: 'card-b',
        competencia: '2026-03',
        valor: 30,
        status: 'pendente',
      },
      {
        ...base,
        id: 'p4',
        cartaoId: 'card-b',
        competencia: '2026-03',
        valor: 99,
        status: 'paga',
      },
    ]
    expect(totalFaturaCartaoCompetencia(parcelas, '2026-03')).toBe(130)
  })

  it('filtra por cartao quando informado', () => {
    const parcelas: Parcela[] = [
      {
        ...base,
        id: 'p1',
        cartaoId: 'card-a',
        competencia: '2026-03',
        valor: 100,
        status: 'pendente',
      },
      {
        ...base,
        id: 'p2',
        cartaoId: 'card-b',
        competencia: '2026-03',
        valor: 40,
        status: 'pendente',
      },
    ]
    expect(totalFaturaCartaoCompetencia(parcelas, '2026-03', 'card-a')).toBe(100)
  })
})