import { sql as drizzleSql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.js';
export function createSqlClient(connectionString) {
    return postgres(connectionString, { max: 10 });
}
export function createDb(client) {
    return drizzle(client, { schema });
}
export async function probeDb(db) {
    try {
        await db.execute(drizzleSql `SELECT 1`);
        return true;
    }
    catch {
        return false;
    }
}
