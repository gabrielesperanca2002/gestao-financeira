import { describe, expect, it } from 'vitest'

import { movimentosToCsv } from '@/lib/domain/csvExport'
import type { MovimentoCaixa } from '@/lib/persistence/types'

describe('csvExport', () => {
  it('inclui BOM e separador ponto e virgula', () => {
    const mov: MovimentoCaixa = {
      id: 'rec:1',
      data: '2026-03-01',
      tipo: 'entrada',
      valor: 10,
      origem: 'Venda',
      referenciaTipo: 'recebivel',
      referenciaId: '1',
      descricao: 'Teste',
    }
    const csv = movimentosToCsv([mov])
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv).toContain('data;tipo')
    expect(csv).toContain('10,00')
  })
})