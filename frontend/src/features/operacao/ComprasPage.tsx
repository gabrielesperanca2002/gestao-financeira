import { useMemo, useState } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import { CompraFormModal } from '@/features/operacao/components/CompraFormModal'
import type { CompraListItem } from '@/features/operacao/types'
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { compraStatusLabel, nextCompraStatus } from '@/lib/domain/compraStatus'
import { advanceCompraStatus } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'
import type { CompraStatus } from '@/lib/persistence/types'

const statusVariant: Record<
  CompraStatus,
  'neutral' | 'info' | 'success' | 'warning'
> = {
  rascunho: 'neutral',
  comprada: 'info',
  recebida: 'warning',
  em_estoque: 'success',
}

function mapCompra(item: import('@/lib/persistence/types').Compra): CompraListItem {
  const pagamentoLabel =
    item.formaPagamento === 'cartao'
      ? `Cartao ${item.numeroParcelas}x`
      : item.formaPagamento.toUpperCase()

  return {
    id: item.id,
    data: item.data,
    fornecedor: item.fornecedor,
    produtoLote: item.produtoNome,
    quantidade: item.quantidade,
    total: item.total,
    pagamento: pagamentoLabel,
    status: item.status,
  }
}

export function ComprasPage() {
  const store = useErpStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [busca, setBusca] = useState('')

  const items = useMemo(
    () => store.compras.map(mapCompra).sort((a, b) => b.data.localeCompare(a.data)),
    [store.compras],
  )

  const filtered = useMemo(() => {
    if (!busca.trim()) return items
    const term = busca.toLowerCase()
    return items.filter(
      (item) =>
        item.fornecedor.toLowerCase().includes(term) ||
        item.produtoLote.toLowerCase().includes(term),
    )
  }, [busca, items])

  return (
    <>
      <ListPageLayout
        title="Compras"
        description="Registro de compras com lotes, parcelas e workflow recebido / estoque (UI)."
        actions={<Button onClick={() => setModalOpen(true)}>Nova compra</Button>}
        toolbar={
          <Input
            className="max-w-xs"
            placeholder="Buscar fornecedor ou produto"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="Nenhuma compra registrada"
            description="Registre a primeira compra para montar lotes e parcelas."
            action={
              <Button onClick={() => setModalOpen(true)}>Registrar primeira compra</Button>
            }
          />
        ) : (
          <ComprasTable
            items={filtered}
            onAdvance={(id) => {
              advanceCompraStatus(id)
            }}
          />
        )}
      </ListPageLayout>
      <CompraFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  )
}

function ComprasTable({
  items,
  onAdvance,
}: {
  items: CompraListItem[]
  onAdvance: (id: string) => void
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-subtle">
          <TableHead>Data</TableHead>
          <TableHead>Fornecedor</TableHead>
          <TableHead>Produto / lote</TableHead>
          <TableHead className="text-right">Qtd</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Pagamento</TableHead>
          <TableHead>Status</TableHead>
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const next = nextCompraStatus(item.status)
          const actionLabel =
            next === 'recebida'
              ? 'Marcar recebida'
              : next === 'em_estoque'
                ? 'Registrar em estoque'
                : null

          return (
            <TableRow key={item.id}>
              <TableCell>{item.data}</TableCell>
              <TableCell>{item.fornecedor}</TableCell>
              <TableCell>{item.produtoLote}</TableCell>
              <TableCell className="text-right tabular-nums">{item.quantidade}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatBrl(item.total)}
              </TableCell>
              <TableCell>{item.pagamento}</TableCell>
              <TableCell>
                <Badge variant={statusVariant[item.status]}>
                  {compraStatusLabel[item.status]}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                {actionLabel ? (
                  <Button
                    variant="secondary"
                    className="h-8 px-2"
                    onClick={() => onAdvance(item.id)}
                  >
                    {actionLabel}
                  </Button>
                ) : (
                  <span className="text-xs text-ink-tertiary">—</span>
                )}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}