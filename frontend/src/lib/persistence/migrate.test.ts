import { describe, expect, it } from 'vitest'

import { getSaldo } from '@/lib/domain/estoque'
import { migrateV1ToV2 } from '@/lib/persistence/migrate'
import type { ErpStoreDataV1 } from '@/lib/persistence/types'

describe('migrate v1 to v2', () => {
  it('backfill entrada para compra em_estoque', () => {
    const v1: ErpStoreDataV1 = {
      version: 1,
      contasCompra: [],
      canaisVenda: [],
      cartoes: [],
      produtos: [{ id: 'p1', nome: 'Prod', ativo: true }],
      lotesCusto: [
        {
          id: 'l1',
          produtoId: 'p1',
          compraId: 'c1',
          data: '2026-01-10',
          quantidade: 4,
          custoUnitario: 5,
          custoTotal: 20,
        },
      ],
      compras: [
        {
          id: 'c1',
          fornecedor: 'F',
          data: '2026-01-10',
          produtoNome: 'Prod',
          produtoId: 'p1',
          quantidade: 4,
          valorUnitario: 5,
          custosExtras: [],
          total: 20,
          formaPagamento: 'pix',
          numeroParcelas: 1,
          pagamentoPessoal: false,
          status: 'em_estoque',
        },
      ],
      parcelas: [],
      faturasPagas: [],
      adiantamentos: [],
      emprestimosSelf: [],
      obrigacoes: [],
      recebiveis: [],
      reembolsos: [],
    }

    const v2 = migrateV1ToV2(v1)
    expect(v2.version).toBe(2)
    expect(getSaldo(v2.movimentacoesEstoque, 'p1')).toBe(4)
    expect(v2.lotesCusto[0].quantidadeRestante).toBe(4)
  })

  it('v1 sem movimentacoes permanece saldo zero', () => {
    const v1: ErpStoreDataV1 = {
      version: 1,
      contasCompra: [],
      canaisVenda: [],
      cartoes: [],
      produtos: [],
      lotesCusto: [],
      compras: [],
      parcelas: [],
      faturasPagas: [],
      adiantamentos: [],
      emprestimosSelf: [],
      obrigacoes: [],
      recebiveis: [],
      reembolsos: [],
    }
    const v2 = migrateV1ToV2(v1)
    expect(v2.movimentacoesEstoque).toHaveLength(0)
  })
})