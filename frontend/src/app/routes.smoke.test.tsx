import { render, screen } from '@testing-library/react'
import { beforeEach } from 'vitest'

import { resetErpStore } from '@/lib/persistence/erpStore'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { AppProviders } from '@/app/providers'
import { appRouteChildren } from '@/app/router'
import { AppShell } from '@/components/layout/AppShell'

const smokeRoutes: { path: string; heading: RegExp }[] = [
  { path: '/financeiro/dashboard', heading: /dashboard financeiro/i },
  { path: '/financeiro/fluxo-de-caixa', heading: /fluxo de caixa/i },
  { path: '/financeiro/despesas', heading: /despesas operacionais/i },
  { path: '/financeiro/auditoria', heading: /^auditoria$/i },
  { path: '/financeiro/conciliacao', heading: /conciliacao bancaria/i },
  { path: '/financeiro/contas-a-pagar', heading: /contas a pagar/i },
  { path: '/cartoes', heading: /^cartoes$/i },
  { path: '/cartoes/faturas', heading: /faturas do mes/i },
  { path: '/operacao/compras', heading: /^compras$/i },
  { path: '/operacao/produtos', heading: /^produtos$/i },
  { path: '/financeiro/emprestimos', heading: /empréstimos consigo mesmo/i },
  { path: '/operacao/estoque', heading: /^estoque$/i },
  { path: '/operacao/vendas', heading: /^vendas$/i },
  { path: '/analise/rentabilidade', heading: /rentabilidade/i },
  { path: '/configuracoes/canais-de-venda', heading: /canais de venda/i },
]

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <AppShell />,
        children: [...appRouteChildren],
      },
    ],
    { initialEntries: [path] },
  )

  return render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

describe('smoke rotas principais', () => {
  beforeEach(() => {
    localStorage.clear()
    resetErpStore()
  })
  it.each(smokeRoutes)('$path exibe titulo da pagina', ({ path, heading }) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  })
})