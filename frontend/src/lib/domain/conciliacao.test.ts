import { describe, expect, it } from 'vitest'

import {
  buildConciliacaoImportacao,
  parseExtratoCsv,
} from '@/lib/domain/conciliacao'
import type { MovimentoCaixa } from '@/lib/persistence/types'

describe('conciliacao', () => {
  it('parseia CSV com cabecalho', () => {
    const raw = 'data;valor;descricao\n2026-03-01;100,50;PIX recebido'
    const linhas = parseExtratoCsv(raw, {
      data: 'data',
      valor: 'valor',
      descricao: 'descricao',
    })
    expect(linhas).toHaveLength(1)
    expect(linhas[0].valor).toBeCloseTo(100.5)
  })

  it('linha sem match fica pendente', () => {
    const linhas = [
      { dataExtrato: '2026-03-09', valor: 999, descricaoExtrato: 'Sem par' },
    ]
    const movimentos: MovimentoCaixa[] = []
    const imp = buildConciliacaoImportacao('extrato.csv', linhas, movimentos)
    expect(imp.itens[0].status).toBe('pendente')
  })
})