import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { competenciaFromDate } from '../../domain/competencia.js';
import { splitAmountBrl } from '../../domain/parcelas.js';
import { adiantamentos, compraCustosExtras, compras, emprestimosSelf, lotesCusto, movimentacoesEstoque, obrigacoes, parcelas, produtos, cartoes, contasCompra, } from '../../shared/database/schema/index.js';
import { recordAuditoria } from '../../shared/auditoria/record.js';
import { newId } from '../../shared/ids.js';
import { moneyFromDb, moneyToDb } from '../../shared/money.js';
export const saveCompraBodySchema = z.object({
    fornecedor: z.string().min(1),
    data: z.string().min(1),
    produtoNome: z.string().min(1),
    quantidade: z.number().int().positive(),
    valorUnitario: z.number(),
    lucroInformado: z.number().optional(),
    localRevenda: z.string().optional(),
    custosExtras: z.array(z.object({ descricao: z.string(), valor: z.number() })),
    totalCalculado: z.number(),
    formaPagamento: z.enum(['pix', 'cartao', 'boleto', 'conta']),
    cartaoId: z.uuid().optional(),
    contaCompraId: z.uuid().optional(),
    numeroParcelas: z.number().int().min(1),
    pagamentoPessoal: z.boolean(),
});
export function mapCompraRow(row, custos) {
    return {
        id: row.id,
        fornecedor: row.fornecedor,
        data: row.data,
        produtoNome: row.produtoNome,
        produtoId: row.produtoId ?? undefined,
        quantidade: row.quantidade,
        valorUnitario: moneyFromDb(row.valorUnitario),
        lucroInformado: row.lucroInformado != null ? moneyFromDb(row.lucroInformado) : undefined,
        localRevenda: row.localRevenda ?? undefined,
        custosExtras: custos,
        total: moneyFromDb(row.total),
        formaPagamento: row.formaPagamento,
        cartaoId: row.cartaoId ?? undefined,
        contaCompraId: row.contaCompraId ?? undefined,
        numeroParcelas: row.numeroParcelas,
        pagamentoPessoal: row.pagamentoPessoal,
        status: row.status,
    };
}
export async function createCompra(db, input) {
    return db.transaction(async (tx) => {
        const compraId = newId();
        const [produtoByName] = await tx
            .select()
            .from(produtos)
            .where(eq(produtos.nome, input.produtoNome.trim()));
        let produtoId = produtoByName?.id;
        if (!produtoId) {
            produtoId = newId();
            await tx.insert(produtos).values({
                id: produtoId,
                nome: input.produtoNome.trim(),
                ativo: true,
            });
        }
        const total = input.totalCalculado;
        const custoUnitario = input.quantidade > 0 ? total / input.quantidade : total;
        const [compraRow] = await tx
            .insert(compras)
            .values({
            id: compraId,
            fornecedor: input.fornecedor,
            data: input.data,
            produtoNome: input.produtoNome,
            produtoId,
            quantidade: input.quantidade,
            valorUnitario: moneyToDb(input.valorUnitario),
            lucroInformado: input.lucroInformado != null
                ? moneyToDb(input.lucroInformado)
                : null,
            localRevenda: input.localRevenda?.trim() || null,
            total: moneyToDb(total),
            formaPagamento: input.formaPagamento,
            cartaoId: input.cartaoId ?? null,
            contaCompraId: input.contaCompraId ?? null,
            numeroParcelas: input.numeroParcelas,
            pagamentoPessoal: input.pagamentoPessoal,
            status: 'comprada',
        })
            .returning();
        await tx.insert(lotesCusto).values({
            id: newId(),
            produtoId,
            compraId,
            data: input.data,
            quantidade: input.quantidade,
            quantidadeRestante: 0,
            custoUnitario: moneyToDb(Math.round(custoUnitario * 100) / 100),
            custoTotal: moneyToDb(total),
        });
        for (const extra of input.custosExtras) {
            await tx.insert(compraCustosExtras).values({
                id: newId(),
                compraId,
                descricao: extra.descricao,
                valor: moneyToDb(extra.valor),
            });
        }
        await recordAuditoria(tx, {
            entidade: 'compra',
            entidadeId: compraId,
            acao: 'criar',
            campos: [
                { campo: 'fornecedor', depois: input.fornecedor },
                { campo: 'total', depois: String(total) },
            ],
        });
        let cartao;
        if (input.cartaoId) {
            const [c] = await tx
                .select()
                .from(cartoes)
                .where(eq(cartoes.id, input.cartaoId));
            cartao = c;
        }
        if (input.formaPagamento === 'cartao' &&
            cartao &&
            input.numeroParcelas >= 1) {
            const valores = splitAmountBrl(total, input.numeroParcelas);
            for (let index = 0; index < valores.length; index += 1) {
                const valor = valores[index];
                const parcelaId = newId();
                const competencia = competenciaFromDate(input.data, index);
                await tx.insert(parcelas).values({
                    id: parcelaId,
                    compraId,
                    cartaoId: cartao.id,
                    indice: index + 1,
                    totalParcelas: input.numeroParcelas,
                    valor: moneyToDb(valor),
                    competencia,
                    status: 'pendente',
                    produtoResumo: input.produtoNome,
                });
                await tx.insert(obrigacoes).values({
                    id: newId(),
                    origem: 'parcela',
                    referenciaId: parcelaId,
                    descricao: `Parcela ${index + 1}/${input.numeroParcelas} — ${input.produtoNome}`,
                    valor: moneyToDb(valor),
                    vencimento: `${competencia}-28`,
                    status: 'pendente',
                });
            }
        }
        else if (input.formaPagamento !== 'cartao') {
            await tx.insert(obrigacoes).values({
                id: newId(),
                origem: 'outro',
                referenciaId: compraId,
                descricao: `Compra ${input.fornecedor} — ${input.produtoNome}`,
                valor: moneyToDb(total),
                vencimento: input.data,
                status: 'pendente',
            });
        }
        const geraAdiantamento = input.pagamentoPessoal || (cartao != null && cartao.tipo === 'pessoal');
        if (geraAdiantamento) {
            await tx.insert(adiantamentos).values({
                id: newId(),
                compraId,
                valor: moneyToDb(total),
                valorLiquidado: moneyToDb(0),
                status: 'pendente',
                descricao: `Adiantamento — compra ${input.produtoNome}`,
            });
        }
        if (input.contaCompraId) {
            const [conta] = await tx
                .select()
                .from(contasCompra)
                .where(eq(contasCompra.id, input.contaCompraId));
            if (conta?.emprestimoConsigoMesmo) {
                const empId = newId();
                await tx.insert(emprestimosSelf).values({
                    id: empId,
                    compraId,
                    contaCompraId: conta.id,
                    valor: moneyToDb(total),
                    valorDevolvido: moneyToDb(0),
                    status: 'aberto',
                    descricao: `Devolver — ${conta.nome}`,
                });
                await tx.insert(obrigacoes).values({
                    id: newId(),
                    origem: 'emprestimo',
                    referenciaId: empId,
                    descricao: `Empréstimo consigo mesmo — ${conta.nome}`,
                    valor: moneyToDb(total),
                    vencimento: input.data,
                    status: 'pendente',
                });
            }
        }
        if (!compraRow) {
            throw new Error('Falha ao criar compra');
        }
        return mapCompraRow(compraRow, input.custosExtras);
    });
}
const STATUS_FLOW = {
    comprada: 'recebida',
    recebida: 'em_estoque',
};
export async function patchCompraStatus(db, compraId, status) {
    const [current] = await db
        .select()
        .from(compras)
        .where(eq(compras.id, compraId));
    if (!current)
        return null;
    const expected = STATUS_FLOW[current.status];
    if (expected && status === expected) {
        const [updated] = await db
            .update(compras)
            .set({ status })
            .where(eq(compras.id, compraId))
            .returning();
        return updated ?? null;
    }
    if (status === current.status) {
        return current;
    }
    return null;
}
export async function receberCompraEstoque(db, compraId) {
    return db.transaction(async (tx) => {
        const [compra] = await tx
            .select()
            .from(compras)
            .where(eq(compras.id, compraId));
        if (!compra || !compra.produtoId) {
            return { ok: false, code: 'compra_invalida' };
        }
        const [existingMov] = await tx
            .select()
            .from(movimentacoesEstoque)
            .where(and(eq(movimentacoesEstoque.compraId, compraId), eq(movimentacoesEstoque.tipo, 'entrada_compra')));
        if (existingMov) {
            return { ok: false, code: 'ja_recebida' };
        }
        const [lote] = await tx
            .select()
            .from(lotesCusto)
            .where(eq(lotesCusto.compraId, compraId));
        if (!lote) {
            return { ok: false, code: 'lote_ausente' };
        }
        await tx.insert(movimentacoesEstoque).values({
            id: newId(),
            produtoId: compra.produtoId,
            tipo: 'entrada_compra',
            quantidade: compra.quantidade,
            data: compra.data,
            compraId,
        });
        await tx
            .update(lotesCusto)
            .set({ quantidadeRestante: compra.quantidade })
            .where(eq(lotesCusto.id, lote.id));
        await tx
            .update(compras)
            .set({ status: 'em_estoque' })
            .where(eq(compras.id, compraId));
        await recordAuditoria(tx, {
            entidade: 'compra',
            entidadeId: compraId,
            acao: 'editar',
            campos: [{ campo: 'status', depois: 'em_estoque' }],
        });
        return { ok: true };
    });
}
