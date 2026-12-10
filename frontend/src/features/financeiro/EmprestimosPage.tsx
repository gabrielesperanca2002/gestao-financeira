import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { liquidarEmprestimoSelf } from '@/lib/persistence/erpStore'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

export function EmprestimosPage() {
  const store = useErpStore()
  const itens = store.emprestimosSelf

  return (
    <ListPageLayout
      title="Empréstimos consigo mesmo"
      description="D3: compras por outra conta — valor a devolver ao pool principal, distinto de adiantamento PIX/cartao pessoal."
    >
      {itens.length === 0 ? (
        <EmptyState
          title="Nenhum empréstimo aberto"
          description="Marque a conta de compra como empréstimo consigo mesmo e use-a na compra."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Descricao</TableHead>
              <TableHead>Conta origem</TableHead>
              <TableHead className="text-right">A devolver</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {itens.map((emp) => {
              const conta = store.contasCompra.find((c) => c.id === emp.contaCompraId)
              const saldo = emp.valor - emp.valorDevolvido
              return (
                <TableRow key={emp.id}>
                  <TableCell>{emp.descricao}</TableCell>
                  <TableCell>{conta?.nome ?? '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatBrl(saldo)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        emp.status === 'liquidado'
                          ? 'success'
                          : emp.status === 'aberto'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {emp.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {emp.status !== 'liquidado' ? (
                      <Button
                        variant="secondary"
                        className="h-8"
                        onClick={() => liquidarEmprestimoSelf(emp.id)}
                      >
                        Marcar devolvido
                      </Button>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </ListPageLayout>
  )
}