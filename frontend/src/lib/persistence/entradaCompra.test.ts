import { beforeEach, describe, expect, it } from 'vitest'

import {
  advanceCompraStatus,
  confirmarVenda,
  getErpStoreSnapshot,
  resetErpStore,
  saveCompraFromForm,
} from '@/lib/persistence/erpStore'
import { getSaldo } from '@/lib/domain/estoque'

describe('entrada compra e venda', () => {
  beforeEach(() => {
    localStorage.clear()
    resetErpStore()
  })

  function comprarEstoque(quantidade = 5) {
    const compra = saveCompraFromForm({
      fornecedor: 'Fornecedor',
      data: '2026-03-01',
      produtoNome: 'Item A',
      quantidade,
      valorUnitario: 10,
      custosExtras: [],
      totalCalculado: quantidade * 10,
      formaPagamento: 'pix',
      numeroParcelas: 1,
      pagamentoPessoal: false,
    })
    advanceCompraStatus(compra.id)
    advanceCompraStatus(compra.id)
    advanceCompraStatus(compra.id)
    return compra
  }

  it('entrada compra idempotente no mesmo compraId', () => {
    comprarEstoque(3)
    const snap = getErpStoreSnapshot()
    const entradas = snap.movimentacoesEstoque.filter((m) => m.tipo === 'entrada_compra')
    expect(entradas).toHaveLength(1)

    const compraId = snap.compras[0].id
    advanceCompraStatus(compraId)
    const snap2 = getErpStoreSnapshot()
    expect(
      snap2.movimentacoesEstoque.filter((m) => m.tipo === 'entrada_compra'),
    ).toHaveLength(1)
  })

  it('venda confirmada reduz saldo', () => {
    comprarEstoque(5)
    const snap = getErpStoreSnapshot()
    const produtoId = snap.produtos[0].id

    const result = confirmarVenda({
      data: '2026-03-02',
      canal: 'Manual',
      itens: [{ produtoId, quantidade: 2, precoUnitario: 20 }],
    })
    expect(result.ok).toBe(true)
    const after = getErpStoreSnapshot()
    expect(getSaldo(after.movimentacoesEstoque, produtoId)).toBe(3)
  })
})