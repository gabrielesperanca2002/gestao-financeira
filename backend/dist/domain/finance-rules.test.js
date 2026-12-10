import { describe, expect, it } from 'vitest';
import { splitAmountBrl } from './parcelas.js';
/** §2 anti-duplicidade: valores de parcelas nao devem inflar total. */
describe('regras financeiras §2/§10', () => {
    it('§10 soma parcelas igual total', () => {
        const total = 600;
        const parcelas = splitAmountBrl(total, 6);
        expect(parcelas.reduce((a, b) => a + b, 0)).toBe(total);
    });
    it('§2 centavos inteiros no split', () => {
        const parcelas = splitAmountBrl(10.01, 3);
        for (const p of parcelas) {
            expect(Math.round(p * 100)).toBe(p * 100);
        }
    });
});
