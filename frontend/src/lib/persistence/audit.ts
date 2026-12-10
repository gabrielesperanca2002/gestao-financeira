import type {
  AuditoriaAcao,
  AuditoriaCampoDelta,
  AuditoriaEntrada,
  ErpStoreData,
} from '@/lib/persistence/types'

export const AUDITORIA_CAP = 1000

export type RecordAuditoriaInput = {
  entidade: string
  entidadeId: string
  acao: AuditoriaAcao
  campos: AuditoriaCampoDelta[]
}

function newAuditId(): string {
  return crypto.randomUUID()
}

export function recordAuditoria(
  store: ErpStoreData,
  input: RecordAuditoriaInput,
): AuditoriaEntrada {
  const entrada: AuditoriaEntrada = {
    id: newAuditId(),
    quando: new Date().toISOString(),
    entidade: input.entidade,
    entidadeId: input.entidadeId,
    acao: input.acao,
    campos: input.campos,
  }

  store.auditoria.push(entrada)
  if (store.auditoria.length > AUDITORIA_CAP) {
    const excess = store.auditoria.length - AUDITORIA_CAP
    store.auditoria.splice(0, excess)
  }

  return entrada
}