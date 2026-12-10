import { describe, expect, it } from 'vitest';
import { competenciaFromDate } from './competencia.js';
describe('competenciaFromDate', () => {
    it('virada de mes com offset', () => {
        expect(competenciaFromDate('2025-12-15', 1)).toBe('2026-01');
        expect(competenciaFromDate('2025-01-31', 0)).toBe('2025-01');
    });
});
