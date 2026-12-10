import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Input,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { formatBrl } from '@/lib/format'
import { cancelarDespesa, saveDespesaFromForm } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import type { DespesaOperacional } from '@/lib/persistence/types'
import {
  despesaFormSchema,
  type DespesaFormValues,
} from '@/lib/validators/despesa'

const statusBadge = (status: DespesaOperacional['status']) => {
  if (status === 'paga') return 'success' as const
  if (status === 'cancelada') return 'neutral' as const
  return 'warning' as const
}

export function DespesasPage() {
  const store = useErpStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<DespesaOperacional | null>(null)
  const [cancelTarget, setCancelTarget] = useState<DespesaOperacional | null>(null)
  const [filtroStatus, setFiltroStatus] = useState<
    'ativas' | 'todas' | 'cancelada'
  >('ativas')

  const form = useForm<DespesaFormValues>({
    resolver: zodResolver(despesaFormSchema),
    defaultValues: {
      descricao: '',
      categoria: 'Geral',
      valor: 1,
      dataCompetencia: new Date().toISOString().slice(0, 10),
      status: 'pendente',
      dataPagamento: '',
      observacao: '',
    },
  })

  const rows = useMemo(() => {
    return store.despesasOperacionais.filter((d) => {
      if (filtroStatus === 'todas') return true
      if (filtroStatus === 'cancelada') return d.status === 'cancelada'
      return d.status !== 'cancelada'
    })
  }, [store.despesasOperacionais, filtroStatus])

  const openNew = () => {
    setEditing(null)
    form.reset({
      descricao: '',
      categoria: 'Geral',
      valor: 1,
      dataCompetencia: new Date().toISOString().slice(0, 10),
      status: 'pendente',
      dataPagamento: '',
      observacao: '',
    })
    setModalOpen(true)
  }

  const openEdit = (desp: DespesaOperacional) => {
    setEditing(desp)
    form.reset({
      descricao: desp.descricao,
      categoria: desp.categoria,
      valor: desp.valor,
      dataCompetencia: desp.dataCompetencia,
      status: desp.status,
      dataPagamento: desp.dataPagamento ?? '',
      observacao: desp.observacao ?? '',
    })
    setModalOpen(true)
  }

  const onSubmit = (values: DespesaFormValues) => {
    saveDespesaFromForm({
      id: editing?.id,
      descricao: values.descricao,
      categoria: values.categoria,
      valor: values.valor,
      dataCompetencia: values.dataCompetencia,
      status: values.status,
      dataPagamento:
        values.status === 'paga' ? values.dataPagamento : undefined,
      observacao: values.observacao,
    })
    setModalOpen(false)
  }

  return (
    <>
      <ListPageLayout
        scrollX
        title="Despesas operacionais"
        description="Gastos fora do CMV (compras de mercadoria ficam em Operacao). Competencia e caixa sao visoes distintas."
        actions={<Button onClick={openNew}>Nova despesa</Button>}
        toolbar={
          <Select
            className="w-44"
            label="Exibir"
            value={filtroStatus}
            onChange={(e) =>
              setFiltroStatus(e.target.value as typeof filtroStatus)
            }
            options={[
              { value: 'ativas', label: 'Ativas' },
              { value: 'cancelada', label: 'Canceladas' },
              { value: 'todas', label: 'Todas' },
            ]}
            hidePlaceholder
          />
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            title="Nenhuma despesa"
            description="Registre aluguel, SaaS, fretes administrativos e outros custos fora do estoque."
            action={<Button onClick={openNew}>Nova despesa</Button>}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-subtle">
                <TableHead>Descricao</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Competencia</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.descricao}</TableCell>
                  <TableCell>{d.categoria}</TableCell>
                  <TableCell>{d.dataCompetencia}</TableCell>
                  <TableCell>{d.dataPagamento ?? '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatBrl(d.valor)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusBadge(d.status)}>{d.status}</Badge>
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    {d.status !== 'cancelada' ? (
                      <>
                        <Button
                          variant="ghost"
                          className="h-8"
                          onClick={() => openEdit(d)}
                        >
                          Editar
                        </Button>
                        <Button
                          variant="ghost"
                          className="h-8 text-danger"
                          onClick={() => setCancelTarget(d)}
                        >
                          Cancelar
                        </Button>
                      </>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ListPageLayout>

      <Modal
        open={modalOpen}
        title={editing ? 'Editar despesa' : 'Nova despesa'}
        onClose={() => setModalOpen(false)}
        confirmLabel="Salvar"
        onConfirm={form.handleSubmit(onSubmit)}
      >
        <div className="space-y-4">
          <Input
            label="Descricao"
            error={form.formState.errors.descricao?.message}
            {...form.register('descricao')}
          />
          <Input
            label="Categoria"
            error={form.formState.errors.categoria?.message}
            {...form.register('categoria')}
          />
          <Input
            label="Valor"
            type="number"
            step="0.01"
            error={form.formState.errors.valor?.message}
            {...form.register('valor', { valueAsNumber: true })}
          />
          <Input
            label="Data competencia"
            type="date"
            error={form.formState.errors.dataCompetencia?.message}
            {...form.register('dataCompetencia')}
          />
          <Select
            label="Status"
            error={form.formState.errors.status?.message}
            value={form.watch('status')}
            onChange={(e) =>
              form.setValue('status', e.target.value as DespesaFormValues['status'])
            }
            options={[
              { value: 'pendente', label: 'Pendente' },
              { value: 'paga', label: 'Paga' },
              { value: 'cancelada', label: 'Cancelada' },
            ]}
            hidePlaceholder
          />
          <Input
            label="Data pagamento"
            type="date"
            error={form.formState.errors.dataPagamento?.message}
            {...form.register('dataPagamento')}
          />
          <Input
            label="Observacao"
            error={form.formState.errors.observacao?.message}
            {...form.register('observacao')}
          />
        </div>
      </Modal>

      <ConfirmModal
        open={cancelTarget != null}
        title="Cancelar despesa?"
        description="Canceladas nao entram em competencia nem em caixa."
        confirmLabel="Cancelar despesa"
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) cancelarDespesa(cancelTarget.id)
          setCancelTarget(null)
        }}
      />
    </>
  )
}