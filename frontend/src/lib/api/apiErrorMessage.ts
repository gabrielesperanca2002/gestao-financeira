import { ApiHttpError } from '@/lib/api/client'

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError) {
    const body = error.body
    if (body && typeof body === 'object' && 'message' in body) {
      const msg = (body as { message?: unknown }).message
      if (typeof msg === 'string' && msg.trim()) return msg
    }
    if (typeof body === 'string' && body.trim()) return body
    return `Erro ao salvar (HTTP ${error.status}).`
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'Nao foi possivel concluir a operacao.'
}