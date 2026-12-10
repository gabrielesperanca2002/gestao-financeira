/** Porta de `frontend/src/lib/persistence/competencia.ts`. */

export function competenciaFromDate(dataIso: string, offsetMeses = 0): string {
  const [y, m] = dataIso.split('-').map(Number)
  const date = new Date(y!, m! - 1 + offsetMeses, 1)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

export function competenciaFromDataIso(dataIso: string): string {
  return competenciaFromDate(dataIso, 0)
}