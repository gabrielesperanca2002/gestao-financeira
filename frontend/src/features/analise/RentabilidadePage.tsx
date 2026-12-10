import { useMemo } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import {
  custoUnitarioRecente,
  margemPrevistaProduto,
  margemRealizadaVenda,
} from '@/lib/domain/rentabilidade'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

export function RentabilidadePage() {
  const store = useErpStore()

  const previsto = useMemo(() => {
    return store.produtos.map((produto) => {
      const margem = margemPrevistaProduto(produto, store.lotesCusto)
      const custo = custoUnitarioRecente(store.lotesCusto, produto.id)
      return { produto, margem, custo }
    })
  }, [store.produtos, store.lotesCusto])

  const realizado = useMemo(() => {
    return store.vendas
      .filter((v) => v.status === 'confirmada')
      .map((venda) => ({
        venda,
        margem: margemRealizadaVenda(venda),
      }))
      .sort((a, b) => b.venda.data.localeCompare(a.venda.data))
  }, [store.vendas])

  const vazio = store.produtos.length === 0 && realizado.length === 0

  return (
    <ListPageLayout
      title="Rentabilidade"
      description="Margem prevista por produto (estimativa) e realizada por venda (CMV FIFO)."
    >
      {vazio ? (
        <EmptyState
          title="Sem dados para analise"
          description="Cadastre produtos, estoque e vendas confirmadas."
        />
      ) : (
        <div className="space-y-10">
          <section>
            <h2 className="mb-3 text-sm font-semibold text-ink-primary">
              Previsto por produto
            </h2>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-subtle">
                  <TableHead>Produto</TableHead>
                  <TableHead className="text-right">Preco alvo</TableHead>
                  <TableHead className="text-right">Custo recente</TableHead>
                  <TableHead className="text-right">Margem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {previsto.map(({ produto, margem, custo }) => (
                  <TableRow key={produto.id}>
                    <TableCell>{produto.nome}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {produto.precoAlvo != null
                        ? formatBrl(produto.precoAlvo)
                        : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {custo != null ? formatBrl(custo) : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {margem != null ? (
                        <span className="inline-flex items-center justify-end gap-2">
                          {formatBrl(margem)}
                          <Badge variant="info">Estimativa</Badge>
                        </span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold text-ink-primary">
              Realizado por venda
            </h2>
            {realizado.length === 0 ? (
              <p className="text-sm text-ink-secondary">
                Nenhuma venda confirmada ainda.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-subtle">
                    <TableHead>Data</TableHead>
                    <TableHead>Canal</TableHead>
                    <TableHead className="text-right">Receita</TableHead>
                    <TableHead className="text-right">Margem</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {realizado.map(({ venda, margem }) => (
                    <TableRow key={venda.id}>
                      <TableCell>{venda.data}</TableCell>
                      <TableCell>{venda.canal}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatBrl(venda.valorTotal)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatBrl(margem)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        </div>
      )}
    </ListPageLayout>
  )
}