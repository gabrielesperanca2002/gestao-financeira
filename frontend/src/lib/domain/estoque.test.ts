import { describe, expect, it } from 'vitest'

import { getSaldo, temEntradaCompraParaCompra, validarItensContraSaldo } from '@/lib/domain/estoque'
import type { MovimentacaoEstoque } from '@/lib/persistence/types'

function mov(
  partial: Pick<MovimentacaoEstoque, 'produtoId' | 'tipo' | 'quantidade'> &
    Partial<MovimentacaoEstoque>,
): MovimentacaoEstoque {
  return {
    id: partial.id ?? 'm1',
    data: partial.data ?? '2026-01-01',
    ...partial,
  }
}

describe('estoque saldo', () => {
  it('calcula saldo apos entrada e saida', () => {
    const movs = [
      mov({ id: '1', produtoId: 'p1', tipo: 'entrada_compra', quantidade: 10 }),
      mov({ id: '2', produtoId: 'p1', tipo: 'saida_venda', quantidade: 3 }),
    ]
    expect(getSaldo(movs, 'p1')).toBe(7)
  })

  it('bloqueia venda acima do saldo', () => {
    const movs = [mov({ produtoId: 'p1', tipo: 'entrada_ajuste', quantidade: 2 })]
    const check = validarItensContraSaldo(movs, [
      { produtoId: 'p1', quantidade: 5 },
    ])
    expect(check.ok).toBe(false)
    if (!check.ok) {
      expect(check.saldo).toBe(2)
    }
  })

  it('detecta entrada compra idempotente', () => {
    const movs = [
      mov({
        produtoId: 'p1',
        tipo: 'entrada_compra',
        quantidade: 1,
        compraId: 'c1',
      }),
    ]
    expect(temEntradaCompraParaCompra(movs, 'c1')).toBe(true)
    expect(temEntradaCompraParaCompra(movs, 'c2')).toBe(false)
  })
})