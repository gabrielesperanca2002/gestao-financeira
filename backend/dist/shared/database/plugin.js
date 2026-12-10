import { isServerlessRuntime } from '../../config/env.js';
import { createDb, createSqlClient, } from './db.js';
export async function registerDatabasePlugin(app, opts) {
    const sql = createSqlClient(opts.connectionString, isServerlessRuntime());
    const db = createDb(sql);
    app.decorate('db', db);
    app.addHook('onClose', async () => {
        await sql.end({ timeout: 5 });
    });
}
