/** Porta de `frontend/src/lib/domain/parcelas.ts` (§10). */

export function toCentavos(reais: number): number {
  return Math.round(reais * 100)
}

export function fromCentavos(centavos: number): number {
  return centavos / 100
}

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