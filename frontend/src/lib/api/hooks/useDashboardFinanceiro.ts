import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { getErpDataSource } from '@/lib/api/config'
import { erpQueryKeys } from '@/lib/api/queryClient'

export type DashboardFinanceiroResponse = {
  competencia: {
    competencia: string
    receita: number
    despesas: number
  }[]
  caixa: {
    entradas: number
    saidas: number
    saldo: number
  }
  estoqueCustoInformativo: number
}

export function competenciaMonthBounds(competencia: string): { de: string; ate: string } {
  const [y, m] = competencia.split('-').map(Number)
  const year = y ?? 2000
  const month = m ?? 1
  const lastDay = new Date(year, month, 0).getDate()
  const mm = String(month).padStart(2, '0')
  return {
    de: `${year}-${mm}-01`,
    ate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  }
}

export function useDashboardFinanceiro(competencia: string) {
  const apiMode = getErpDataSource() === 'api'
  const { de, ate } = competenciaMonthBounds(competencia)

  return useQuery({
    queryKey: [...erpQueryKeys.snapshot, 'dashboard', de, ate],
    enabled: apiMode,
    queryFn: () =>
      apiClient.get<DashboardFinanceiroResponse>(
        `/api/v1/dashboard/financeiro?de=${de}&ate=${ate}`,
      ),
  })
}