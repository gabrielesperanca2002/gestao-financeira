import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { getErpDataSource } from '@/lib/api/config'
import type { Cartao } from '@/lib/persistence/types'

export function useCartoesQuery() {
  const apiMode = getErpDataSource() === 'api'
  return useQuery({
    queryKey: ['cartoes'],
    enabled: apiMode,
    queryFn: () => apiClient.get<Cartao[]>('/api/v1/cartoes'),
  })
}