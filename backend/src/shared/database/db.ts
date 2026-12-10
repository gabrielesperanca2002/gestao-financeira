import { sql as drizzleSql } from 'drizzle-orm'
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema/index.js'

export type AppDatabase = PostgresJsDatabase<typeof schema>

export function createSqlClient(connectionString: string, serverless = false) {
  return postgres(connectionString, {
    max: serverless ? 1 : 10,
    idle_timeout: serverless ? 20 : undefined,
    connect_timeout: 30,
    prepare: false,
  })
}

export function createDb(client: postgres.Sql): AppDatabase {
  return drizzle(client, { schema })
}

export async function probeDb(db: AppDatabase): Promise<boolean> {
  try {
    await db.execute(drizzleSql`SELECT 1`)
    return true
  } catch {
    return false
  }
}