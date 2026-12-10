import type { AppDatabase } from '../database/db.js'
import { auditoriaEntradas } from '../database/schema/index.js'
import { newId } from '../ids.js'

export type AuditoriaInput = {
  entidade: string
  entidadeId: string
  acao: string
  campos: { campo: string; antes?: string; depois?: string }[]
}

export async function recordAuditoria(
  db: AppDatabase,
  input: AuditoriaInput,
): Promise<void> {
  await db.insert(auditoriaEntradas).values({
    id: newId(),
    entidade: input.entidade,
    entidadeId: input.entidadeId,
    acao: input.acao,
    campos: input.campos,
  })
}