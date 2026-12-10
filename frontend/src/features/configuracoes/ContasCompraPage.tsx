import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Input,
  Modal,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import {
  deleteContaCompra,
  upsertContaCompra,
} from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import type { ContaCompra } from '@/lib/persistence/types'

const contaSchema = z.object({
  nome: z.string().min(1, 'Nome obrigatorio'),
  emprestimoConsigoMesmo: z.boolean(),
})

type ContaFormValues = z.infer<typeof contaSchema>

export function ContasCompraPage() {
  const store = useErpStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ContaCompra | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ContaCompra | null>(null)

  const form = useForm<ContaFormValues>({
    resolver: zodResolver(contaSchema),
    defaultValues: { nome: '', emprestimoConsigoMesmo: false },
  })

  const openNew = () => {
    setEditing(null)
    form.reset({ nome: '', emprestimoConsigoMesmo: false })
    setModalOpen(true)
  }

  const openEdit = (conta: ContaCompra) => {
    setEditing(conta)
    form.reset({
      nome: conta.nome,
      emprestimoConsigoMesmo: conta.emprestimoConsigoMesmo,
    })
    setModalOpen(true)
  }

  const onSubmit = (values: ContaFormValues) => {
    upsertContaCompra({
      id: editing?.id,
      nome: values.nome,
      emprestimoConsigoMesmo: values.emprestimoConsigoMesmo,
      ativo: editing?.ativo ?? true,
    })
    setModalOpen(false)
  }

  const contas = store.contasCompra.filter((c) => c.ativo)

  return (
    <>
      <ListPageLayout
        title="Contas de compra"
        description="Contas usadas em compras. D3: marque empréstimo consigo mesmo quando precisar devolver ao pool principal."
        actions={<Button onClick={openNew}>Nova conta</Button>}
      >
        {contas.length === 0 ? (
          <EmptyState
            title="Nenhuma conta configurada"
            description="Cadastre contas para classificar pagamentos e empréstimos."
            action={<Button onClick={openNew}>Nova conta</Button>}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-subtle">
                <TableHead>Nome</TableHead>
                <TableHead>Empréstimo consigo mesmo</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {contas.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell>{conta.nome}</TableCell>
                  <TableCell>
                    {conta.emprestimoConsigoMesmo ? (
                      <Badge variant="warning">Sim — devolver</Badge>
                    ) : (
                      <Badge variant="neutral">Nao</Badge>
                    )}
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Button variant="ghost" className="h-8" onClick={() => openEdit(conta)}>
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      className="h-8 text-danger"
                      onClick={() => setDeleteTarget(conta)}
                    >
                      Excluir
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ListPageLayout>

      <Modal
        open={modalOpen}
        title={editing ? 'Editar conta' : 'Nova conta'}
        onClose={() => setModalOpen(false)}
        confirmLabel="Salvar"
        onConfirm={form.handleSubmit(onSubmit)}
      >
        <div className="space-y-4">
          <Input
            label="Nome"
            error={form.formState.errors.nome?.message}
            {...form.register('nome')}
          />
          <label className="flex items-center gap-2 text-sm text-ink-secondary">
            <input type="checkbox" {...form.register('emprestimoConsigoMesmo')} />
            Empréstimo consigo mesmo (compra por outra conta — devolver valor)
          </label>
        </div>
      </Modal>

      <ConfirmModal
        open={deleteTarget != null}
        title="Excluir conta?"
        description="Compras que referenciam esta conta mantem o historico; novos lancamentos nao poderao usa-la."
        confirmLabel="Excluir"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteContaCompra(deleteTarget.id)
          setDeleteTarget(null)
        }}
      />
    </>
  )
}