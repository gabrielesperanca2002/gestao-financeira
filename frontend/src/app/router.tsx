import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AppShell } from '@/components/layout/AppShell'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { CartoesPage } from '@/features/cartoes/CartoesPage'
import { FaturasPage } from '@/features/cartoes/FaturasPage'
import { ParcelasPage } from '@/features/cartoes/ParcelasPage'
import { CanaisVendaPage } from '@/features/configuracoes/CanaisVendaPage'
import { ContasCompraPage } from '@/features/configuracoes/ContasCompraPage'
import { DevUiPage } from '@/features/dev/DevUiPage'
import { NotFoundPage } from '@/features/errors/NotFoundPage'
import { AuditoriaPage } from '@/features/financeiro/AuditoriaPage'
import { ConciliacaoPage } from '@/features/financeiro/ConciliacaoPage'
import { ContasPagarPage } from '@/features/financeiro/ContasPagarPage'
import { ContasReceberPage } from '@/features/financeiro/ContasReceberPage'
import { DespesasPage } from '@/features/financeiro/DespesasPage'
import { FluxoCaixaPage } from '@/features/financeiro/FluxoCaixaPage'
import { ReembolsosPage } from '@/features/financeiro/ReembolsosPage'
import { RentabilidadePage } from '@/features/analise/RentabilidadePage'
import { ComprasPage } from '@/features/operacao/ComprasPage'
import { EstoquePage } from '@/features/operacao/EstoquePage'
import { ProdutoDetalhePage } from '@/features/operacao/ProdutoDetalhePage'
import { ProdutosPage } from '@/features/operacao/ProdutosPage'
import { EmprestimosPage } from '@/features/financeiro/EmprestimosPage'
import { VendasPage } from '@/features/operacao/VendasPage'

export const appRouteChildren = [
  { index: true, element: <Navigate to="/financeiro/dashboard" replace /> },
  { path: 'financeiro/dashboard', element: <DashboardPage /> },
  { path: 'financeiro/fluxo-de-caixa', element: <FluxoCaixaPage /> },
  { path: 'financeiro/despesas', element: <DespesasPage /> },
  { path: 'financeiro/auditoria', element: <AuditoriaPage /> },
  { path: 'financeiro/conciliacao', element: <ConciliacaoPage /> },
  { path: 'financeiro/contas-a-pagar', element: <ContasPagarPage /> },
  { path: 'financeiro/contas-a-receber', element: <ContasReceberPage /> },
  { path: 'financeiro/reembolsos', element: <ReembolsosPage /> },
  { path: 'financeiro/emprestimos', element: <EmprestimosPage /> },
  { path: 'cartoes', element: <CartoesPage /> },
  { path: 'cartoes/faturas', element: <FaturasPage /> },
  { path: 'cartoes/parcelas', element: <ParcelasPage /> },
  { path: 'operacao/compras', element: <ComprasPage /> },
  { path: 'operacao/estoque', element: <EstoquePage /> },
  { path: 'operacao/produtos', element: <ProdutosPage /> },
  { path: 'operacao/produtos/:id', element: <ProdutoDetalhePage /> },
  { path: 'operacao/vendas', element: <VendasPage /> },
  { path: 'analise/rentabilidade', element: <RentabilidadePage /> },
  { path: 'configuracoes/contas-de-compra', element: <ContasCompraPage /> },
  { path: 'configuracoes/canais-de-venda', element: <CanaisVendaPage /> },
  { path: 'dev/ui', element: <DevUiPage /> },
  { path: '*', element: <NotFoundPage /> },
]

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [...appRouteChildren],
  },
])