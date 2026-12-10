import type { ConciliacaoImportacao, ConciliacaoItem, MovimentoCaixa } from '@/lib/persistence/types'

export type CsvColumnMap = {
  data: string
  valor: string
  descricao: string
}

export type LinhaExtrato = {
  dataExtrato: string
  valor: number
  descricaoExtrato: string
}

function detectDelimiter(line: string): ';' | ',' {
  const semi = line.split(';').length
  const comma = line.split(',').length
  if (semi > comma) return ';'
  return ','
}

function parseCsvLine(line: string, delimiter: ';' | ','): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      inQuotes = !inQuotes
      continue
    }
    if (ch === delimiter && !inQuotes) {
      cells.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }
  cells.push(current.trim())
  return cells
}

export function parseExtratoCsv(
  raw: string,
  map: CsvColumnMap,
): LinhaExtrato[] {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 2) return []

  const delimiter = detectDelimiter(lines[0])
  const header = parseCsvLine(lines[0], delimiter).map((h) => h.toLowerCase())
  const idxData = header.indexOf(map.data.toLowerCase())
  const idxValor = header.indexOf(map.valor.toLowerCase())
  const idxDesc = header.indexOf(map.descricao.toLowerCase())
  if (idxData < 0 || idxValor < 0 || idxDesc < 0) return []

  const linhas: LinhaExtrato[] = []
  for (let i = 1; i < lines.length; i += 1) {
    const row = parseCsvLine(lines[i], delimiter)
    const valorRaw = row[idxValor]?.replace(/\./g, '').replace(',', '.')
    const valor = Number(valorRaw)
    if (!row[idxData] || Number.isNaN(valor)) continue
    linhas.push({
      dataExtrato: row[idxData],
      valor,
      descricaoExtrato: row[idxDesc] ?? '',
    })
  }
  return linhas
}

function dayDiff(a: string, b: string): number {
  const da = new Date(a).getTime()
  const db = new Date(b).getTime()
  return Math.abs(da - db) / (1000 * 60 * 60 * 24)
}

export function sugerirMovimento(
  linha: LinhaExtrato,
  movimentos: readonly MovimentoCaixa[],
): string | undefined {
  const candidatos = movimentos.filter(
    (m) => Math.abs(m.valor - Math.abs(linha.valor)) < 0.01,
  )
  const noRange = candidatos.find((m) => dayDiff(m.data, linha.dataExtrato) <= 1)
  return noRange?.id ?? candidatos[0]?.id
}

export function buildConciliacaoImportacao(
  nomeArquivo: string,
  linhas: LinhaExtrato[],
  movimentos: readonly MovimentoCaixa[],
): ConciliacaoImportacao {
  const importacaoId = crypto.randomUUID()
  const itens: ConciliacaoItem[] = linhas.map((linha) => {
    const movimentoId = sugerirMovimento(linha, movimentos)
    return {
      id: crypto.randomUUID(),
      importacaoId,
      dataExtrato: linha.dataExtrato,
      valor: Math.abs(linha.valor),
      descricaoExtrato: linha.descricaoExtrato,
      status: movimentoId ? 'vinculado' : 'pendente',
      movimentoCaixaId: movimentoId,
    }
  })

  return {
    id: importacaoId,
    nomeArquivo,
    importadoEm: new Date().toISOString(),
    itens,
  }
}