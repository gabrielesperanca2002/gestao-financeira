import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { apiError } from '../../shared/http/errors.js';
import { compraCustosExtras, compras } from '../../shared/database/schema/index.js';
import { createCompra, mapCompraRow, patchCompraStatus, receberCompraEstoque, saveCompraBodySchema, } from './service.js';
export async function registerComprasRoutes(app) {
    const prefix = '/api/v1';
    app.get(`${prefix}/compras`, async () => {
        const rows = await app.db.select().from(compras);
        const result = [];
        for (const row of rows) {
            const custos = await app.db
                .select()
                .from(compraCustosExtras)
                .where(eq(compraCustosExtras.compraId, row.id));
            result.push(mapCompraRow(row, custos.map((c) => ({
                descricao: c.descricao,
                valor: Number(c.valor),
            }))));
        }
        return result;
    });
    app.get(`${prefix}/compras/:id`, async (req, reply) => {
        const { id } = req.params;
        const [row] = await app.db.select().from(compras).where(eq(compras.id, id));
        if (!row) {
            return reply.status(404).send(apiError('not_found', 'Compra nao encontrada'));
        }
        const custos = await app.db
            .select()
            .from(compraCustosExtras)
            .where(eq(compraCustosExtras.compraId, id));
        return mapCompraRow(row, custos.map((c) => ({ descricao: c.descricao, valor: Number(c.valor) })));
    });
    app.post(`${prefix}/compras`, async (req, reply) => {
        try {
            const body = saveCompraBodySchema.parse(req.body);
            const compra = await createCompra(app.db, body);
            return reply.status(201).send(compra);
        }
        catch (err) {
            req.log.error(err);
            return reply.status(400).send(apiError('validation', String(err)));
        }
    });
    app.patch(`${prefix}/compras/:id`, async (req, reply) => {
        const { id } = req.params;
        const body = z
            .object({ status: z.enum(['comprada', 'recebida', 'em_estoque', 'rascunho']) })
            .parse(req.body);
        const updated = await patchCompraStatus(app.db, id, body.status);
        if (!updated) {
            return reply.status(409).send(apiError('conflict', 'Transicao de status invalida'));
        }
        const custos = await app.db
            .select()
            .from(compraCustosExtras)
            .where(eq(compraCustosExtras.compraId, id));
        return mapCompraRow(updated, custos.map((c) => ({ descricao: c.descricao, valor: Number(c.valor) })));
    });
    app.post(`${prefix}/compras/:id/receber`, async (req, reply) => {
        const { id } = req.params;
        const result = await receberCompraEstoque(app.db, id);
        if (!result.ok) {
            return reply.status(422).send(apiError(result.code, 'Nao foi possivel receber'));
        }
        return { ok: true };
    });
}
