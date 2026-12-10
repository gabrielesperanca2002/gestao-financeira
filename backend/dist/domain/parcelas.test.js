import { describe, expect, it } from 'vitest';
import { splitAmountBrl, toCentavos } from './parcelas.js';
describe('splitAmountBrl §10', () => {
    it('resto na ultima parcela', () => {
        const parts = splitAmountBrl(100, 3);
        expect(parts).toHaveLength(3);
        expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 2);
        expect(toCentavos(parts[2])).toBe(10000 - toCentavos(parts[0]) - toCentavos(parts[1]));
    });
    it('parcela unica', () => {
        expect(splitAmountBrl(49.99, 1)).toEqual([49.99]);
    });
    it('6x soma total compra', () => {
        const total = 1234.56;
        const parts = splitAmountBrl(total, 6);
        expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(total, 2);
    });
});
