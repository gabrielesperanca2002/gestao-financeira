import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Input,
  KpiCard,
  Modal,
  Select,
  Skeleton,
  Spinner,
  TableShell,
  useToast,
} from '@/components/ui'
import {
  exampleAmountSchema,
  type ExampleAmountForm,
} from '@/lib/validators/example'

export function DevUiPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<string | null>(null)
  const { toast } = useToast()
  const exampleForm = useForm<ExampleAmountForm>({
    resolver: zodResolver(exampleAmountSchema),
    defaultValues: { label: '', valor: 0 },
  })

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold">Design System — sandbox</h1>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-secondary">Botoes</h2>
        <div className="flex flex-wrap gap-2">
          <Button>Primario</Button>
          <Button variant="secondary">Secundario</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Carregando</Button>
          <Button disabled>Desabilitado</Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Input label="Exemplo" placeholder="Digite algo" hint="Campo de teste" />
        <Select
          label="Select ativo"
          options={[
            { value: 'a', label: 'Opcao A' },
            { value: 'b', label: 'Opcao B' },
          ]}
        />
        <Select
          label="Select desabilitado"
          disabled
          options={[{ value: 'x', label: 'Bloqueado' }]}
        />
        <Card>
          <p className="text-sm text-ink-secondary">Card base do sistema</p>
        </Card>
      </section>

      <section className="flex flex-wrap items-center gap-4">
        <Spinner />
        <Button
          variant="secondary"
          onClick={() =>
            toast({
              title: 'Toast de teste',
              description: 'Desaparece apos 4 segundos.',
              variant: 'success',
            })
          }
        >
          Disparar toast
        </Button>
      </section>

      <section className="flex flex-wrap gap-2">
        <Badge>Neutral</Badge>
        <Badge variant="info">Info</Badge>
        <Badge variant="success">Sucesso</Badge>
        <Badge variant="warning">Estimativa</Badge>
        <Badge variant="danger">Perigo</Badge>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard label="Receita" showEstimativa />
        <Skeleton className="h-28 w-full" />
        <EmptyState
          title="Nada por aqui"
          description="Estado vazio padrao em portugues."
        />
        <ErrorState
          description="Falha simulada de carregamento."
          onRetry={() => toast({ title: 'Retentativa', variant: 'info' })}
        />
      </section>

      <section className="max-w-md space-y-3 rounded-lg border border-border p-4">
        <h2 className="text-sm font-medium text-ink-secondary">RHF + Zod</h2>
        <form
          className="space-y-3"
          onSubmit={exampleForm.handleSubmit(() =>
            toast({ title: 'Formulario valido', variant: 'success' }),
          )}
        >
          <Input label="Nome" {...exampleForm.register('label')} />
          <Input
            label="Valor"
            type="number"
            step="0.01"
            error={exampleForm.formState.errors.valor?.message}
            {...exampleForm.register('valor', { valueAsNumber: true })}
          />
          <Button type="submit">Validar</Button>
        </form>
      </section>

      <TableShell columns={['Coluna A', 'Coluna B', 'Valor']} />

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setModalOpen(true)}>Abrir modal</Button>
        <Button variant="danger" onClick={() => setConfirmOpen(true)}>
          Abrir confirmacao
        </Button>
      </div>
      <Modal
        open={modalOpen}
        title="Modal de exemplo"
        onClose={() => setModalOpen(false)}
        onConfirm={() => setModalOpen(false)}
      >
        Shell de modal sem logica de negocio.
      </Modal>
      <ConfirmModal
        open={confirmOpen}
        title="Confirmar acao destrutiva?"
        description="Cancelar deve fechar sem executar a acao."
        confirmLabel="Excluir"
        onClose={() => {
          setConfirmOpen(false)
          setConfirmAction(null)
        }}
        onConfirm={() => {
          setConfirmAction('confirmado')
          setConfirmOpen(false)
        }}
      />
      {confirmAction ? (
        <p className="text-sm text-danger">Acao confirmada: {confirmAction}</p>
      ) : null}
    </div>
  )
}