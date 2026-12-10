import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { apiError } from '../../shared/http/errors.js';
import { newId } from '../../shared/ids.js';
import { canaisVenda, cartoes, contasCompra, produtos, } from '../../shared/database/schema/index.js';
import { mapCanalVenda, mapCartao, mapContaCompra, mapProduto, moneyToDb, } from './mappers.js';
const contaSchema = z.object({
    id: z.uuid().optional(),
    nome: z.string().min(1),
    emprestimoConsigoMesmo: z.boolean().optional(),
    ativo: z.boolean().optional(),
});
const canalSchema = z.object({
    id: z.uuid().optional(),
    nome: z.string().min(1),
    ativo: z.boolean().optional(),
});
const cartaoSchema = z.object({
    id: z.uuid().optional(),
    titular: z.string().min(1),
    instituicao: z.string().min(1),
    tipo: z.enum(['pessoal', 'empresarial']),
    diaFechamento: z.number().int().min(1).max(31),
    diaVencimento: z.number().int().min(1).max(31),
    status: z.enum(['ativo', 'inativo']).optional(),
});
const produtoSchema = z.object({
    id: z.uuid().optional(),
    nome: z.string().min(1),
    sku: z.string().optional(),
    link: z.string().optional(),
    precoAlvo: z.number().optional(),
    ativo: z.boolean().optional(),
});
export async function registerCatalogRoutes(app) {
    const prefix = '/api/v1';
    app.get(`${prefix}/contas-compra`, async () => {
        const rows = await app.db.select().from(contasCompra);
        return rows.map(mapContaCompra);
    });
    app.post(`${prefix}/contas-compra`, async (req, reply) => {
        const body = contaSchema.parse(req.body);
        const id = body.id ?? newId();
        const [row] = await app.db
            .insert(contasCompra)
            .values({
            id,
            nome: body.nome,
            emprestimoConsigoMesmo: body.emprestimoConsigoMesmo ?? false,
            ativo: body.ativo ?? true,
        })
            .returning();
        if (!row) {
            return reply.status(500).send(apiError('internal', 'Falha ao criar'));
        }
        return mapContaCompra(row);
    });
    app.patch(`${prefix}/contas-compra/:id`, async (req, reply) => {
        const { id } = req.params;
        const body = contaSchema.partial().parse(req.body);
        const [row] = await app.db
            .update(contasCompra)
            .set({
            ...(body.nome != null ? { nome: body.nome } : {}),
            ...(body.emprestimoConsigoMesmo != null
                ? { emprestimoConsigoMesmo: body.emprestimoConsigoMesmo }
                : {}),
            ...(body.ativo != null ? { ativo: body.ativo } : {}),
        })
            .where(eq(contasCompra.id, id))
            .returning();
        if (!row) {
            return reply.status(404).send(apiError('not_found', 'Conta nao encontrada'));
        }
        return mapContaCompra(row);
    });
    app.delete(`${prefix}/contas-compra/:id`, async (req, reply) => {
        const { id } = req.params;
        const deleted = await app.db.delete(contasCompra).where(eq(contasCompra.id, id)).returning();
        if (deleted.length === 0) {
            return reply.status(404).send(apiError('not_found', 'Conta nao encontrada'));
        }
        return { ok: true };
    });
    app.get(`${prefix}/canais-venda`, async () => {
        const rows = await app.db.select().from(canaisVenda);
        return rows.map(mapCanalVenda);
    });
    app.post(`${prefix}/canais-venda`, async (req, reply) => {
        const body = canalSchema.parse(req.body);
        const id = body.id ?? newId();
        const [row] = await app.db
            .insert(canaisVenda)
            .values({ id, nome: body.nome, ativo: body.ativo ?? true })
            .returning();
        if (!row) {
            return reply.status(500).send(apiError('internal', 'Falha ao criar'));
        }
        return mapCanalVenda(row);
    });
    app.patch(`${prefix}/canais-venda/:id`, async (req, reply) => {
        const { id } = req.params;
        const body = canalSchema.partial().parse(req.body);
        const [row] = await app.db
            .update(canaisVenda)
            .set({
            ...(body.nome != null ? { nome: body.nome } : {}),
            ...(body.ativo != null ? { ativo: body.ativo } : {}),
        })
            .where(eq(canaisVenda.id, id))
            .returning();
        if (!row) {
            return reply.status(404).send(apiError('not_found', 'Canal nao encontrado'));
        }
        return mapCanalVenda(row);
    });
    app.delete(`${prefix}/canais-venda/:id`, async (req, reply) => {
        const { id } = req.params;
        const deleted = await app.db.delete(canaisVenda).where(eq(canaisVenda.id, id)).returning();
        if (deleted.length === 0) {
            return reply.status(404).send(apiError('not_found', 'Canal nao encontrado'));
        }
        return { ok: true };
    });
    app.get(`${prefix}/cartoes`, async () => {
        const rows = await app.db.select().from(cartoes);
        return rows.map(mapCartao);
    });
    app.post(`${prefix}/cartoes`, async (req, reply) => {
        const body = cartaoSchema.parse(req.body);
        const id = body.id ?? newId();
        const [row] = await app.db
            .insert(cartoes)
            .values({
            id,
            titular: body.titular,
            instituicao: body.instituicao,
            tipo: body.tipo,
            diaFechamento: body.diaFechamento,
            diaVencimento: body.diaVencimento,
            status: body.status ?? 'ativo',
        })
            .returning();
        if (!row) {
            return reply.status(500).send(apiError('internal', 'Falha ao criar'));
        }
        return mapCartao(row);
    });
    app.patch(`${prefix}/cartoes/:id`, async (req, reply) => {
        const { id } = req.params;
        const body = cartaoSchema.partial().parse(req.body);
        const [row] = await app.db
            .update(cartoes)
            .set({
            ...(body.titular != null ? { titular: body.titular } : {}),
            ...(body.instituicao != null ? { instituicao: body.instituicao } : {}),
            ...(body.tipo != null ? { tipo: body.tipo } : {}),
            ...(body.diaFechamento != null ? { diaFechamento: body.diaFechamento } : {}),
            ...(body.diaVencimento != null ? { diaVencimento: body.diaVencimento } : {}),
            ...(body.status != null ? { status: body.status } : {}),
        })
            .where(eq(cartoes.id, id))
            .returning();
        if (!row) {
            return reply.status(404).send(apiError('not_found', 'Cartao nao encontrado'));
        }
        return mapCartao(row);
    });
    app.delete(`${prefix}/cartoes/:id`, async (req, reply) => {
        const { id } = req.params;
        const deleted = await app.db.delete(cartoes).where(eq(cartoes.id, id)).returning();
        if (deleted.length === 0) {
            return reply.status(404).send(apiError('not_found', 'Cartao nao encontrado'));
        }
        return { ok: true };
    });
    app.get(`${prefix}/produtos`, async () => {
        const rows = await app.db.select().from(produtos);
        return rows.map(mapProduto);
    });
    app.post(`${prefix}/produtos`, async (req, reply) => {
        const body = produtoSchema.parse(req.body);
        const id = body.id ?? newId();
        const [row] = await app.db
            .insert(produtos)
            .values({
            id,
            nome: body.nome,
            sku: body.sku,
            link: body.link,
            precoAlvo: body.precoAlvo != null ? moneyToDb(body.precoAlvo) : null,
            ativo: body.ativo ?? true,
        })
            .returning();
        if (!row) {
            return reply.status(500).send(apiError('internal', 'Falha ao criar'));
        }
        return mapProduto(row);
    });
    app.patch(`${prefix}/produtos/:id`, async (req, reply) => {
        const { id } = req.params;
        const body = produtoSchema.partial().parse(req.body);
        const [row] = await app.db
            .update(produtos)
            .set({
            ...(body.nome != null ? { nome: body.nome } : {}),
            ...(body.sku !== undefined ? { sku: body.sku ?? null } : {}),
            ...(body.link !== undefined ? { link: body.link ?? null } : {}),
            ...(body.precoAlvo !== undefined
                ? { precoAlvo: body.precoAlvo != null ? moneyToDb(body.precoAlvo) : null }
                : {}),
            ...(body.ativo != null ? { ativo: body.ativo } : {}),
        })
            .where(eq(produtos.id, id))
            .returning();
        if (!row) {
            return reply.status(404).send(apiError('not_found', 'Produto nao encontrado'));
        }
        return mapProduto(row);
    });
    app.delete(`${prefix}/produtos/:id`, async (req, reply) => {
        const { id } = req.params;
        await app.db.delete(produtos).where(eq(produtos.id, id));
        return { ok: true };
    });
}
