import type { CompraStatus } from '@/lib/persistence/types'

const allowed: Record<CompraStatus, CompraStatus[]> = {
  rascunho: ['comprada'],
  comprada: ['recebida'],
  recebida: ['em_estoque'],
  em_estoque: [],
}

export function canTransitionCompraStatus(
  from: CompraStatus,
  to: CompraStatus,
): boolean {
  return allowed[from].includes(to)
}

export function nextCompraStatus(current: CompraStatus): CompraStatus | null {
  return allowed[current][0] ?? null
}

export const compraStatusLabel: Record<CompraStatus, string> = {
  rascunho: 'Rascunho',
  comprada: 'Comprada',
  recebida: 'Recebida',
  em_estoque: 'Em estoque',
}