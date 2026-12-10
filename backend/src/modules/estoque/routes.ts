import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { apiError } from '../../shared/http/errors.js'
import { registrarAjusteEstoque } from './service.js'

export async function registerEstoqueRoutes(app: FastifyInstance): Promise<void> {
  const prefix = '/api/v1'

  app.post(`${prefix}/estoque/ajustes`, async (req, reply) => {
    const body = z
      .object({
        produtoId: z.uuid(),
        tipo: z.enum(['entrada_ajuste', 'saida_ajuste', 'perda']),
        quantidade: z.number(),
        data: z.string(),
        observacao: z.string().optional(),
      })
      .parse(req.body)

    const result = await registrarAjusteEstoque(app.db, body)
    if (!result.ok) {
      return reply.status(422).send(apiError(result.code, 'Saldo insuficiente', result))
    }
    return reply.status(201).send({ ok: true, id: result.movimentacaoId })
  })
}