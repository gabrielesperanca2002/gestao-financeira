/** Retorna YYYY-MM somando `offsetMeses` a partir de data ISO (yyyy-mm-dd). */
export function competenciaFromDate(dataIso: string, offsetMeses = 0): string {
  const [y, m] = dataIso.split('-').map(Number)
  const date = new Date(y, m - 1 + offsetMeses, 1)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

export function formatCompetenciaLabel(competencia: string): string {
  const [year, month] = competencia.split('-')
  const names = [
    'Jan',
    'Fev',
    'Mar',
    'Abr',
    'Mai',
    'Jun',
    'Jul',
    'Ago',
    'Set',
    'Out',
    'Nov',
    'Dez',
  ]
  const idx = Number(month) - 1
  return `${names[idx] ?? month}/${year}`
}