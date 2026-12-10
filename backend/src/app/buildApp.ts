import cors from '@fastify/cors'
import swagger from '@fastify/swagger'
import Fastify, { type FastifyInstance } from 'fastify'
import { getCorsOrigins } from '../config/env.js'
import { probeDb } from '../shared/database/db.js'
import { registerDatabasePlugin } from '../shared/database/plugin.js'
import { apiError } from '../shared/http/errors.js'
import { registerCatalogRoutes } from '../modules/catalog/routes.js'
import { registerComprasRoutes } from '../modules/compras/routes.js'
import { registerCartoesFaturasRoutes } from '../modules/cartoes/routes.js'
import { registerFinanceiroRoutes } from '../modules/financeiro/routes.js'
import { registerVendasRoutes } from '../modules/vendas/routes.js'
import { registerDashboardRoutes } from '../modules/dashboard/routes.js'
import { registerDespesasRoutes } from '../modules/despesas/routes.js'
import { registerAuditoriaRoutes } from '../modules/auditoria/routes.js'
import { registerConciliacaoRoutes } from '../modules/conciliacao/routes.js'
import { registerStoreRoutes } from '../modules/store/routes.js'
import { registerEstoqueRoutes } from '../modules/estoque/routes.js'

export type BuildAppOptions = {
  connectionString: string
  logger?: boolean
}

export async function buildApp(opts: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? true })

  await app.register(cors, {
    origin: getCorsOrigins(),
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })

  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: { title: 'ERP API', version: '1.0.0' },
    },
  })

  await registerDatabasePlugin(app, { connectionString: opts.connectionString })

  app.get('/api/v1/openapi.json', async () => app.swagger())

  app.get('/api/v1/health', async (_req, reply) => {
    const dbOk = await probeDb(app.db)
    if (!dbOk) {
      return reply.status(503).send({
        status: 'degraded',
        db: 'down',
      })
    }
    return { status: 'ok', db: 'up' }
  })

  app.setErrorHandler((err, _req, reply) => {
    const e = err as Error & { validation?: unknown }
    if (e.validation) {
      return reply.status(400).send(apiError('validation', e.message))
    }
    reply.status(500).send(apiError('internal', e.message))
  })

  await registerCatalogRoutes(app)
  await registerComprasRoutes(app)
  await registerCartoesFaturasRoutes(app)
  await registerFinanceiroRoutes(app)
  await registerVendasRoutes(app)
  await registerDashboardRoutes(app)
  await registerDespesasRoutes(app)
  await registerAuditoriaRoutes(app)
  await registerConciliacaoRoutes(app)
  await registerStoreRoutes(app)
  await registerEstoqueRoutes(app)

  return app
}