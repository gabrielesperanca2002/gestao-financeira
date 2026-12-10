import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { apiError } from '../../shared/http/errors.js';
import { recordAuditoria } from '../../shared/auditoria/record.js';
import { newId } from '../../shared/ids.js';
import { moneyFromDb, moneyToDb } from '../../shared/money.js';
import { adiantamentos, emprestimosSelf, obrigacoes, recebiveis, reembolsos, } from '../../shared/database/schema/index.js';
export async function registerFinanceiroRoutes(app) {
    const prefix = '/api/v1';
    app.get(`${prefix}/financeiro/obrigacoes`, async () => {
        const rows = await app.db.select().from(obrigacoes);
        return rows.map((o) => ({
            id: o.id,
            origem: o.origem,
            referenciaId: o.referenciaId ?? undefined,
            descricao: o.descricao,
            valor: moneyFromDb(o.valor),
            vencimento: o.vencimento,
            status: o.status,
        }));
    });
    app.get(`${prefix}/financeiro/recebiveis`, async () => {
        const rows = await app.db.select().from(recebiveis);
        return rows.map((r) => ({
            id: r.id,
            origem: r.origem,
            referencia: r.referencia ?? undefined,
            valor: moneyFromDb(r.valor),
            dataPrevista: r.dataPrevista,
            dataRecebida: r.dataRecebida ?? undefined,
            status: r.status,
        }));
    });
    app.patch(`${prefix}/financeiro/recebiveis/:id/receber`, async (req, reply) => {
        const { id } = req.params;
        const body = z.object({ dataRecebida: z.string().optional() }).parse(req.body ?? {});
        const [rec] = await app.db.select().from(recebiveis).where(eq(recebiveis.id, id));
        if (!rec || rec.status !== 'pendente') {
            return reply.status(404).send(apiError('not_found', 'Recebivel invalido'));
        }
        const dataRecebida = body.dataRecebida ?? new Date().toISOString().slice(0, 10);
        await app.db
            .update(recebiveis)
            .set({ status: 'recebido', dataRecebida })
            .where(eq(recebiveis.id, id));
        await recordAuditoria(app.db, {
            entidade: 'recebivel',
            entidadeId: id,
            acao: 'pagar',
            campos: [
                { campo: 'status', antes: 'pendente', depois: 'recebido' },
                { campo: 'dataRecebida', depois: dataRecebida },
            ],
        });
        return { ok: true };
    });
    app.get(`${prefix}/financeiro/adiantamentos`, async () => {
        const rows = await app.db.select().from(adiantamentos);
        return rows.map((a) => ({
            id: a.id,
            compraId: a.compraId,
            valor: moneyFromDb(a.valor),
            valorLiquidado: moneyFromDb(a.valorLiquidado),
            status: a.status,
            descricao: a.descricao,
            liquidadoEm: a.liquidadoEm ?? undefined,
        }));
    });
    app.post(`${prefix}/financeiro/adiantamentos/:id/liquidar`, async (req, reply) => {
        const { id } = req.params;
        const body = z.object({ dataLiquidacao: z.string().optional() }).parse(req.body ?? {});
        const [ad] = await app.db.select().from(adiantamentos).where(eq(adiantamentos.id, id));
        if (!ad || ad.status === 'liquidado') {
            return reply.status(404).send(apiError('not_found', 'Adiantamento invalido'));
        }
        const data = body.dataLiquidacao ?? new Date().toISOString().slice(0, 10);
        await app.db.transaction(async (tx) => {
            await tx
                .update(adiantamentos)
                .set({
                valorLiquidado: ad.valor,
                status: 'liquidado',
                liquidadoEm: data,
            })
                .where(eq(adiantamentos.id, id));
            await tx.insert(reembolsos).values({
                id: newId(),
                adiantamentoId: id,
                compraId: ad.compraId,
                valor: ad.valor,
                status: 'liquidado',
            });
            await recordAuditoria(tx, {
                entidade: 'adiantamento',
                entidadeId: id,
                acao: 'liquidar',
                campos: [{ campo: 'status', depois: 'liquidado' }],
            });
        });
        return { ok: true };
    });
    app.get(`${prefix}/financeiro/emprestimos-self`, async () => {
        const rows = await app.db.select().from(emprestimosSelf);
        return rows.map((e) => ({
            id: e.id,
            compraId: e.compraId,
            contaCompraId: e.contaCompraId,
            valor: moneyFromDb(e.valor),
            valorDevolvido: moneyFromDb(e.valorDevolvido),
            status: e.status,
            descricao: e.descricao,
            liquidadoEm: e.liquidadoEm ?? undefined,
        }));
    });
    app.post(`${prefix}/financeiro/emprestimos-self`, async (req, reply) => {
        const body = z
            .object({
            compraId: z.uuid(),
            contaCompraId: z.uuid(),
            valor: z.number(),
            descricao: z.string(),
        })
            .parse(req.body);
        const id = newId();
        await app.db.insert(emprestimosSelf).values({
            id,
            compraId: body.compraId,
            contaCompraId: body.contaCompraId,
            valor: moneyToDb(body.valor),
            valorDevolvido: moneyToDb(0),
            status: 'aberto',
            descricao: body.descricao,
        });
        return reply.status(201).send({ id });
    });
}
