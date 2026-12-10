import type { FastifyInstance } from 'fastify'
import { loadErpStoreSnapshot } from '../../shared/storeLoader.js'

export async function registerStoreRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/v1/store/snapshot', async () => {
    return loadErpStoreSnapshot(app.db)
  })
}