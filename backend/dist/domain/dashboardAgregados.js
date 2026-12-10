import { despesasCompetencia } from './despesa.js';
import { entradasCaixaPeriodo, saidasCaixaPeriodo, } from './fluxoCaixa.js';
import { competenciaFromDate } from './competencia.js';
export function competenciaFromDataIso(dataIso) {
    return competenciaFromDate(dataIso, 0);
}
export function receitaCompetencia(vendas, competencia) {
    return vendas
        .filter((v) => v.status === 'confirmada' && competenciaFromDataIso(v.data) === competencia)
        .reduce((acc, v) => acc + v.valorTotal, 0);
}
export function valorEstoqueCusto(lotes) {
    return lotes.reduce((acc, l) => acc + l.quantidadeRestante * l.custoUnitario, 0);
}
export function dashboardFinanceiroPeriodo(store, de, ate) {
    const competencias = new Set();
    for (const v of store.vendas) {
        if (v.data >= de && v.data <= ate) {
            competencias.add(competenciaFromDataIso(v.data));
        }
    }
    for (const d of store.despesasOperacionais) {
        if (d.dataCompetencia >= de && d.dataCompetencia <= ate) {
            competencias.add(d.dataCompetencia.slice(0, 7));
        }
    }
    const competenciaResumo = [...competencias].map((comp) => ({
        competencia: comp,
        receita: receitaCompetencia(store.vendas, comp),
        despesas: despesasCompetencia(store.despesasOperacionais, comp),
    }));
    const caixa = {
        entradas: entradasCaixaPeriodo(store, { dataInicio: de, dataFim: ate }),
        saidas: saidasCaixaPeriodo(store, { dataInicio: de, dataFim: ate }),
    };
    return {
        competencia: competenciaResumo,
        caixa: {
            ...caixa,
            saldo: caixa.entradas - caixa.saidas,
        },
        estoqueCustoInformativo: valorEstoqueCusto(store.lotesCusto),
    };
}
