import { movimentacoesEstoque } from '../../shared/database/schema/index.js';
import { recordAuditoria } from '../../shared/auditoria/record.js';
import { newId } from '../../shared/ids.js';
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
export async function registrarAjusteEstoque(db, input) {
    const qty = Math.floor(input.quantidade);
    if (qty <= 0) {
        return { ok: false, code: 'saldo_insuficiente', saldo: 0 };
    }
    const movs = await db.select().from(movimentacoesEstoque);
    if (input.tipo === 'saida_ajuste' || input.tipo === 'perda') {
        const saldo = getSaldo(movs, input.produtoId);
        if (qty > saldo) {
            return { ok: false, code: 'saldo_insuficiente', saldo };
        }
    }
    const id = newId();
    await db.insert(movimentacoesEstoque).values({
        id,
        produtoId: input.produtoId,
        tipo: input.tipo,
        quantidade: qty,
        data: input.data,
        observacao: input.observacao,
    });
    await recordAuditoria(db, {
        entidade: 'estoque',
        entidadeId: id,
        acao: 'ajustar',
        campos: [
            { campo: 'tipo', depois: input.tipo },
            { campo: 'quantidade', depois: String(qty) },
        ],
    });
    return { ok: true, movimentacaoId: id };
}
