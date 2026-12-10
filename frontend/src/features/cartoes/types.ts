export type { CartaoTipo } from '@/lib/persistence/types'

export type CartaoListItem = {
  id: string
  titular: string
  instituicao: string
  tipo: import('@/lib/persistence/types').CartaoTipo
  fechamento: string
  vencimento: string
  status: 'ativo' | 'inativo'
}

export type FaturaResumo = {
  id: string
  competencia: string
  cartao: string
  total: number
  status: 'aberta' | 'fechada' | 'paga'
}

export type ParcelaRow = {
  id: string
  compra: string
  produto: string
  parcela: string
  valor: number
  competencia: string
  status: 'pendente' | 'paga'
}