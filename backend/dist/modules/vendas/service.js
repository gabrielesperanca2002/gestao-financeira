import { eq } from 'drizzle-orm';
import { calcularFifoItem } from '../../domain/fifo.js';
import { lotesCusto, movimentacoesEstoque, recebiveis, vendaItemAlocacoes, vendaItens, vendas, } from '../../shared/database/schema/index.js';
import { recordAuditoria } from '../../shared/auditoria/record.js';
import { newId } from '../../shared/ids.js';
import { moneyToDb } from '../../shared/money.js';
function getSaldo(movs, produtoId) {
    let saldo = 0;
    for (const m of movs) {
        if (m.produtoId !== produtoId)
            continue;
        if (m.tipo === 'entrada_compra' || m.tipo === 'entrada_ajuste') {
            saldo += m.quantidade;
        }
        else if (m.tipo === 'saida_venda' ||
            m.tipo === 'saida_ajuste' ||
            m.tipo === 'perda') {
            saldo -= m.quantidade;
        }
        else if (m.tipo === 'devolucao_venda') {
            saldo += m.quantidade;
        }
    }
    return saldo;
}
export async function confirmarVenda(db, input) {
    const itens = input.itens.map((i) => ({
        produtoId: i.produtoId,
        quantidade: Math.floor(i.quantidade),
        precoUnitario: i.precoUnitario,
    }));
    const movs = await db.select().from(movimentacoesEstoque);
    for (const item of itens) {
        const saldo = getSaldo(movs, item.produtoId);
        if (item.quantidade > saldo) {
            return {
                ok: false,
                code: 'saldo_insuficiente',
                produtoId: item.produtoId,
                saldo,
                solicitado: item.quantidade,
            };
        }
    }
    const lotesRows = await db.select().from(lotesCusto);
    const lotesTrabalho = lotesRows.map((l) => ({
        id: l.id,
        produtoId: l.produtoId,
        data: l.data,
        quantidadeRestante: l.quantidadeRestante,
        custoUnitario: Number(l.custoUnitario),
    }));
    const plano = [];
    try {
        for (const item of itens) {
            const fifo = calcularFifoItem(lotesTrabalho, item.produtoId, item.quantidade);
            for (const aloc of fifo.alocacoes) {
                const lote = lotesTrabalho.find((l) => l.id === aloc.loteId);
                if (!lote)
                    continue;
                lote.quantidadeRestante -= aloc.quantidade;
            }
            plano.push({ item, fifo });
        }
    }
    catch {
        return {
            ok: false,
            code: 'saldo_insuficiente',
            produtoId: itens[0]?.produtoId ?? '',
            saldo: 0,
            solicitado: itens[0]?.quantidade ?? 0,
        };
    }
    const vendaId = newId();
    const valorItens = itens.reduce((acc, i) => acc + i.quantidade * i.precoUnitario, 0);
    const taxas = input.taxas ?? 0;
    const valorTotal = Math.round((valorItens - taxas) * 100) / 100;
    await db.transaction(async (tx) => {
        await tx.insert(vendas).values({
            id: vendaId,
            data: input.data,
            canal: input.canal.trim(),
            taxas: taxas > 0 ? moneyToDb(taxas) : null,
            valorTotal: moneyToDb(valorTotal),
            status: 'confirmada',
        });
        for (const { item, fifo } of plano) {
            const itemId = newId();
            await tx.insert(vendaItens).values({
                id: itemId,
                vendaId,
                produtoId: item.produtoId,
                quantidade: item.quantidade,
                precoUnitario: moneyToDb(item.precoUnitario),
                cmvTotal: moneyToDb(fifo.cmvTotal),
            });
            for (const aloc of fifo.alocacoes) {
                await tx.insert(vendaItemAlocacoes).values({
                    id: newId(),
                    vendaItemId: itemId,
                    loteId: aloc.loteId,
                    quantidade: aloc.quantidade,
                });
                await tx
                    .update(lotesCusto)
                    .set({
                    quantidadeRestante: lotesTrabalho.find((l) => l.id === aloc.loteId)
                        .quantidadeRestante,
                })
                    .where(eq(lotesCusto.id, aloc.loteId));
            }
            await tx.insert(movimentacoesEstoque).values({
                id: newId(),
                produtoId: item.produtoId,
                tipo: 'saida_venda',
                quantidade: item.quantidade,
                data: input.data,
                vendaId,
            });
        }
        await tx.insert(recebiveis).values({
            id: newId(),
            origem: 'Venda',
            referencia: vendaId,
            valor: moneyToDb(valorTotal),
            dataPrevista: input.data,
            status: 'pendente',
        });
        await recordAuditoria(tx, {
            entidade: 'venda',
            entidadeId: vendaId,
            acao: 'criar',
            campos: [{ campo: 'valorTotal', depois: String(valorTotal) }],
        });
    });
    return { ok: true, vendaId };
}
export async function cancelarVenda(db, vendaId) {
    const [venda] = await db
        .select()
        .from(vendas)
        .where(eq(vendas.id, vendaId));
    if (!venda || venda.status !== 'confirmada') {
        return false;
    }
    const itens = await db
        .select()
        .from(vendaItens)
        .where(eq(vendaItens.vendaId, vendaId));
    const dataEstorno = new Date().toISOString().slice(0, 10);
    await db.transaction(async (tx) => {
        for (const item of itens) {
            await tx.insert(movimentacoesEstoque).values({
                id: newId(),
                produtoId: item.produtoId,
                tipo: 'devolucao_venda',
                quantidade: item.quantidade,
                data: dataEstorno,
                vendaId,
            });
            const alocs = await tx
                .select()
                .from(vendaItemAlocacoes)
                .where(eq(vendaItemAlocacoes.vendaItemId, item.id));
            for (const aloc of alocs) {
                const [lote] = await tx
                    .select()
                    .from(lotesCusto)
                    .where(eq(lotesCusto.id, aloc.loteId));
                if (lote) {
                    await tx
                        .update(lotesCusto)
                        .set({
                        quantidadeRestante: lote.quantidadeRestante + aloc.quantidade,
                    })
                        .where(eq(lotesCusto.id, aloc.loteId));
                }
            }
        }
        await tx
            .update(vendas)
            .set({ status: 'cancelada' })
            .where(eq(vendas.id, vendaId));
        const recs = await tx.select().from(recebiveis);
        for (const r of recs) {
            if (r.referencia === vendaId) {
                await tx
                    .update(recebiveis)
                    .set({ status: 'cancelado' })
                    .where(eq(recebiveis.id, r.id));
            }
        }
        await recordAuditoria(tx, {
            entidade: 'venda',
            entidadeId: vendaId,
            acao: 'cancelar',
            campos: [{ campo: 'status', depois: 'cancelada' }],
        });
    });
    return true;
}
