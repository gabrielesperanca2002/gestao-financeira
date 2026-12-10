import { config as loadEnv } from 'dotenv'
import { z } from 'zod'

loadEnv()

function pickPostgresUrl(...candidates: Array<string | undefined>): string | undefined {
  for (const raw of candidates) {
    if (!raw) continue
    const url = raw.trim()
    if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
      return url
    }
  }
  return undefined
}

function readDatabaseUrl(): string {
  const url = pickPostgresUrl(
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL_POOLED,
    process.env.POSTGRES_PRISMA_URL,
  )
  if (!url) {
    throw new Error('DATABASE_URL ou POSTGRES_URL obrigatorio')
  }
  return url
}

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  HOST: z.string().default('127.0.0.1'),
  DATABASE_URL: z.string().min(1),
})

export function getCorsOrigins(): string[] {
  const defaults = ['http://127.0.0.1:5173', 'http://localhost:5173']
  const extra =
    process.env.CORS_ORIGINS?.split(',')
      .map((s) => s.trim())
      .filter(Boolean) ?? []
  const vercel = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]
    .filter(Boolean)
    .map((h) => `https://${h}`)
  return [...new Set([...defaults, ...extra, ...vercel])]
}

export function isServerlessRuntime(): boolean {
  return process.env.VERCEL === '1'
}

export type AppEnv = z.infer<typeof envSchema>

export function loadAppEnv(): AppEnv {
  const parsed = envSchema.safeParse({
    ...process.env,
    DATABASE_URL: readDatabaseUrl(),
  })
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    throw new Error(`Config invalida: ${msg}`)
  }
  return parsed.data
}