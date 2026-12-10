import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { apiError } from '../../shared/http/errors.js';
import { recordAuditoria } from '../../shared/auditoria/record.js';
import { newId } from '../../shared/ids.js';
import { moneyFromDb, moneyToDb } from '../../shared/money.js';
import { despesasOperacionais } from '../../shared/database/schema/index.js';
const despesaSchema = z.object({
    id: z.uuid().optional(),
    descricao: z.string().min(1),
    categoria: z.string().min(1),
    valor: z.number(),
    dataCompetencia: z.string().min(1),
    dataPagamento: z.string().optional(),
    status: z.enum(['pendente', 'paga', 'cancelada']).optional(),
    observacao: z.string().optional(),
});
export async function registerDespesasRoutes(app) {
    const prefix = '/api/v1';
    app.get(`${prefix}/despesas-operacionais`, async () => {
        const rows = await app.db.select().from(despesasOperacionais);
        return rows.map((d) => ({
            id: d.id,
            descricao: d.descricao,
            categoria: d.categoria,
            valor: moneyFromDb(d.valor),
            dataCompetencia: d.dataCompetencia,
            dataPagamento: d.dataPagamento ?? undefined,
            status: d.status,
            observacao: d.observacao ?? undefined,
        }));
    });
    app.post(`${prefix}/despesas-operacionais`, async (req, reply) => {
        const body = despesaSchema.parse(req.body);
        const id = body.id ?? newId();
        const [row] = await app.db
            .insert(despesasOperacionais)
            .values({
            id,
            descricao: body.descricao,
            categoria: body.categoria,
            valor: moneyToDb(body.valor),
            dataCompetencia: body.dataCompetencia,
            dataPagamento: body.dataPagamento,
            status: body.status ?? 'pendente',
            observacao: body.observacao,
        })
            .returning();
        await recordAuditoria(app.db, {
            entidade: 'despesa',
            entidadeId: id,
            acao: 'criar',
            campos: [{ campo: 'valor', depois: String(body.valor) }],
        });
        return reply.status(201).send({
            id: row?.id,
            status: row?.status,
        });
    });
    app.patch(`${prefix}/despesas-operacionais/:id`, async (req, reply) => {
        const { id } = req.params;
        const body = despesaSchema.partial().parse(req.body);
        const [row] = await app.db
            .update(despesasOperacionais)
            .set({
            ...(body.descricao != null ? { descricao: body.descricao } : {}),
            ...(body.categoria != null ? { categoria: body.categoria } : {}),
            ...(body.valor != null ? { valor: moneyToDb(body.valor) } : {}),
            ...(body.dataCompetencia != null
                ? { dataCompetencia: body.dataCompetencia }
                : {}),
            ...(body.dataPagamento !== undefined
                ? { dataPagamento: body.dataPagamento ?? null }
                : {}),
            ...(body.status != null ? { status: body.status } : {}),
            ...(body.observacao !== undefined
                ? { observacao: body.observacao ?? null }
                : {}),
        })
            .where(eq(despesasOperacionais.id, id))
            .returning();
        if (!row) {
            return reply.status(404).send(apiError('not_found', 'Despesa nao encontrada'));
        }
        await recordAuditoria(app.db, {
            entidade: 'despesa',
            entidadeId: id,
            acao: 'editar',
            campos: [],
        });
        return { id: row.id, status: row.status };
    });
    app.delete(`${prefix}/despesas-operacionais/:id`, async (req, reply) => {
        const { id } = req.params;
        await app.db
            .update(despesasOperacionais)
            .set({ status: 'cancelada' })
            .where(eq(despesasOperacionais.id, id));
        await recordAuditoria(app.db, {
            entidade: 'despesa',
            entidadeId: id,
            acao: 'cancelar',
            campos: [{ campo: 'status', depois: 'cancelada' }],
        });
        return { ok: true };
    });
}
