import { describe, expect, it } from 'vitest'

import { exampleAmountSchema } from '@/lib/validators/example'

describe('exampleAmountSchema', () => {
  it('rejeita valor negativo', () => {
    const result = exampleAmountSchema.safeParse({ label: 'Teste', valor: -1 })
    expect(result.success).toBe(false)
  })
})