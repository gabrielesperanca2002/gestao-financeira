import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm } from 'react-hook-form'

import { Button, ErrorState, Input, Modal, Select, useToast } from '@/components/ui'
import { getSaldo } from '@/lib/domain/estoque'
import { confirmarVenda } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'
import { vendaFormSchema, type VendaFormValues } from '@/lib/validators/venda'

export type VendaFormModalProps = {
  open: boolean
  onClose: () => void
}

export function VendaFormModal({ open, onClose }: VendaFormModalProps) {
  const store = useErpStore()
  const { toast } = useToast()

  const form = useForm<VendaFormValues>({
    resolver: zodResolver(vendaFormSchema),
    defaultValues: {
      data: new Date().toISOString().slice(0, 10),
      canal: '',
      taxas: 0,
      itens: [{ produtoId: '', quantidade: 1, precoUnitario: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'itens',
  })

  const watched = form.watch()
  const totalPreview = watched.itens.reduce(
    (acc, item) => acc + (item.quantidade || 0) * (item.precoUnitario || 0),
    0,
  )
  const liquido = totalPreview - (watched.taxas || 0)

  const produtoOptions = [
    { value: '', label: 'Selecione...' },
    ...store.produtos
      .filter((p) => p.ativo)
      .map((p) => ({ value: p.id, label: p.nome })),
  ]

  const canalSugestoes = store.canaisVenda
    .filter((c) => c.ativo)
    .map((c) => c.nome)

  const onSubmit = form.handleSubmit(async (values) => {
    for (const item of values.itens) {
      const saldo = getSaldo(store.movimentacoesEstoque, item.produtoId)
      if (item.quantidade > saldo) {
        const produto = store.produtos.find((p) => p.id === item.produtoId)
        form.setError(`itens.${values.itens.indexOf(item)}.quantidade`, {
          message: `Estoque insuficiente (D7): saldo ${saldo}`,
        })
        toast({
          title: 'Venda bloqueada',
          description: `${produto?.nome ?? 'Produto'} — saldo ${saldo}, solicitado ${item.quantidade}`,
          variant: 'error',
        })
        return
      }
    }

    const result = await confirmarVenda({
      data: values.data,
      canal: values.canal,
      taxas: values.taxas,
      itens: values.itens,
    })

    if (!result.ok) {
      toast({
        title: 'Venda bloqueada',
        description: `Estoque insuficiente para o produto (saldo ${result.saldo})`,
        variant: 'error',
      })
      return
    }

    toast({ title: 'Venda confirmada', variant: 'success' })
    form.reset()
    onClose()
  })

  return (
    <Modal open={open} title="Registrar venda" onClose={onClose} size="lg">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Data"
            type="date"
            {...form.register('data')}
            error={form.formState.errors.data?.message}
          />
          <Input
            label="Canal"
            list="canais-venda-sugestao"
            {...form.register('canal')}
            error={form.formState.errors.canal?.message}
          />
          <datalist id="canais-venda-sugestao">
            {canalSugestoes.map((nome) => (
              <option key={nome} value={nome} />
            ))}
          </datalist>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink-primary">Itens</h3>
            <Button
              type="button"
              variant="secondary"
              className="h-8"
              onClick={() =>
                append({ produtoId: '', quantidade: 1, precoUnitario: 0 })
              }
            >
              + Item
            </Button>
          </div>
          {form.formState.errors.itens?.message ? (
            <ErrorState description={form.formState.errors.itens.message} />
          ) : null}
          {fields.map((field, index) => {
            const produtoId = watched.itens[index]?.produtoId
            const saldo = produtoId
              ? getSaldo(store.movimentacoesEstoque, produtoId)
              : null
            return (
              <div
                key={field.id}
                className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-4"
              >
                <Select
                  label="Produto"
                  options={produtoOptions}
                  value={watched.itens[index]?.produtoId ?? ''}
                  onChange={(e) =>
                    form.setValue(`itens.${index}.produtoId`, e.target.value)
                  }
                />
                <Input
                  label="Qtd"
                  type="number"
                  min={1}
                  {...form.register(`itens.${index}.quantidade`)}
                  error={form.formState.errors.itens?.[index]?.quantidade?.message}
                />
                <Input
                  label="Preco unit."
                  type="number"
                  step="0.01"
                  {...form.register(`itens.${index}.precoUnitario`)}
                />
                <div className="flex items-end gap-2">
                  {saldo != null ? (
                    <p className="flex-1 text-xs text-ink-secondary">
                      Saldo: {saldo}
                    </p>
                  ) : null}
                  {fields.length > 1 ? (
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-9"
                      onClick={() => remove(index)}
                    >
                      Remover
                    </Button>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>

        <Input
          label="Taxas (opcional)"
          type="number"
          step="0.01"
          {...form.register('taxas')}
        />

        <p className="text-sm text-ink-secondary">
          Total liquido: <strong>{formatBrl(liquido)}</strong>
        </p>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">Confirmar venda</Button>
        </div>
      </form>
    </Modal>
  )
}