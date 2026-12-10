import { describe, expect, it } from 'vitest'

import { fromCentavos, splitAmountBrl, toCentavos } from '@/lib/domain/parcelas'

describe('splitAmountBrl', () => {
  it('divide 100 em 3 parcelas com ajuste na ultima', () => {
    const parts = splitAmountBrl(100, 3)
    expect(parts).toHaveLength(3)
    expect(parts[0]).toBeCloseTo(33.33, 2)
    expect(parts[1]).toBeCloseTo(33.33, 2)
    expect(parts[2]).toBeCloseTo(33.34, 2)
    const sum = parts.reduce((acc, v) => acc + toCentavos(v), 0)
    expect(sum).toBe(10000)
  })

  it('divide 10.01 em 3 parcelas', () => {
    const parts = splitAmountBrl(10.01, 3)
    expect(parts).toHaveLength(3)
    const sum = parts.reduce((acc, v) => acc + toCentavos(v), 0)
    expect(sum).toBe(1001)
    expect(parts[2]).toBeGreaterThan(parts[0])
  })

  it('n=1 retorna o total inteiro', () => {
    expect(splitAmountBrl(42.5, 1)).toEqual([42.5])
  })
})

describe('fromCentavos / toCentavos', () => {
  it('roundtrip', () => {
    expect(fromCentavos(toCentavos(10.01))).toBe(10.01)
  })
})