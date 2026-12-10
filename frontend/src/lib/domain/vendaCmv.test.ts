import { describe, expect, it } from 'vitest'

import { aplicarFifoEmLotes, calcularFifoItem } from '@/lib/domain/vendaCmv'
import type { LoteCusto } from '@/lib/persistence/types'

describe('vendaCmv FIFO', () => {
  it('consome lotes mais antigos primeiro', () => {
    const lotes: LoteCusto[] = [
      {
        id: 'l1',
        produtoId: 'p1',
        compraId: 'c1',
        data: '2026-01-01',
        quantidade: 5,
        quantidadeRestante: 5,
        custoUnitario: 10,
        custoTotal: 50,
      },
      {
        id: 'l2',
        produtoId: 'p1',
        compraId: 'c2',
        data: '2026-02-01',
        quantidade: 5,
        quantidadeRestante: 5,
        custoUnitario: 12,
        custoTotal: 60,
      },
    ]

    const fifo = calcularFifoItem(lotes, 'p1', 7)
    expect(fifo.cmvTotal).toBe(5 * 10 + 2 * 12)
    aplicarFifoEmLotes(lotes, fifo.alocacoes)
    expect(lotes[0].quantidadeRestante).toBe(0)
    expect(lotes[1].quantidadeRestante).toBe(3)
  })
})