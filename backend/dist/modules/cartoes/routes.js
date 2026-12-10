import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { apiError } from '../../shared/http/errors.js';
import { recordAuditoria } from '../../shared/auditoria/record.js';
import { moneyFromDb, moneyToDb } from '../../shared/money.js';
import { faturasPagas, obrigacoes, parcelas, } from '../../shared/database/schema/index.js';
export async function registerCartoesFaturasRoutes(app) {
    const prefix = '/api/v1';
    app.get(`${prefix}/cartoes/:cartaoId/faturas`, async (req) => {
        const { cartaoId } = req.params;
        const { competencia } = req.query;
        const conditions = [eq(parcelas.cartaoId, cartaoId)];
        if (competencia) {
            conditions.push(eq(parcelas.competencia, competencia));
        }
        const rows = await app.db
            .select()
            .from(parcelas)
            .where(and(...conditions));
        const byComp = new Map();
        for (const p of rows) {
            const list = byComp.get(p.competencia) ?? [];
            list.push(p);
            byComp.set(p.competencia, list);
        }
        return [...byComp.entries()].map(([comp, parcelasComp]) => ({
            cartaoId,
            competencia: comp,
            parcelas: parcelasComp.map((p) => ({
                id: p.id,
                compraId: p.compraId,
                indice: p.indice,
                totalParcelas: p.totalParcelas,
                valor: moneyFromDb(p.valor),
                status: p.status,
                produtoResumo: p.produtoResumo,
            })),
            valorTotal: parcelasComp.reduce((acc, p) => acc + moneyFromDb(p.valor), 0),
        }));
    });
    app.post(`${prefix}/cartoes/:cartaoId/faturas/:competencia/pagar`, async (req, reply) => {
        const { cartaoId, competencia } = req.params;
        const body = z
            .object({ dataPagamento: z.string().optional() })
            .parse(req.body ?? {});
        const [existing] = await app.db
            .select()
            .from(faturasPagas)
            .where(and(eq(faturasPagas.cartaoId, cartaoId), eq(faturasPagas.competencia, competencia)));
        if (existing) {
            return {
                ok: true,
                noop: true,
                fatura: {
                    cartaoId,
                    competencia,
                    dataPagamento: existing.dataPagamento,
                    valorTotal: moneyFromDb(existing.valorTotal),
                },
            };
        }
        const parcelasAlvo = await app.db
            .select()
            .from(parcelas)
            .where(and(eq(parcelas.cartaoId, cartaoId), eq(parcelas.competencia, competencia), eq(parcelas.status, 'pendente')));
        if (parcelasAlvo.length === 0) {
            return reply
                .status(404)
                .send(apiError('not_found', 'Nenhuma parcela pendente'));
        }
        const dataPagamento = body.dataPagamento ?? new Date().toISOString().slice(0, 10);
        const valorTotal = parcelasAlvo.reduce((acc, p) => acc + moneyFromDb(p.valor), 0);
        await app.db.transaction(async (tx) => {
            for (const parcela of parcelasAlvo) {
                await tx
                    .update(parcelas)
                    .set({ status: 'paga' })
                    .where(eq(parcelas.id, parcela.id));
                await tx
                    .update(obrigacoes)
                    .set({ status: 'paga' })
                    .where(and(eq(obrigacoes.referenciaId, parcela.id), eq(obrigacoes.origem, 'parcela')));
            }
            await tx.insert(faturasPagas).values({
                cartaoId,
                competencia,
                dataPagamento,
                valorTotal: moneyToDb(valorTotal),
            });
            await recordAuditoria(tx, {
                entidade: 'fatura',
                entidadeId: `${cartaoId}:${competencia}`,
                acao: 'pagar',
                campos: [
                    { campo: 'valorTotal', depois: String(valorTotal) },
                    { campo: 'dataPagamento', depois: dataPagamento },
                ],
            });
        });
        return {
            ok: true,
            fatura: { cartaoId, competencia, dataPagamento, valorTotal },
        };
    });
    app.get(`${prefix}/parcelas`, async () => {
        const rows = await app.db.select().from(parcelas);
        return rows.map((p) => ({
            id: p.id,
            compraId: p.compraId,
            cartaoId: p.cartaoId,
            indice: p.indice,
            totalParcelas: p.totalParcelas,
            valor: moneyFromDb(p.valor),
            competencia: p.competencia,
            status: p.status,
            produtoResumo: p.produtoResumo,
        }));
    });
}
