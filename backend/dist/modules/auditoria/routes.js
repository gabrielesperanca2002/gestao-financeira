import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { auditoriaEntradas } from '../../shared/database/schema/index.js';
export async function registerAuditoriaRoutes(app) {
    const prefix = '/api/v1';
    app.get(`${prefix}/auditoria`, async (req) => {
        const { entidade, de, ate, cursor } = req.query;
        const conditions = [];
        if (entidade) {
            conditions.push(eq(auditoriaEntradas.entidade, entidade));
        }
        if (de) {
            conditions.push(gte(auditoriaEntradas.quando, new Date(de)));
        }
        if (ate) {
            conditions.push(lte(auditoriaEntradas.quando, new Date(ate)));
        }
        const base = app.db
            .select()
            .from(auditoriaEntradas)
            .orderBy(desc(auditoriaEntradas.quando))
            .limit(50);
        const rows = conditions.length > 0
            ? await base.where(and(...conditions))
            : await base;
        const filtered = cursor
            ? rows.filter((r) => r.id < cursor)
            : rows;
        return {
            items: filtered.map((a) => ({
                id: a.id,
                quando: a.quando.toISOString(),
                entidade: a.entidade,
                entidadeId: a.entidadeId,
                acao: a.acao,
                campos: a.campos,
            })),
            nextCursor: filtered.length > 0 ? filtered[filtered.length - 1]?.id : undefined,
        };
    });
}
