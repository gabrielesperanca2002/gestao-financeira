import type { FastifyInstance } from 'fastify'
import {
  createDb,
  createSqlClient,
  type AppDatabase,
} from './db.js'

declare module 'fastify' {
  interface FastifyInstance {
    db: AppDatabase
  }
}

export async function registerDatabasePlugin(
  app: FastifyInstance,
  opts: { connectionString: string },
): Promise<void> {
  const sql = createSqlClient(opts.connectionString)
  const db = createDb(sql)

  app.decorate('db', db)

  app.addHook('onClose', async () => {
    await sql.end({ timeout: 5 })
  })
}