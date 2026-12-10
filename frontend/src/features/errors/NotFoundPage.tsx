import { Link } from 'react-router-dom'

import { Button, EmptyState, PageHeader } from '@/components/ui'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Pagina nao encontrada" />
      <EmptyState
        title="Rota inexistente"
        description="O endereco digitado nao corresponde a nenhuma area do ERP nesta fase."
        action={
          <Link to="/financeiro/dashboard">
            <Button variant="secondary">Voltar ao dashboard</Button>
          </Link>
        }
      />
    </>
  )
}