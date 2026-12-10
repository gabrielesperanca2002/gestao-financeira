import { beforeEach, describe, expect, it } from 'vitest'

import {
  getErpStoreSnapshot,
  pagarFatura,
  resetErpStore,
  saveCompraFromForm,
  saveDespesaFromForm,
  upsertCartao,
} from '@/lib/persistence/erpStore'
import { listarMovimentosCaixa } from '@/lib/domain/fluxoCaixa'

describe('erpStore fase4', () => {
  beforeEach(() => {
    localStorage.clear()
    resetErpStore()
  })

  it('pagarFatura duplicado é noop e nao duplica saida', () => {
    const cartao = upsertCartao({
      titular: 'Teste',
      instituicao: 'Banco',
      tipo: 'empresarial',
      diaFechamento: 1,
      diaVencimento: 10,
      status: 'ativo',
    })
    saveCompraFromForm({
      fornecedor: 'F',
      data: '2026-05-02',
      produtoNome: 'Prod',
      quantidade: 1,
      valorUnitario: 88,
      custosExtras: [],
      totalCalculado: 88,
      formaPagamento: 'cartao',
      cartaoId: cartao.id,
      numeroParcelas: 1,
      pagamentoPessoal: false,
    })

    expect(pagarFatura(cartao.id, '2026-05', '2026-05-10')).toBe(true)
    expect(pagarFatura(cartao.id, '2026-05', '2026-05-11')).toBe(false)

    const store = getErpStoreSnapshot()
    const movs = listarMovimentosCaixa(store, { competencia: '2026-05' })
    expect(movs.filter((m) => m.referenciaTipo === 'fatura')).toHaveLength(1)
  })

  it('saveDespesaFromForm gera auditoria', () => {
    saveDespesaFromForm({
      descricao: 'Internet',
      categoria: 'Infra',
      valor: 99,
      dataCompetencia: '2026-03-01',
      status: 'pendente',
    })
    const store = getErpStoreSnapshot()
    expect(store.auditoria.some((a) => a.entidade === 'despesa')).toBe(true)
  })
})