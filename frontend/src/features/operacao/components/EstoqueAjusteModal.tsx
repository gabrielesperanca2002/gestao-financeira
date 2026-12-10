import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { Button, Input, Modal, Select, useToast } from '@/components/ui'
import { getSaldo } from '@/lib/domain/estoque'
import { registrarAjusteEstoque } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import {
  estoqueAjusteSchema,
  type EstoqueAjusteFormValues,
} from '@/lib/validators/estoqueAjuste'

export type EstoqueAjusteModalProps = {
  open: boolean
  onClose: () => void
  produtoIdInicial?: string
}

const tipoOptions = [
  { value: 'entrada_ajuste', label: 'Entrada (ajuste)' },
  { value: 'saida_ajuste', label: 'Saida (ajuste)' },
  { value: 'perda', label: 'Perda' },
]

export function EstoqueAjusteModal({
  open,
  onClose,
  produtoIdInicial,
}: EstoqueAjusteModalProps) {
  const store = useErpStore()
  const { toast } = useToast()

  const form = useForm<EstoqueAjusteFormValues>({
    resolver: zodResolver(estoqueAjusteSchema),
    defaultValues: {
      produtoId: produtoIdInicial ?? '',
      tipo: 'entrada_ajuste',
      quantidade: 1,
      data: new Date().toISOString().slice(0, 10),
      observacao: '',
    },
  })

  const produtoId = form.watch('produtoId')
  const tipo = form.watch('tipo')
  const saldoAtual = produtoId
    ? getSaldo(store.movimentacoesEstoque, produtoId)
    : 0

  useEffect(() => {
    if (produtoIdInicial) {
      form.setValue('produtoId', produtoIdInicial)
    }
  }, [produtoIdInicial, form])

  useEffect(() => {
    form.setValue('saldoAtual', saldoAtual)
  }, [saldoAtual, form])

  const produtoOptions = [
    { value: '', label: 'Selecione...' },
    ...store.produtos.map((p) => ({ value: p.id, label: p.nome })),
  ]

  const onSubmit = form.handleSubmit(async (values) => {
    const parsed = estoqueAjusteSchema.safeParse({
      ...values,
      saldoAtual,
    })
    if (!parsed.success) return

    const result = await registrarAjusteEstoque({
      produtoId: parsed.data.produtoId,
      tipo: parsed.data.tipo,
      quantidade: parsed.data.quantidade,
      data: parsed.data.data,
      observacao: parsed.data.observacao,
    })

    if (!result.ok) {
      toast({
        title: 'Ajuste nao aplicado',
        description: `Saldo insuficiente (${result.saldo} un.)`,
        variant: 'error',
      })
      return
    }

    toast({ title: 'Ajuste registrado', variant: 'success' })
    form.reset({
      produtoId: parsed.data.produtoId,
      tipo: 'entrada_ajuste',
      quantidade: 1,
      data: parsed.data.data,
      observacao: '',
    })
    onClose()
  })

  return (
    <Modal open={open} title="Ajuste de estoque" onClose={onClose}>
      <form className="space-y-4" onSubmit={onSubmit}>
        <Select
          label="Produto"
          options={produtoOptions}
          value={produtoId}
          onChange={(e) => form.setValue('produtoId', e.target.value)}
        />
        {produtoId ? (
          <p className="text-sm text-ink-secondary">
            Saldo atual: <strong>{saldoAtual}</strong> un.
          </p>
        ) : null}
        <Select
          label="Tipo"
          hidePlaceholder
          options={tipoOptions}
          value={tipo}
          onChange={(e) =>
            form.setValue('tipo', e.target.value as EstoqueAjusteFormValues['tipo'])
          }
        />
        <Input
          label="Quantidade"
          type="number"
          min={1}
          {...form.register('quantidade')}
          error={form.formState.errors.quantidade?.message}
        />
        <Input
          label="Data"
          type="date"
          {...form.register('data')}
          error={form.formState.errors.data?.message}
        />
        <Input
          label="Observacao (opcional)"
          {...form.register('observacao')}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">Registrar ajuste</Button>
        </div>
      </form>
    </Modal>
  )
}