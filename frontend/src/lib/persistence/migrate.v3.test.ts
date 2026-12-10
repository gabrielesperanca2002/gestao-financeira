import { describe, expect, it } from 'vitest'

import { migrateV2ToV3 } from '@/lib/persistence/migrate'
import type { ErpStoreDataV2 } from '@/lib/persistence/types'

function emptyV2(): ErpStoreDataV2 {
  return {
    version: 2,
    contasCompra: [],
    canaisVenda: [],
    cartoes: [],
    produtos: [],
    lotesCusto: [],
    compras: [],
    parcelas: [],
    faturasPagas: [{ cartaoId: 'c1', competencia: '2026-03' }],
    adiantamentos: [],
    emprestimosSelf: [],
    obrigacoes: [],
    recebiveis: [],
    reembolsos: [],
    movimentacoesEstoque: [],
    vendas: [],
  }
}

describe('migrate v2 to v3', () => {
  it('converte fatura chave em objeto com valorTotal', () => {
    const v2 = emptyV2()
    v2.parcelas.push({
      id: 'p1',
      compraId: 'cp',
      cartaoId: 'c1',
      indice: 1,
      totalParcelas: 1,
      valor: 120,
      competencia: '2026-03',
      status: 'paga',
      produtoResumo: 'Item',
    })

    const v3 = migrateV2ToV3(v2, '2026-04-01')
    expect(v3.version).toBe(3)
    expect(v3.faturasPagas).toHaveLength(1)
    expect(v3.faturasPagas[0].valorTotal).toBe(120)
    expect(v3.faturasPagas[0].dataPagamento).toBe('2026-04-01')
    expect(v3.despesasOperacionais).toEqual([])
    expect(v3.auditoria).toEqual([])
    expect(v3.conciliacoes).toEqual([])
  })

  it('v2 sem faturas mantém arrays novos vazios', () => {
    const v2 = emptyV2()
    v2.faturasPagas = []
    const v3 = migrateV2ToV3(v2)
    expect(v3.despesasOperacionais).toHaveLength(0)
    expect(v3.auditoria).toHaveLength(0)
  })
})