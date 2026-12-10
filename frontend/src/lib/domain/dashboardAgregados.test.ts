import { describe, expect, it } from 'vitest'

import { entradasCaixa, receitaCompetencia } from '@/lib/domain/dashboardAgregados'
import type { Recebivel, Venda } from '@/lib/persistence/types'

describe('dashboardAgregados', () => {
  it('agrega receita por competencia yyyy-mm', () => {
    const vendas: Venda[] = [
      {
        id: 'v1',
        data: '2026-03-15',
        canal: 'Loja',
        itens: [],
        valorTotal: 100,
        status: 'confirmada',
      },
      {
        id: 'v2',
        data: '2026-04-01',
        canal: 'Loja',
        itens: [],
        valorTotal: 50,
        status: 'confirmada',
      },
    ]
    expect(receitaCompetencia(vendas, '2026-03')).toBe(100)
    expect(receitaCompetencia(vendas, '2026-04')).toBe(50)
  })

  it('soma entradas caixa quando recebido', () => {
    const recebiveis: Recebivel[] = [
      {
        id: 'r1',
        origem: 'Venda',
        valor: 80,
        dataPrevista: '2026-03-10',
        dataRecebida: '2026-03-12',
        status: 'recebido',
      },
    ]
    expect(entradasCaixa(recebiveis, '2026-03')).toBe(80)
  })
})