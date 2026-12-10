/** Converte reais para centavos inteiros (BRL, 2 casas). */
export function toCentavos(reais: number): number {
  return Math.round(reais * 100)
}

/** Converte centavos inteiros para reais. */
export function fromCentavos(centavos: number): number {
  return centavos / 100
}

/**
 * Divide valor total em n parcelas (REGRAS_FINANCEIRAS §10):
 * floor_centavos(total/n) nas primeiras n-1; ultima absorve o resto.
 */
export function splitAmountBrl(totalReais: number, parcelas: number): number[] {
  if (parcelas < 1) {
    throw new Error('Numero de parcelas deve ser >= 1')
  }
  if (totalReais < 0) {
    throw new Error('Total nao pode ser negativo')
  }

  const totalCentavos = toCentavos(totalReais)
  const base = Math.floor(totalCentavos / parcelas)
  const valores: number[] = []

  for (let i = 0; i < parcelas - 1; i += 1) {
    valores.push(fromCentavos(base))
  }

  const somaParciais = base * (parcelas - 1)
  const ultimaCentavos = totalCentavos - somaParciais
  valores.push(fromCentavos(ultimaCentavos))

  return valores
}