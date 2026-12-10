export type { CompraStatus } from '@/lib/persistence/types'

export type CompraListItem = {
  id: string
  data: string
  fornecedor: string
  produtoLote: string
  quantidade: number
  total: number
  pagamento: string
  status: import('@/lib/persistence/types').CompraStatus
}