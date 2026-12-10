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
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

export function ContasPagarPage() {
  const store = useErpStore()
  const [status, setStatus] = useState<'todos' | 'pendente' | 'paga'>('pendente')

  const rows = useMemo(() => {
    return store.obrigacoes.filter((ob) => {
      if (status === 'todos') return true
      return ob.status === status
    })
  }, [store.obrigacoes, status])

  return (
    <ListPageLayout
      scrollX
      title="Contas a pagar"
      description="Obrigacoes abertas — parcelas de cartao, empréstimos e outras compras."
      toolbar={
        <Select
          className="w-40"
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value as typeof status)}
          options={[
            { value: 'pendente', label: 'Pendente' },
            { value: 'paga', label: 'Paga' },
            { value: 'todos', label: 'Todos' },
          ]}
          hidePlaceholder
        />
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          title="Nenhuma obrigacao"
          description="Compras parceladas ou empréstimos geram linhas a pagar."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Descricao</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((ob) => (
              <TableRow key={ob.id}>
                <TableCell>{ob.descricao}</TableCell>
                <TableCell>{ob.origem}</TableCell>
                <TableCell>{ob.vencimento}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBrl(ob.valor)}
                </TableCell>
                <TableCell>
                  <Badge variant={ob.status === 'paga' ? 'success' : 'warning'}>
                    {ob.status}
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