import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { apiError } from '../../shared/http/errors.js';
import { moneyFromDb } from '../../shared/money.js';
import { vendaItens, vendas } from '../../shared/database/schema/index.js';
import { cancelarVenda, confirmarVenda } from './service.js';
export async function registerVendasRoutes(app) {
    const prefix = '/api/v1';
    app.get(`${prefix}/vendas`, async () => {
        const rows = await app.db.select().from(vendas);
        return rows.map((v) => ({
            id: v.id,
            data: v.data,
            canal: v.canal,
            taxas: v.taxas != null ? moneyFromDb(v.taxas) : undefined,
            valorTotal: moneyFromDb(v.valorTotal),
            status: v.status,
        }));
    });
    app.get(`${prefix}/vendas/:id`, async (req, reply) => {
        const { id } = req.params;
        const [v] = await app.db.select().from(vendas).where(eq(vendas.id, id));
        if (!v) {
            return reply.status(404).send(apiError('not_found', 'Venda nao encontrada'));
        }
        const itens = await app.db
            .select()
            .from(vendaItens)
            .where(eq(vendaItens.vendaId, id));
        return {
            id: v.id,
            data: v.data,
            canal: v.canal,
            taxas: v.taxas != null ? moneyFromDb(v.taxas) : undefined,
            valorTotal: moneyFromDb(v.valorTotal),
            status: v.status,
            itens: itens.map((i) => ({
                produtoId: i.produtoId,
                quantidade: i.quantidade,
                precoUnitario: moneyFromDb(i.precoUnitario),
                cmvTotal: i.cmvTotal != null ? moneyFromDb(i.cmvTotal) : undefined,
            })),
        };
    });
    app.post(`${prefix}/vendas`, async (req, reply) => {
        const body = z
            .object({
            data: z.string(),
            canal: z.string(),
            itens: z.array(z.object({
                produtoId: z.uuid(),
                quantidade: z.number(),
                precoUnitario: z.number(),
            })),
            taxas: z.number().optional(),
        })
            .parse(req.body);
        const result = await confirmarVenda(app.db, body);
        if (!result.ok) {
            return reply.status(422).send({
                error: {
                    code: result.code,
                    message: 'Estoque insuficiente',
                    details: result,
                },
            });
        }
        return reply.status(201).send({ id: result.vendaId, status: 'confirmada' });
    });
    app.post(`${prefix}/vendas/:id/cancelar`, async (req, reply) => {
        const { id } = req.params;
        const ok = await cancelarVenda(app.db, id);
        if (!ok) {
            return reply.status(404).send(apiError('not_found', 'Venda nao cancelavel'));
        }
        return { ok: true };
    });
}
