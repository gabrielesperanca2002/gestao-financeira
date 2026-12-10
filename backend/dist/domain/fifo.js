/** Porta de `frontend/src/lib/domain/vendaCmv.ts`. */
export function calcularFifoItem(lotes, produtoId, quantidade) {
    const ordenados = [...lotes]
        .filter((l) => l.produtoId === produtoId && l.quantidadeRestante > 0)
        .sort((a, b) => a.data.localeCompare(b.data));
    let restante = quantidade;
    const alocacoes = [];
    let cmvTotal = 0;
    for (const lote of ordenados) {
        if (restante <= 0)
            break;
        const tirar = Math.min(restante, lote.quantidadeRestante);
        if (tirar <= 0)
            continue;
        alocacoes.push({
            loteId: lote.id,
            quantidade: tirar,
            custoUnitario: lote.custoUnitario,
        });
        cmvTotal += tirar * lote.custoUnitario;
        restante -= tirar;
    }
    if (restante > 0) {
        throw new Error('FIFO insuficiente para quantidade solicitada');
    }
    return { alocacoes, cmvTotal: Math.round(cmvTotal * 100) / 100 };
}
