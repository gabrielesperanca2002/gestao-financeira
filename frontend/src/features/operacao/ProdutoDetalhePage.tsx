import { Link, useParams } from 'react-router-dom'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

export function ProdutoDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const store = useErpStore()
  const produto = store.produtos.find((p) => p.id === id)

  if (!produto) {
    return (
      <ListPageLayout title="Produto" description="Detalhe do catalogo.">
        <EmptyState
          title="Produto nao encontrado"
          description="Volte para a lista e selecione um item valido."
          action={
            <Link to="/operacao/produtos">
              <Button type="button">Voltar</Button>
            </Link>
          }
        />
      </ListPageLayout>
    )
  }

  const lotes = store.lotesCusto
    .filter((l) => l.produtoId === produto.id)
    .sort((a, b) => b.data.localeCompare(a.data))

  return (
    <ListPageLayout
      title={produto.nome}
      description="Historico de custos por lote (compras registradas)."
      actions={
        <Link to="/operacao/produtos" className="text-sm text-brand hover:underline">
          Voltar para lista
        </Link>
      }
    >
      <Card className="mb-6 space-y-2 p-4 text-sm">
        <p>
          <span className="text-ink-secondary">SKU:</span>{' '}
          {produto.sku ?? '—'}
        </p>
        <p>
          <span className="text-ink-secondary">Link:</span>{' '}
          {produto.link ? (
            <a
              href={produto.link}
              target="_blank"
              rel="noreferrer"
              className="text-brand hover:underline"
            >
              {produto.link}
            </a>
          ) : (
            '—'
          )}
        </p>
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-ink-secondary">Preco alvo (PF):</span>
          {produto.precoAlvo != null ? (
            <>
              <span className="tabular-nums font-medium">
                {formatBrl(produto.precoAlvo)}
              </span>
              <Badge variant="warning">Estimativa</Badge>
            </>
          ) : (
            '—'
          )}
        </p>
      </Card>

      <h2 className="mb-3 text-sm font-semibold text-ink-primary">
        Historico de custos (lotes)
      </h2>
      {lotes.length === 0 ? (
        <EmptyState
          title="Sem lotes ainda"
          description="Registre uma compra com este produto para ver custos."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Data</TableHead>
              <TableHead>Qtd</TableHead>
              <TableHead className="text-right">Custo unit.</TableHead>
              <TableHead className="text-right">Total lote</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lotes.map((lote) => (
              <TableRow key={lote.id}>
                <TableCell>{lote.data}</TableCell>
                <TableCell className="tabular-nums">{lote.quantidade}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBrl(lote.custoUnitario)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBrl(lote.custoTotal)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ListPageLayout>
  )
}