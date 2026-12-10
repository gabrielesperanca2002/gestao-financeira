import type { NavGroup, NavItem } from '@/types/navigation'

export const navigationGroups: NavGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    items: [{ label: 'Dashboard', path: '/financeiro/dashboard' }],
  },
  {
    id: 'operacao',
    label: 'Operacao',
    items: [
      { label: 'Compras', path: '/operacao/compras' },
      { label: 'Estoque', path: '/operacao/estoque' },
      { label: 'Produtos', path: '/operacao/produtos' },
      { label: 'Vendas', path: '/operacao/vendas' },
    ],
  },
  {
    id: 'financeiro',
    label: 'Financeiro',
    items: [
      { label: 'Fluxo de caixa', path: '/financeiro/fluxo-de-caixa' },
      { label: 'Despesas', path: '/financeiro/despesas' },
      { label: 'Conciliacao', path: '/financeiro/conciliacao' },
      { label: 'Auditoria', path: '/financeiro/auditoria' },
      { label: 'Contas a pagar', path: '/financeiro/contas-a-pagar' },
      { label: 'Contas a receber', path: '/financeiro/contas-a-receber' },
      { label: 'Reembolsos', path: '/financeiro/reembolsos' },
      { label: 'Empréstimos (D3)', path: '/financeiro/emprestimos' },
    ],
  },
  {
    id: 'cartoes',
    label: 'Cartoes',
    items: [
      { label: 'Cartoes', path: '/cartoes' },
      { label: 'Faturas', path: '/cartoes/faturas' },
      { label: 'Parcelas', path: '/cartoes/parcelas' },
    ],
  },
  {
    id: 'analise',
    label: 'Analise',
    items: [{ label: 'Rentabilidade', path: '/analise/rentabilidade' }],
  },
  {
    id: 'configuracoes',
    label: 'Configuracoes',
    items: [
      { label: 'Contas de compra', path: '/configuracoes/contas-de-compra' },
      { label: 'Canais de venda', path: '/configuracoes/canais-de-venda' },
    ],
  },
]

export function findNavItemByPath(
  pathname: string,
): { group: NavGroup; item: NavItem } | undefined {
  for (const group of navigationGroups) {
    const item = group.items.find((entry) => entry.path === pathname)
    if (item) {
      return { group, item }
    }
  }
  return undefined
}