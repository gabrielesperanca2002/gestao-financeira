import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import type { CartaoListItem } from '@/features/cartoes/types'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  useToast,
} from '@/components/ui'
import { apiErrorMessage } from '@/lib/api/apiErrorMessage'
import { upsertCartao } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import type { Cartao } from '@/lib/persistence/types'
import { formatBrl } from '@/lib/format'

const cartaoSchema = z.object({
  titular: z.string().min(1, 'Titular obrigatorio'),
  instituicao: z.string().min(1, 'Instituicao obrigatoria'),
  tipo: z.enum(['pessoal', 'empresarial']),
  diaFechamento: z.number().int().min(1).max(31),
  diaVencimento: z.number().int().min(1).max(31),
})

type CartaoFormValues = z.infer<typeof cartaoSchema>

function toListItem(cartao: Cartao): CartaoListItem {
  return {
    id: cartao.id,
    titular: cartao.titular,
    instituicao: cartao.instituicao,
    tipo: cartao.tipo,
    fechamento: `Dia ${cartao.diaFechamento}`,
    vencimento: `Dia ${cartao.diaVencimento}`,
    status: cartao.status,
  }
}

export function CartoesPage() {
  const store = useErpStore()
  const { toast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Cartao | null>(null)
  const [saving, setSaving] = useState(false)

  const form = useForm<CartaoFormValues>({
    resolver: zodResolver(cartaoSchema),
    defaultValues: {
      titular: '',
      instituicao: '',
      tipo: 'empresarial',
      diaFechamento: 1,
      diaVencimento: 10,
    },
  })

  const cartoes = store.cartoes.map(toListItem)

  const openNew = () => {
    setEditing(null)
    form.reset({
      titular: '',
      instituicao: '',
      tipo: 'empresarial',
      diaFechamento: 1,
      diaVencimento: 10,
    })
    setModalOpen(true)
  }

  const openEdit = (cartao: Cartao) => {
    setEditing(cartao)
    form.reset({
      titular: cartao.titular,
      instituicao: cartao.instituicao,
      tipo: cartao.tipo,
      diaFechamento: cartao.diaFechamento,
      diaVencimento: cartao.diaVencimento,
    })
    setModalOpen(true)
  }

  const onSubmit = async (values: CartaoFormValues) => {
    setSaving(true)
    try {
      await upsertCartao({
        id: editing?.id,
        ...values,
        status: editing?.status ?? 'ativo',
      })
      toast({ title: 'Cartao salvo', variant: 'success' })
      setModalOpen(false)
    } catch (error) {
      toast({
        title: 'Nao foi possivel salvar o cartao',
        description: apiErrorMessage(error),
        variant: 'error',
      })
    } finally {
      setSaving(false)
    }
  }

  const toggleInativo = async (cartao: Cartao) => {
    const nextStatus = cartao.status === 'ativo' ? 'inativo' : 'ativo'
    try {
      await upsertCartao({
        ...cartao,
        status: nextStatus,
      })
      toast({
        title: nextStatus === 'inativo' ? 'Cartao inativado' : 'Cartao reativado',
        variant: 'success',
      })
    } catch (error) {
      toast({
        title: 'Nao foi possivel atualizar o cartao',
        description: apiErrorMessage(error),
        variant: 'error',
      })
    }
  }

  return (
    <>
      <ListPageLayout
        title="Cartoes"
        description="Cadastro de cartoes — fechamento e vencimento (D13)."
        actions={<Button onClick={openNew}>Novo cartao</Button>}
      >
        {cartoes.length === 0 ? (
          <EmptyState
            title="Nenhum cartao cadastrado"
            description="Adicione instituicoes para parcelar compras."
            action={<Button onClick={openNew}>Novo cartao</Button>}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {store.cartoes.map((cartao) => {
              const item = toListItem(cartao)
              return (
                <Card key={cartao.id} className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink-primary">{item.instituicao}</p>
                      <p className="text-sm text-ink-secondary">{item.titular}</p>
                    </div>
                    <CartaoBadges cartao={item} />
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-ink-secondary">
                    <div>
                      <dt>Fechamento</dt>
                      <dd className="font-medium text-ink-primary">{item.fechamento}</dd>
                    </div>
                    <div>
                      <dt>Vencimento</dt>
                      <dd className="font-medium text-ink-primary">{item.vencimento}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-sm text-ink-tertiary">
                    Compromissos pendentes:{' '}
                    <strong className="tabular-nums">
                      {formatBrl(
                        store.parcelas
                          .filter(
                            (p) => p.cartaoId === cartao.id && p.status === 'pendente',
                          )
                          .reduce((acc, p) => acc + p.valor, 0),
                      )}
                    </strong>
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Button variant="secondary" className="h-8" onClick={() => openEdit(cartao)}>
                      Editar
                    </Button>
                    <Button variant="ghost" className="h-8" onClick={() => toggleInativo(cartao)}>
                      {cartao.status === 'ativo' ? 'Inativar' : 'Reativar'}
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </ListPageLayout>

      <Modal
        open={modalOpen}
        title={editing ? 'Editar cartao' : 'Novo cartao'}
        onClose={() => setModalOpen(false)}
        confirmLabel={saving ? 'Salvando…' : 'Salvar'}
        confirmDisabled={saving}
        onConfirm={form.handleSubmit(onSubmit)}
      >
        <div className="space-y-4">
          <Input
            label="Instituicao"
            error={form.formState.errors.instituicao?.message}
            {...form.register('instituicao')}
          />
          <Input
            label="Titular"
            error={form.formState.errors.titular?.message}
            {...form.register('titular')}
          />
          <Select
            label="Tipo"
            options={[
              { value: 'empresarial', label: 'Empresarial' },
              { value: 'pessoal', label: 'Pessoal (adiantamento)' },
            ]}
            {...form.register('tipo')}
          />
          <DiaCartaoField
            label="Dia fechamento"
            name="diaFechamento"
            form={form}
          />
          <DiaCartaoField
            label="Dia vencimento"
            name="diaVencimento"
            form={form}
          />
        </div>
      </Modal>
    </>
  )
}

function CartaoBadges({ cartao }: { cartao: CartaoListItem }) {
  return (
    <div className="flex flex-col items-end gap-1">
      <Badge variant={cartao.status === 'ativo' ? 'success' : 'neutral'}>
        {cartao.status}
      </Badge>
      <Badge variant={cartao.tipo === 'pessoal' ? 'warning' : 'info'}>
        {cartao.tipo}
      </Badge>
    </div>
  )
}

function DiaCartaoField({
  label,
  name,
  form,
}: {
  label: string
  name: 'diaFechamento' | 'diaVencimento'
  form: ReturnType<typeof useForm<CartaoFormValues>>
}) {
  return (
    <Input
      label={label}
      type="number"
      min={1}
      max={31}
      error={form.formState.errors[name]?.message}
      {...form.register(name, { valueAsNumber: true })}
    />
  )
}