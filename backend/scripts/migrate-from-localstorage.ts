/**
 * Importa export JSON v3 (ErpStoreData) para PostgreSQL.
 * Uso: npx tsx scripts/migrate-from-localstorage.ts --file export.json [--dry-run]
 */
import { readFileSync } from 'node:fs'
import { config as loadEnv } from 'dotenv'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../src/shared/database/schema/index.js'
import { moneyToDb } from '../src/shared/money.js'

loadEnv()

type ErpStoreData = {
  version: number
  contasCompra: { id: string; nome: string; emprestimoConsigoMesmo: boolean; ativo: boolean }[]
  canaisVenda: unknown[]
  cartoes: unknown[]
  produtos: unknown[]
  lotesCusto: unknown[]
  compras: unknown[]
  parcelas: unknown[]
  faturasPagas: unknown[]
  adiantamentos: unknown[]
  emprestimosSelf: unknown[]
  obrigacoes: unknown[]
  recebiveis: unknown[]
  reembolsos: unknown[]
  movimentacoesEstoque: unknown[]
  vendas: unknown[]
  despesasOperacionais: unknown[]
  auditoria: unknown[]
  conciliacoes: unknown[]
}

function parseArgs() {
  const args = process.argv.slice(2)
  let file: string | undefined
  let dryRun = false
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--file') file = args[i + 1]
    if (args[i] === '--dry-run') dryRun = true
  }
  if (!file) {
    throw new Error('--file obrigatorio')
  }
  return { file, dryRun }
}

function asStore(raw: unknown): ErpStoreData {
  const data = raw as ErpStoreData
  if (data.version !== 3) {
    throw new Error('Somente export version 3 suportado neste script')
  }
  return data
}

async function main() {
  const { file, dryRun } = parseArgs()
  const raw = JSON.parse(readFileSync(file, 'utf-8'))
  const store = asStore(raw)

  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('DATABASE_URL ausente')
  }

  const counts = {
    contasCompra: store.contasCompra.length,
    cartoes: (store.cartoes as unknown[]).length,
    produtos: (store.produtos as unknown[]).length,
    compras: (store.compras as unknown[]).length,
    parcelas: (store.parcelas as unknown[]).length,
    vendas: (store.vendas as unknown[]).length,
  }

  console.log('Contagem a importar:', counts)

  if (dryRun) {
    console.log('Dry-run: nenhuma escrita')
    return
  }

  const sql = postgres(url, { max: 1 })
  const db = drizzle(sql, { schema })

  // Ordem FK simplificada — cadastros primeiro
  const c = store as Record<string, unknown[]>

  for (const row of c.contasCompra as { id: string; nome: string; emprestimoConsigoMesmo: boolean; ativo: boolean }[]) {
    await db.insert(schema.contasCompra).values(row).onConflictDoNothing()
  }
  for (const row of c.canaisVenda as { id: string; nome: string; ativo: boolean }[]) {
    await db.insert(schema.canaisVenda).values(row).onConflictDoNothing()
  }
  for (const row of c.cartoes as schema.cartoes.$inferInsert[]) {
    await db.insert(schema.cartoes).values(row).onConflictDoNothing()
  }
  for (const row of c.produtos as {
    id: string
    nome: string
    sku?: string
    link?: string
    precoAlvo?: number
    ativo: boolean
  }[]) {
    await db.insert(schema.produtos).values({
      ...row,
      precoAlvo: row.precoAlvo != null ? moneyToDb(row.precoAlvo) : null,
    }).onConflictDoNothing()
  }

  console.log('Cadastros importados (parcial — expandir para grafo completo v3).')
  await sql.end()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})