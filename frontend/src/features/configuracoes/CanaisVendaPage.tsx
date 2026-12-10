import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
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
import { deleteCanalVenda, upsertCanalVenda } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import type { CanalVenda } from '@/lib/persistence/types'

const SUGESTOES_CANAIS = [
  'Mercado Livre',
  'Amazon',
  'Shopee',
  'Instagram',
  'Venda direta',
]

const canalSchema = z.object({
  nome: z.string().min(1, 'Nome obrigatorio'),
})

type CanalFormValues = z.infer<typeof canalSchema>

export function CanaisVendaPage() {
  const store = useErpStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CanalVenda | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CanalVenda | null>(null)

  const form = useForm<CanalFormValues>({
    resolver: zodResolver(canalSchema),
    defaultValues: { nome: '' },
  })

  const canais = store.canaisVenda.filter((c) => c.ativo)
  const nomesExistentes = new Set(canais.map((c) => c.nome.toLowerCase()))
  const sugestoesPendentes = SUGESTOES_CANAIS.filter(
    (nome) => !nomesExistentes.has(nome.toLowerCase()),
  )

  const openNew = (nomeInicial = '') => {
    setEditing(null)
    form.reset({ nome: nomeInicial })
    setModalOpen(true)
  }

  const openEdit = (canal: CanalVenda) => {
    setEditing(canal)
    form.reset({ nome: canal.nome })
    setModalOpen(true)
  }

  const onSubmit = (values: CanalFormValues) => {
    upsertCanalVenda({
      id: editing?.id,
      nome: values.nome.trim(),
      ativo: true,
    })
    setModalOpen(false)
  }

  return (
    <>
      <ListPageLayout
        title="Canais de venda"
        description="Lista editavel (D4/D3.4): texto livre na venda futura; sem integracao ML."
        actions={<Button onClick={() => openNew()}>Novo canal</Button>}
      >
        {sugestoesPendentes.length > 0 ? (
          <div className="mb-4 flex flex-wrap gap-2">
            <span className="text-xs text-ink-secondary">Sugestoes:</span>
            {sugestoesPendentes.map((nome) => (
              <Button
                key={nome}
                type="button"
                variant="secondary"
                className="h-7 text-xs"
                onClick={() => {
                  upsertCanalVenda({ nome, ativo: true })
                }}
              >
                + {nome}
              </Button>
            ))}
          </div>
        ) : null}

        {canais.length === 0 ? (
          <EmptyState
            title="Nenhum canal cadastrado"
            description="Adicione canais manualmente ou use as sugestoes acima."
            action={<Button onClick={() => openNew()}>Novo canal</Button>}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-subtle">
                <TableHead>Canal</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {canais.map((canal) => (
                <TableRow key={canal.id}>
                  <TableCell>{canal.nome}</TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Button variant="ghost" className="h-8" onClick={() => openEdit(canal)}>
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      className="h-8 text-danger"
                      onClick={() => setDeleteTarget(canal)}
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
        title={editing ? 'Editar canal' : 'Novo canal'}
        onClose={() => setModalOpen(false)}
        confirmLabel="Salvar"
        onConfirm={form.handleSubmit(onSubmit)}
      >
        <Input
          label="Nome do canal"
          hint="Texto livre — ex.: loja fisica, WhatsApp"
          error={form.formState.errors.nome?.message}
          {...form.register('nome')}
        />
      </Modal>

      <ConfirmModal
        open={deleteTarget != null}
        title="Excluir canal?"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteCanalVenda(deleteTarget.id)
          setDeleteTarget(null)
        }}
      />
    </>
  )
}