export function despesasCompetencia(despesas, competencia) {
    return despesas
        .filter((d) => d.status !== 'cancelada' &&
        d.dataCompetencia.slice(0, 7) === competencia)
        .reduce((acc, d) => acc + d.valor, 0);
}
