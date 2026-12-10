import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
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
import { upsertProduto } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'
import type { Produto } from '@/lib/persistence/types'

const produtoSchema = z.object({
  nome: z.string().min(1, 'Nome obrigatorio'),
  sku: z.string().optional(),
  link: z
    .string()
    .optional()
    .refine((val) => !val || val === '' || z.string().url().safeParse(val).success, {
      message: 'URL invalida',
    }),
  precoAlvo: z.number().nonnegative().optional(),
})

type ProdutoFormValues = z.infer<typeof produtoSchema>

export function ProdutosPage() {
  const store = useErpStore()
  const [modalOpen, setModalOpen] = useState(false)

  const form = useForm<ProdutoFormValues>({
    resolver: zodResolver(produtoSchema),
    defaultValues: { nome: '', sku: '', link: '', precoAlvo: undefined },
  })

  const produtos = store.produtos.filter((p) => p.ativo)

  const onSubmit = (values: ProdutoFormValues) => {
    upsertProduto({
      nome: values.nome,
      sku: values.sku || undefined,
      link: values.link || undefined,
      precoAlvo: values.precoAlvo,
      ativo: true,
    })
    setModalOpen(false)
    form.reset()
  }

  return (
    <>
      <ListPageLayout
        title="Produtos"
        description="Catalogo basico com historico de custos por lote na tela de detalhe."
        actions={<Button onClick={() => setModalOpen(true)}>Novo produto</Button>}
      >
        {produtos.length === 0 ? (
          <EmptyState
            title="Nenhum produto cadastrado"
            description="Produtos tambem nascem ao registrar compras."
            action={<Button onClick={() => setModalOpen(true)}>Novo produto</Button>}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-subtle">
                <TableHead>Produto</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Preco alvo</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {produtos.map((produto) => (
                <ProdutoRow key={produto.id} produto={produto} />
              ))}
            </TableBody>
          </Table>
        )}
      </ListPageLayout>

      <Modal
        open={modalOpen}
        title="Novo produto"
        onClose={() => setModalOpen(false)}
        confirmLabel="Salvar"
        onConfirm={form.handleSubmit(onSubmit)}
      >
        <ProdutoFormFields form={form} />
      </Modal>
    </>
  )
}

function ProdutoRow({ produto }: { produto: Produto }) {
  return (
    <TableRow>
      <TableCell>
        <Link
          to={`/operacao/produtos/${produto.id}`}
          className="font-medium text-brand hover:underline"
        >
          {produto.nome}
        </Link>
      </TableCell>
      <TableCell className="text-ink-secondary">{produto.sku ?? '—'}</TableCell>
      <TableCell className="text-right">
        {produto.precoAlvo != null ? (
          <span className="inline-flex items-center justify-end gap-2 tabular-nums">
            {formatBrl(produto.precoAlvo)}
            <Badge variant="warning">Estimativa</Badge>
          </span>
        ) : (
          '—'
        )}
      </TableCell>
      <TableCell className="text-right">
        <Link
          to={`/operacao/produtos/${produto.id}`}
          className="text-sm font-medium text-brand hover:underline"
        >
          Detalhe
        </Link>
      </TableCell>
    </TableRow>
  )
}

function ProdutoFormFields({
  form,
}: {
  form: ReturnType<typeof useForm<ProdutoFormValues>>
}) {
  return (
    <div className="space-y-4">
      <Input
        label="Nome"
        error={form.formState.errors.nome?.message}
        {...form.register('nome')}
      />
      <Input label="SKU" {...form.register('sku')} />
      <Input label="Link (opcional)" {...form.register('link')} />
      <Input
        label="Preco alvo (PF)"
        type="number"
        step="0.01"
        hint="Badge Estimativa na lista e no detalhe"
        {...form.register('precoAlvo', { valueAsNumber: true })}
      />
    </div>
  )
}