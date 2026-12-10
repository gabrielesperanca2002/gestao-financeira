import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { getErpDataSource } from '@/lib/api/config'
import { erpQueryKeys } from '@/lib/api/queryClient'
import {
  listarMovimentosCaixa,
  type ListarMovimentosOptions,
} from '@/lib/domain/fluxoCaixa'
import { useErpStore } from '@/lib/persistence/useErpStore'
import type { MovimentoCaixa } from '@/lib/persistence/types'

export function useMovimentosCaixa(
  opts: ListarMovimentosOptions,
): MovimentoCaixa[] {
  const apiMode = getErpDataSource() === 'api'
  const store = useErpStore()

  const { data } = useQuery({
    queryKey: erpQueryKeys.movimentosCaixa(opts),
    enabled: apiMode,
    queryFn: async () => {
      const params = new URLSearchParams()
      if (opts.competencia) params.set('competencia', opts.competencia)
      if (opts.dataInicio) params.set('dataInicio', opts.dataInicio)
      if (opts.dataFim) params.set('dataFim', opts.dataFim)
      const qs = params.toString()
      return apiClient.get<MovimentoCaixa[]>(
        `/api/v1/financeiro/movimentos-caixa${qs ? `?${qs}` : ''}`,
      )
    },
  })

  if (apiMode) {
    return data ?? []
  }
  return listarMovimentosCaixa(store, opts)
}