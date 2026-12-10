import { loadAppEnv } from './config/env.js';
import { buildApp } from './app/buildApp.js';
const env = loadAppEnv();
const app = await buildApp({
    connectionString: env.DATABASE_URL,
});
try {
    await app.listen({ port: env.PORT, host: env.HOST });
    app.log.info(`API em http://${env.HOST}:${env.PORT}`);
}
catch (err) {
    app.log.error(err);
    process.exit(1);
}
