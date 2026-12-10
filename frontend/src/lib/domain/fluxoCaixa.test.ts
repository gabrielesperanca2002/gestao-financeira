import { describe, expect, it } from 'vitest'

import { listarMovimentosCaixa } from '@/lib/domain/fluxoCaixa'
import { emptyStore } from '@/lib/persistence/storage'

describe('fluxoCaixa', () => {
  it('recebivel recebido gera entrada', () => {
    const store = emptyStore()
    store.recebiveis.push({
      id: 'r1',
      origem: 'Venda',
      valor: 50,
      dataPrevista: '2026-03-01',
      dataRecebida: '2026-03-05',
      status: 'recebido',
    })
    const movs = listarMovimentosCaixa(store, { competencia: '2026-03' })
    expect(movs).toHaveLength(1)
    expect(movs[0].tipo).toBe('entrada')
  })

  it('despesa pendente nao aparece', () => {
    const store = emptyStore()
    store.despesasOperacionais.push({
      id: 'd1',
      descricao: 'SaaS',
      categoria: 'TI',
      valor: 30,
      dataCompetencia: '2026-03-10',
      status: 'pendente',
    })
    expect(listarMovimentosCaixa(store, { competencia: '2026-03' })).toHaveLength(0)
  })

  it('despesa paga gera saida', () => {
    const store = emptyStore()
    store.despesasOperacionais.push({
      id: 'd1',
      descricao: 'SaaS',
      categoria: 'TI',
      valor: 30,
      dataCompetencia: '2026-03-10',
      dataPagamento: '2026-03-12',
      status: 'paga',
    })
    const movs = listarMovimentosCaixa(store, { competencia: '2026-03' })
    expect(movs[0].tipo).toBe('saida')
    expect(movs[0].id).toBe('desp:d1')
  })

  it('fatura paga gera saida unica com id estavel', () => {
    const store = emptyStore()
    store.faturasPagas.push({
      cartaoId: 'c1',
      competencia: '2026-03',
      dataPagamento: '2026-03-20',
      valorTotal: 200,
    })
    const movs = listarMovimentosCaixa(store, { competencia: '2026-03' })
    expect(movs).toHaveLength(1)
    expect(movs[0].id).toBe('fat:c1:2026-03')
  })
})