import { QueryClient } from '@tanstack/react-query'

export const erpQueryKeys = {
  all: ['erp'] as const,
  snapshot: ['erp', 'snapshot'] as const,
  movimentosCaixa: (opts: {
    competencia?: string
    dataInicio?: string
    dataFim?: string
  }) => ['erp', 'movimentos-caixa', opts] as const,
  auditoria: (opts: {
    entidade: string
    competencia: string
  }) => ['erp', 'auditoria', opts] as const,
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2_000,
      retry: 1,
    },
  },
})

export function invalidateErpSnapshot(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: erpQueryKeys.all })
}