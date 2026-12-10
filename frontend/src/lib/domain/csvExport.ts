import type { MovimentoCaixa } from '@/lib/persistence/types'

const SEPARATOR = ';'

function escapeCell(value: string): string {
  if (value.includes(SEPARATOR) || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function formatValor(mov: MovimentoCaixa): string {
  const signed = mov.tipo === 'entrada' ? mov.valor : -mov.valor
  return signed.toFixed(2).replace('.', ',')
}

export function movimentosToCsv(movimentos: readonly MovimentoCaixa[]): string {
  const header = [
    'data',
    'tipo',
    'descricao',
    'valor',
    'sinal',
    'origem',
  ].join(SEPARATOR)

  const rows = movimentos.map((mov) => {
    const cells = [
      mov.data,
      mov.tipo,
      mov.descricao,
      mov.valor.toFixed(2).replace('.', ','),
      formatValor(mov),
      mov.origem,
    ]
    return cells.map(escapeCell).join(SEPARATOR)
  })

  return `\uFEFF${header}\n${rows.join('\n')}\n`
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}