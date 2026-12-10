import { useMemo, useState } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
  EmptyState,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { marcarRecebivelRecebido } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

export function ContasReceberPage() {
  const store = useErpStore()
  const [status, setStatus] = useState<'todos' | 'pendente' | 'recebido'>('todos')

  const rows = useMemo(() => {
    return [...store.recebiveis]
      .filter((rec) => rec.status !== 'cancelado')
      .filter((rec) => {
        if (status === 'todos') return true
        return rec.status === status
      })
      .sort((a, b) => b.dataPrevista.localeCompare(a.dataPrevista))
  }, [store.recebiveis, status])

  return (
    <ListPageLayout
      scrollX
      title="Contas a receber"
      description="Recebiveis de vendas confirmadas e outros — marque recebido para refletir no caixa."
      toolbar={
        <Select
          className="w-40"
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value as typeof status)}
          options={[
            { value: 'todos', label: 'Todos' },
            { value: 'pendente', label: 'Pendente' },
            { value: 'recebido', label: 'Recebido' },
          ]}
          hidePlaceholder
        />
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          title="Nenhum recebivel"
          description="Vendas confirmadas geram recebiveis automaticamente."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Origem</TableHead>
              <TableHead>Referencia</TableHead>
              <TableHead>Previsto</TableHead>
              <TableHead>Recebido em</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((rec) => (
              <TableRow key={rec.id}>
                <TableCell>{rec.origem}</TableCell>
                <TableCell>{rec.referencia ?? '—'}</TableCell>
                <TableCell>{rec.dataPrevista}</TableCell>
                <TableCell>{rec.dataRecebida ?? '—'}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBrl(rec.valor)}
                </TableCell>
                <TableCell>
                  <Badge variant={rec.status === 'recebido' ? 'success' : 'warning'}>
                    {rec.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {rec.status === 'pendente' ? (
                    <Button
                      variant="secondary"
                      className="h-8 px-2"
                      onClick={() => marcarRecebivelRecebido(rec.id)}
                    >
                      Marcar recebido
                    </Button>
                  ) : (
                    <span className="text-xs text-ink-tertiary">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ListPageLayout>
  )
}