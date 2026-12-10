import type { FastifyInstance } from 'fastify'
import { dashboardFinanceiroPeriodo } from '../../domain/dashboardAgregados.js'
import { listarMovimentosCaixa } from '../../domain/fluxoCaixa.js'
import { loadErpStoreSnapshot } from '../../shared/storeLoader.js'

export async function registerDashboardRoutes(app: FastifyInstance): Promise<void> {
  const prefix = '/api/v1'

  app.get(`${prefix}/dashboard/financeiro`, async (req) => {
    const { de, ate } = req.query as { de?: string; ate?: string }
    const store = await loadErpStoreSnapshot(app.db)
    const dataInicio = de ?? '2000-01-01'
    const dataFim = ate ?? '2099-12-31'
    return dashboardFinanceiroPeriodo(store, dataInicio, dataFim)
  })

  app.get(`${prefix}/financeiro/movimentos-caixa`, async (req) => {
    const query = req.query as {
      competencia?: string
      dataInicio?: string
      dataFim?: string
    }
    const store = await loadErpStoreSnapshot(app.db)
    return listarMovimentosCaixa(store, {
      competencia: query.competencia,
      dataInicio: query.dataInicio,
      dataFim: query.dataFim,
    })
  })
}