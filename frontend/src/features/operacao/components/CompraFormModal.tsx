import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useFieldArray, useForm, type Resolver } from 'react-hook-form'

import { Button, Input, Modal, Select, useToast } from '@/components/ui'
import { apiErrorMessage } from '@/lib/api/apiErrorMessage'
import { splitAmountBrl } from '@/lib/domain/parcelas'
import { saveCompraFromForm } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { cn } from '@/lib/cn'
import { formatBrl } from '@/lib/format'
import {
  compraFormSchema,
  compraTotalFromForm,
  type CompraFormValues,
} from '@/lib/validators/compra'

export type CompraFormModalProps = {
  open: boolean
  onClose: () => void
}

const pagamentoOptions = [
  { value: 'pix', label: 'PIX' },
  { value: 'cartao', label: 'Cartao corporativo' },
  { value: 'boleto', label: 'Boleto' },
  { value: 'conta', label: 'Conta de compra' },
]

export function CompraFormModal({ open, onClose }: CompraFormModalProps) {
  const store = useErpStore()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)

  const form = useForm<CompraFormValues>({
    resolver: zodResolver(compraFormSchema) as Resolver<CompraFormValues>,
    defaultValues: {
      fornecedor: '',
      data: new Date().toISOString().slice(0, 10),
      produto: '',
      quantidade: 1,
      valorUnitario: 0,
      lucroInformado: undefined,
      localRevenda: '',
      pagamentoPessoal: false,
      custosExtras: [],
      formaPagamento: 'cartao',
      cartaoId: '',
      contaCompraId: '',
      numeroParcelas: 1,
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'custosExtras',
  })

  const watched = form.watch()
  const totalPreview = useMemo(
    () => compraTotalFromForm({ ...watched, custosExtras: watched.custosExtras ?? [] }),
    [watched],
  )

  const parcelasPreview = useMemo(() => {
    const n = watched.numeroParcelas || 1
    if (totalPreview <= 0 || n < 1) return []
    try {
      return splitAmountBrl(totalPreview, n)
    } catch {
      return []
    }
  }, [totalPreview, watched.numeroParcelas])

  const parcelaSelectOptions = useMemo(() => {
    if (parcelasPreview.length === 0) {
      return [{ value: '', label: 'Sem parcelas' }]
    }
    return [
      { value: '', label: `Total ${formatBrl(totalPreview)} — ver parcela` },
      ...parcelasPreview.map((valor, index) => ({
        value: String(index),
        label: `Parcela ${index + 1}/${parcelasPreview.length}: ${formatBrl(valor)}`,
      })),
    ]
  }, [parcelasPreview, totalPreview])

  const cartoesAtivos = store.cartoes.filter((c) => c.status === 'ativo')
  const contasAtivas = store.contasCompra.filter((c) => c.ativo)

  const cartaoOptions = [
    { value: '', label: 'Selecione...' },
    ...cartoesAtivos.map((c) => ({
      value: c.id,
      label: `${c.instituicao} (${c.tipo === 'pessoal' ? 'Pessoal' : 'Empresarial'})`,
    })),
  ]

  const contaOptions = [
    { value: '', label: 'Selecione...' },
    ...contasAtivas.map((c) => ({
      value: c.id,
      label: c.emprestimoConsigoMesmo
        ? `${c.nome} — empréstimo consigo mesmo`
        : c.nome,
    })),
  ]

  const handleClose = () => {
    form.reset()
    onClose()
  }

  const onSubmit = async (values: CompraFormValues) => {
    if (saving) return
    const totalCalculado = compraTotalFromForm(values)
    setSaving(true)
    try {
      await saveCompraFromForm({
        fornecedor: values.fornecedor,
        data: values.data,
        produtoNome: values.produto,
        quantidade: values.quantidade,
        valorUnitario: values.valorUnitario,
        lucroInformado: values.lucroInformado,
        localRevenda: values.localRevenda?.trim() || undefined,
        custosExtras: values.custosExtras,
        formaPagamento: values.formaPagamento,
        cartaoId: values.cartaoId || undefined,
        contaCompraId: values.contaCompraId || undefined,
        numeroParcelas:
          values.formaPagamento === 'cartao' ? values.numeroParcelas : 1,
        pagamentoPessoal: values.pagamentoPessoal ?? false,
        totalCalculado,
      })
      toast({ title: 'Compra salva', variant: 'success' })
      handleClose()
    } catch (error) {
      toast({
        title: 'Nao foi possivel salvar a compra',
        description: apiErrorMessage(error),
        variant: 'error',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      title="Nova compra"
      size="lg"
      onClose={handleClose}
      cancelLabel="Cancelar"
      confirmLabel={saving ? 'Salvando…' : 'Salvar compra'}
      onConfirm={form.handleSubmit(onSubmit)}
      confirmDisabled={saving}
    >
      <form className="space-y-5" onSubmit={(event) => event.preventDefault()}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Fornecedor"
            error={form.formState.errors.fornecedor?.message}
            {...form.register('fornecedor')}
          />
          <Input
            label="Data"
            type="date"
            error={form.formState.errors.data?.message}
            {...form.register('data')}
          />
        </div>

        <div className="rounded-lg border border-border p-4">
          <p className="mb-3 text-sm font-medium text-ink-primary">Lote / produto</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              className="sm:col-span-2"
              label="Produto"
              error={form.formState.errors.produto?.message}
              {...form.register('produto')}
            />
            <Input
              label="Quantidade"
              type="number"
              error={form.formState.errors.quantidade?.message}
              {...form.register('quantidade', { valueAsNumber: true })}
            />
            <Input
              label="Valor unitario"
              type="number"
              step="0.01"
              error={form.formState.errors.valorUnitario?.message}
              {...form.register('valorUnitario', { valueAsNumber: true })}
            />
            <Input
              label="Lucro informado (R$, opcional)"
              type="number"
              step="0.01"
              hint="D2: anotacao manual; nao entra no lucro do periodo automaticamente"
              error={form.formState.errors.lucroInformado?.message}
              {...form.register('lucroInformado', {
                setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)),
              })}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="local-revenda"
            className="mb-1.5 block text-sm text-ink-secondary"
          >
            Local para revender
          </label>
          <textarea
            id="local-revenda"
            rows={3}
            placeholder="Links do anuncio (ML, Shopee…) ou notas de onde vai vender"
            className={cn(
              'w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink-primary',
              'placeholder:text-ink-tertiary focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-info',
            )}
            {...form.register('localRevenda')}
          />
          <p className="mt-1 text-xs text-ink-tertiary">
            Pode colar varios links, um por linha.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-ink-primary">Custos extras</p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => append({ descricao: '', valor: 0 })}
            >
              Adicionar linha
            </Button>
          </div>
          {fields.map((field, index) => (
            <div key={field.id} className="flex flex-wrap items-end gap-2">
              <Input
                className="min-w-[200px] flex-1"
                label="Descricao"
                {...form.register(`custosExtras.${index}.descricao`)}
              />
              <Input
                className="w-32"
                label="Valor"
                type="number"
                step="0.01"
                {...form.register(`custosExtras.${index}.valor`, {
                  valueAsNumber: true,
                })}
              />
              <Button type="button" variant="ghost" onClick={() => remove(index)}>
                Remover
              </Button>
            </div>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-secondary">
          <input type="checkbox" {...form.register('pagamentoPessoal')} />
          Pagamento pessoal / gera adiantamento (alem do cartao pessoal)
        </label>

        <Select
          label="Forma de pagamento"
          options={pagamentoOptions}
          error={form.formState.errors.formaPagamento?.message}
          {...form.register('formaPagamento')}
        />

        {watched.formaPagamento === 'cartao' ? (
          <>
            <Select
              label="Cartao"
              options={cartaoOptions}
              error={form.formState.errors.cartaoId?.message}
              {...form.register('cartaoId')}
            />
            <Input
              label="Numero de parcelas"
              type="number"
              min={1}
              max={24}
              error={form.formState.errors.numeroParcelas?.message}
              {...form.register('numeroParcelas', { valueAsNumber: true })}
            />
          </>
        ) : null}

        {watched.formaPagamento === 'conta' ? (
          <Select
            label="Conta de compra"
            options={contaOptions}
            error={form.formState.errors.contaCompraId?.message}
            {...form.register('contaCompraId')}
          />
        ) : null}

        <div className="grid gap-3 rounded-lg border border-border bg-subtle/30 p-3 text-sm sm:grid-cols-2 sm:items-end">
          <p className="text-ink-secondary">
            Total do lote:{' '}
            <strong className="tabular-nums text-ink-primary">
              {formatBrl(totalPreview)}
            </strong>
          </p>
          {watched.formaPagamento === 'cartao' && parcelasPreview.length > 0 ? (
            <Select
              label="Parcelas (preview)"
              options={parcelaSelectOptions}
              defaultValue=""
            />
          ) : (
            <p className="text-xs text-ink-tertiary">
              Parcelas no select apenas para pagamento no cartao.
            </p>
          )}
        </div>
      </form>
    </Modal>
  )
}