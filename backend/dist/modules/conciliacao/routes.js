import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { apiError } from '../../shared/http/errors.js';
import { newId } from '../../shared/ids.js';
import { moneyFromDb, moneyToDb } from '../../shared/money.js';
import { conciliacaoImportacoes, conciliacaoItens, } from '../../shared/database/schema/index.js';
export async function registerConciliacaoRoutes(app) {
    const prefix = '/api/v1';
    app.get(`${prefix}/conciliacoes`, async () => {
        const imports = await app.db.select().from(conciliacaoImportacoes);
        const itens = await app.db.select().from(conciliacaoItens);
        return imports.map((imp) => ({
            id: imp.id,
            nomeArquivo: imp.nomeArquivo,
            importadoEm: imp.importadoEm,
            itens: itens
                .filter((i) => i.importacaoId === imp.id)
                .map((i) => ({
                id: i.id,
                importacaoId: i.importacaoId,
                dataExtrato: i.dataExtrato,
                valor: moneyFromDb(i.valor),
                descricaoExtrato: i.descricaoExtrato,
                status: i.status,
                movimentoCaixaId: i.movimentoCaixaId ?? undefined,
                motivoIgnorado: i.motivoIgnorado ?? undefined,
            })),
        }));
    });
    app.put(`${prefix}/conciliacoes/:id`, async (req, reply) => {
        const { id } = req.params;
        const body = z
            .object({
            nomeArquivo: z.string(),
            importadoEm: z.string(),
            itens: z.array(z.object({
                id: z.uuid().optional(),
                dataExtrato: z.string(),
                valor: z.number(),
                descricaoExtrato: z.string(),
                status: z.enum(['pendente', 'vinculado', 'ignorado']),
                movimentoCaixaId: z.string().optional(),
                motivoIgnorado: z.string().optional(),
            })),
        })
            .parse(req.body);
        const [existing] = await app.db
            .select()
            .from(conciliacaoImportacoes)
            .where(eq(conciliacaoImportacoes.id, id));
        await app.db.transaction(async (tx) => {
            if (!existing) {
                await tx.insert(conciliacaoImportacoes).values({
                    id,
                    nomeArquivo: body.nomeArquivo,
                    importadoEm: body.importadoEm,
                });
            }
            else {
                await tx
                    .update(conciliacaoImportacoes)
                    .set({
                    nomeArquivo: body.nomeArquivo,
                    importadoEm: body.importadoEm,
                })
                    .where(eq(conciliacaoImportacoes.id, id));
                await tx.delete(conciliacaoItens).where(eq(conciliacaoItens.importacaoId, id));
            }
            for (const item of body.itens) {
                await tx.insert(conciliacaoItens).values({
                    id: item.id ?? newId(),
                    importacaoId: id,
                    dataExtrato: item.dataExtrato,
                    valor: moneyToDb(item.valor),
                    descricaoExtrato: item.descricaoExtrato,
                    status: item.status,
                    movimentoCaixaId: item.movimentoCaixaId,
                    motivoIgnorado: item.motivoIgnorado,
                });
            }
        });
        if (!existing && body.nomeArquivo === '') {
            return reply.status(400).send(apiError('validation', 'Payload invalido'));
        }
        return { ok: true, id };
    });
}
