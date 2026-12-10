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
import { liquidarAdiantamento } from '@/lib/persistence/erpStore'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

const statusLabel: Record<string, string> = {
  pendente: 'Pendente',
  parcialmente_reembolsado: 'Parcial',
  liquidado: 'Liquidado',
  cancelado: 'Cancelado',
}

export function ReembolsosPage() {
  const store = useErpStore()
  const adiantamentos = store.adiantamentos

  return (
    <ListPageLayout
      title="Reembolsos e adiantamentos"
      description="Adiantamentos de recurso pessoal (cartao pessoal ou checkbox na compra) — separado de empréstimo consigo mesmo."
    >
      {adiantamentos.length === 0 ? (
        <EmptyState
          title="Nenhum adiantamento"
          description="Compras com cartao pessoal ou pagamento pessoal geram linhas aqui."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Descricao</TableHead>
              <TableHead>Compra</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {adiantamentos.map((ad) => {
              const compra = store.compras.find((c) => c.id === ad.compraId)
              return (
                <TableRow key={ad.id}>
                  <TableCell>{ad.descricao}</TableCell>
                  <TableCell>{compra?.produtoNome ?? ad.compraId.slice(0, 8)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatBrl(ad.valor)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        ad.status === 'liquidado'
                          ? 'success'
                          : ad.status === 'pendente'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {statusLabel[ad.status] ?? ad.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {ad.status !== 'liquidado' ? (
                      <Button
                        variant="secondary"
                        className="h-8"
                        onClick={() => liquidarAdiantamento(ad.id)}
                      >
                        Liquidar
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