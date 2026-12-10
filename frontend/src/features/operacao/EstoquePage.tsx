import { useMemo, useState } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import { EstoqueAjusteModal } from '@/features/operacao/components/EstoqueAjusteModal'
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
import { getSaldo } from '@/lib/domain/estoque'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

const tipoLabel: Record<string, string> = {
  entrada_compra: 'Entrada compra',
  entrada_ajuste: 'Entrada ajuste',
  saida_venda: 'Saida venda',
  saida_ajuste: 'Saida ajuste',
  devolucao_venda: 'Devolucao',
  perda: 'Perda',
}

export function EstoquePage() {
  const store = useErpStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [filtroProduto, setFiltroProduto] = useState<string>('todos')
  const [produtoAjuste, setProdutoAjuste] = useState<string | undefined>()

  const saldos = useMemo(() => {
    return store.produtos.map((produto) => {
      const saldo = getSaldo(store.movimentacoesEstoque, produto.id)
      const custoMedio =
        store.lotesCusto
          .filter((l) => l.produtoId === produto.id && l.quantidadeRestante > 0)
          .reduce(
            (acc, l) => ({
              qtd: acc.qtd + l.quantidadeRestante,
              custo: acc.custo + l.quantidadeRestante * l.custoUnitario,
            }),
            { qtd: 0, custo: 0 },
          )
      const unit =
        custoMedio.qtd > 0 ? custoMedio.custo / custoMedio.qtd : 0
      return {
        produto,
        saldo,
        custoUnitario: unit,
      }
    })
  }, [store.produtos, store.movimentacoesEstoque, store.lotesCusto])

  const movimentacoes = useMemo(() => {
    const list = [...store.movimentacoesEstoque].sort((a, b) =>
      b.data.localeCompare(a.data),
    )
    if (filtroProduto === 'todos') return list
    return list.filter((m) => m.produtoId === filtroProduto)
  }, [store.movimentacoesEstoque, filtroProduto])

  const semProdutos = store.produtos.length === 0

  const abrirAjuste = (produtoId?: string) => {
    setProdutoAjuste(produtoId)
    setModalOpen(true)
  }

  return (
    <>
      <ListPageLayout
        title="Estoque"
        description="Saldos por produto, movimentacoes e ajustes manuais."
        actions={
          <Button onClick={() => abrirAjuste()} disabled={semProdutos}>
            Ajuste manual
          </Button>
        }
        toolbar={
          <Select
            className="w-56"
            label="Filtrar movimentos"
            hidePlaceholder
            value={filtroProduto}
            onChange={(e) => setFiltroProduto(e.target.value)}
            options={[
              { value: 'todos', label: 'Todos os produtos' },
              ...store.produtos.map((p) => ({ value: p.id, label: p.nome })),
            ]}
          />
        }
      >
        {semProdutos ? (
          <EmptyState
            title="Cadastre produtos"
            description="Produtos aparecem via compras ou cadastro em Produtos."
          />
        ) : (
          <>
            <section className="mb-8">
              <h2 className="mb-3 text-sm font-semibold text-ink-primary">Saldos</h2>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-subtle">
                    <TableHead>Produto</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                    <TableHead className="text-right">Custo medio (FIFO)</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {saldos.map(({ produto, saldo, custoUnitario }) => (
                    <TableRow key={produto.id}>
                      <TableCell className="font-medium">{produto.nome}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {saldo}
                        {saldo === 0 ? (
                          <Badge variant="warning" className="ml-2">
                            Estoque acabou
                          </Badge>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatBrl(custoUnitario)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="secondary"
                          className="h-8 px-2"
                          onClick={() => abrirAjuste(produto.id)}
                        >
                          Ajustar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>

            <section>
              <h2 className="mb-3 text-sm font-semibold text-ink-primary">
                Movimentacoes
              </h2>
              {movimentacoes.length === 0 ? (
                <p className="text-sm text-ink-secondary">
                  Nenhuma movimentacao para o filtro selecionado.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-subtle">
                      <TableHead>Data</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead className="text-right">Qtd</TableHead>
                      <TableHead>Obs.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {movimentacoes.map((mov) => {
                      const produto = store.produtos.find((p) => p.id === mov.produtoId)
                      return (
                        <TableRow key={mov.id}>
                          <TableCell>{mov.data}</TableCell>
                          <TableCell>{produto?.nome ?? mov.produtoId}</TableCell>
                          <TableCell>{tipoLabel[mov.tipo] ?? mov.tipo}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {mov.quantidade}
                          </TableCell>
                          <TableCell className="text-ink-secondary">
                            {mov.observacao ?? '—'}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </section>
          </>
        )}
      </ListPageLayout>

      <EstoqueAjusteModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        produtoIdInicial={produtoAjuste}
      />
    </>
  )
}