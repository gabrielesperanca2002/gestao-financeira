import { describe, expect, it } from 'vitest'

import { AUDITORIA_CAP, recordAuditoria } from '@/lib/persistence/audit'
import { emptyStore } from '@/lib/persistence/storage'

describe('recordAuditoria', () => {
  it('faz trim FIFO quando excede cap', () => {
    const store = emptyStore()
    for (let i = 0; i < AUDITORIA_CAP + 5; i += 1) {
      recordAuditoria(store, {
        entidade: 'teste',
        entidadeId: String(i),
        acao: 'criar',
        campos: [],
      })
    }
    expect(store.auditoria).toHaveLength(AUDITORIA_CAP)
    expect(store.auditoria[0].entidadeId).toBe('5')
  })
})