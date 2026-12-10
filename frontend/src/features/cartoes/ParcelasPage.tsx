import { useMemo, useState } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  EmptyState,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { formatCompetenciaLabel } from '@/lib/persistence/competencia'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

export function ParcelasPage() {
  const store = useErpStore()
  const [cartaoFilter, setCartaoFilter] = useState('todos')
  const [statusFilter, setStatusFilter] = useState('todos')

  const cartaoOptions = [
    { value: 'todos', label: 'Todos os cartoes' },
    ...store.cartoes.map((c) => ({ value: c.id, label: c.instituicao })),
  ]

  const rows = useMemo(() => {
    return store.parcelas
      .filter((p) => cartaoFilter === 'todos' || p.cartaoId === cartaoFilter)
      .filter((p) => statusFilter === 'todos' || p.status === statusFilter)
      .map((p) => {
        const compra = store.compras.find((c) => c.id === p.compraId)
        return {
          id: p.id,
          compra: compra?.fornecedor ?? p.compraId.slice(0, 8),
          produto: p.produtoResumo,
          parcela: `${p.indice}/${p.totalParcelas}`,
          valor: p.valor,
          competencia: p.competencia,
          status: p.status,
        }
      })
  }, [store.parcelas, store.compras, cartaoFilter, statusFilter])

  return (
    <ListPageLayout
      title="Parcelas"
      description="Visao das parcelas por cartao e competencia."
      toolbar={
        <div className="flex flex-wrap gap-3">
          <Select
            className="w-48"
            label="Cartao"
            value={cartaoFilter}
            onChange={(event) => setCartaoFilter(event.target.value)}
            options={cartaoOptions}
            hidePlaceholder
          />
          <Select
            className="w-40"
            label="Status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[
              { value: 'todos', label: 'Todos' },
              { value: 'pendente', label: 'Pendente' },
              { value: 'paga', label: 'Paga' },
            ]}
            hidePlaceholder
          />
        </div>
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          title="Nenhuma parcela"
          description="Registre compras no cartao para gerar parcelas."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Compra</TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Parcela</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Competencia</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.compra}</TableCell>
                <TableCell>{row.produto}</TableCell>
                <TableCell>{row.parcela}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBrl(row.valor)}
                </TableCell>
                <TableCell>{formatCompetenciaLabel(row.competencia)}</TableCell>
                <TableCell>
                  <Badge variant={row.status === 'paga' ? 'success' : 'warning'}>
                    {row.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ListPageLayout>
  )
}