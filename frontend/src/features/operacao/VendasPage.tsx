import { useMemo, useState } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import { VendaFormModal } from '@/features/operacao/components/VendaFormModal'
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { cancelarVenda } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

export function VendasPage() {
  const store = useErpStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [cancelId, setCancelId] = useState<string | null>(null)

  const vendas = useMemo(
    () =>
      [...store.vendas].sort((a, b) => b.data.localeCompare(a.data)),
    [store.vendas],
  )

  return (
    <>
      <ListPageLayout
        title="Vendas"
        description="Pedidos manuais por canal com baixa de estoque (D7 bloqueia saldo insuficiente)."
        actions={<Button onClick={() => setModalOpen(true)}>Registrar venda</Button>}
      >
        {vendas.length === 0 ? (
          <EmptyState
            title="Nenhuma venda registrada"
            description="Confirme uma venda para gerar movimentacao de estoque e recebivel."
            action={
              <Button onClick={() => setModalOpen(true)}>Registrar primeira venda</Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-subtle">
                <TableHead>Data</TableHead>
                <TableHead>Canal</TableHead>
                <TableHead>Itens</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendas.map((venda) => (
                <TableRow key={venda.id}>
                  <TableCell>{venda.data}</TableCell>
                  <TableCell>{venda.canal}</TableCell>
                  <TableCell>
                    {venda.itens
                      .map((item) => {
                        const produto = store.produtos.find((p) => p.id === item.produtoId)
                        return `${produto?.nome ?? item.produtoId} x${item.quantidade}`
                      })
                      .join(', ')}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatBrl(venda.valorTotal)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        venda.status === 'confirmada'
                          ? 'success'
                          : venda.status === 'cancelada'
                            ? 'neutral'
                            : 'warning'
                      }
                    >
                      {venda.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {venda.status === 'confirmada' ? (
                      <Button
                        variant="secondary"
                        className="h-8 px-2"
                        onClick={() => setCancelId(venda.id)}
                      >
                        Cancelar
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

      <VendaFormModal open={modalOpen} onClose={() => setModalOpen(false)} />

      <ConfirmModal
        open={cancelId != null}
        title="Cancelar venda"
        description="Estorna estoque (devolucao) e cancela o recebivel vinculado."
        confirmLabel="Cancelar venda"
        onConfirm={() => {
          if (cancelId) cancelarVenda(cancelId)
          setCancelId(null)
        }}
        onClose={() => setCancelId(null)}
      />
    </>
  )
}