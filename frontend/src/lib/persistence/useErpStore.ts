import { useQuery } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

import { apiClient } from '@/lib/api/client'
import { getErpDataSource } from '@/lib/api/config'
import { erpQueryKeys } from '@/lib/api/queryClient'
import {
  getErpStoreSnapshot,
  subscribeErpStore,
} from '@/lib/persistence/erpStore'
import { emptyStore } from '@/lib/persistence/storage'
import type { ErpStoreSnapshot } from '@/lib/persistence/types'

export function useErpStore(): ErpStoreSnapshot {
  const apiMode = getErpDataSource() === 'api'

  const localSnapshot = useSyncExternalStore(
    subscribeErpStore,
    getErpStoreSnapshot,
    getErpStoreSnapshot,
  )

  const { data: apiSnapshot } = useQuery({
    queryKey: erpQueryKeys.snapshot,
    enabled: apiMode,
    queryFn: () => apiClient.get<ErpStoreSnapshot>('/api/v1/store/snapshot'),
  })

  if (apiMode) {
    return apiSnapshot ?? emptyStore()
  }
  return localSnapshot
}

export function useErpStoreHydrating(): boolean {
  const apiMode = getErpDataSource() === 'api'
  const { isPending } = useQuery({
    queryKey: erpQueryKeys.snapshot,
    enabled: apiMode,
    queryFn: () => apiClient.get<ErpStoreSnapshot>('/api/v1/store/snapshot'),
  })
  return apiMode && isPending
}