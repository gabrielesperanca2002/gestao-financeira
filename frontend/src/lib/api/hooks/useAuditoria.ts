import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { getErpDataSource } from '@/lib/api/config'
import { erpQueryKeys } from '@/lib/api/queryClient'
import { useErpStore } from '@/lib/persistence/useErpStore'
import type { AuditoriaEntrada } from '@/lib/persistence/types'

export type AuditoriaFiltros = {
  entidade: string
  acao: string
  competencia: string
}

function competenciaRange(competencia: string): { de: string; ate: string } {
  const [y, m] = competencia.split('-').map(Number)
  const lastDay = new Date(y, m, 0).getDate()
  const mm = String(m).padStart(2, '0')
  return {
    de: `${y}-${mm}-01T00:00:00.000Z`,
    ate: `${y}-${mm}-${String(lastDay).padStart(2, '0')}T23:59:59.999Z`,
  }
}

function filterRows(
  rows: AuditoriaEntrada[],
  filtros: AuditoriaFiltros,
): AuditoriaEntrada[] {
  return rows
    .filter((a) => {
      if (filtros.entidade !== 'todas' && a.entidade !== filtros.entidade) {
        return false
      }
      if (filtros.acao !== 'todas' && a.acao !== filtros.acao) return false
      if (a.quando.slice(0, 7) !== filtros.competencia) return false
      return true
    })
    .sort((a, b) => b.quando.localeCompare(a.quando))
}

export function useAuditoria(filtros: AuditoriaFiltros): AuditoriaEntrada[] {
  const apiMode = getErpDataSource() === 'api'
  const store = useErpStore()
  const { entidade, acao, competencia } = filtros
  const { de, ate } = competenciaRange(competencia)

  const { data } = useQuery({
    queryKey: erpQueryKeys.auditoria({
      entidade,
      competencia,
    }),
    enabled: apiMode,
    queryFn: async () => {
      const params = new URLSearchParams()
      if (entidade !== 'todas') {
        params.set('entidade', entidade)
      }
      params.set('de', de)
      params.set('ate', ate)
      const res = await apiClient.get<{ items: AuditoriaEntrada[] }>(
        `/api/v1/auditoria?${params.toString()}`,
      )
      return res.items
    },
  })

  return useMemo(() => {
    const localFiltros = { entidade, acao, competencia }
    if (apiMode) {
      return filterRows(data ?? [], localFiltros)
    }
    return filterRows(store.auditoria, localFiltros)
  }, [apiMode, data, store.auditoria, entidade, acao, competencia])
}