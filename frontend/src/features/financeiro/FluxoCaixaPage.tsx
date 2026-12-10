import { useMemo, useState } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
  ChartShell,
  EmptyState,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui'
import { downloadCsv, movimentosToCsv } from '@/lib/domain/csvExport'
import { useMovimentosCaixa } from '@/lib/api/hooks/useMovimentosCaixa'
import { saldoAcumuladoPorDia } from '@/lib/domain/fluxoCaixa'
import { competenciaAtual } from '@/lib/domain/dashboardAgregados'
import { formatCompetenciaLabel } from '@/lib/persistence/competencia'
import { formatBrl } from '@/lib/format'

export function FluxoCaixaPage() {
  const { toast } = useToast()
  const [competencia, setCompetencia] = useState(competenciaAtual())

  const movimentos = useMovimentosCaixa({ competencia })

  const chartSeries = useMemo(() => {
    return saldoAcumuladoPorDia(movimentos).map((p) => ({
      label: p.data.slice(8, 10) + '/' + p.data.slice(5, 7),
      valor: p.saldo,
    }))
  }, [movimentos])

  const exportCsv = () => {
    if (movimentos.length === 0) {
      toast({
        variant: 'info',
        title: 'Nada a exportar no periodo.',
      })
      return
    }
    const csv = movimentosToCsv(movimentos)
    downloadCsv(`fluxo-caixa-${competencia}.csv`, csv)
  }

  return (
    <ListPageLayout
      scrollX
      title="Fluxo de caixa"
      description="Movimentos liquidados no caixa — recebiveis, faturas, despesas pagas e liquidacoes."
      actions={<Button onClick={exportCsv}>Exportar CSV</Button>}
      toolbar={
        <Input
          className="w-44"
          label="Competencia"
          type="month"
          value={competencia}
          onChange={(e) => setCompetencia(e.target.value)}
        />
      }
    >
      <ChartShell
        title="Saldo acumulado"
        description={`Competencia ${formatCompetenciaLabel(competencia)} — saldo inicial considerado 0.`}
        className="mb-6"
        series={chartSeries}
      />

      {movimentos.length === 0 ? (
        <EmptyState
          title="Sem movimentos"
          description="Neste mes ainda nao ha entradas ou saidas liquidadas."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Data</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Descricao</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead className="text-right">Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movimentos.map((mov) => (
              <TableRow key={mov.id}>
                <TableCell>{mov.data}</TableCell>
                <TableCell>
                  <Badge variant={mov.tipo === 'entrada' ? 'success' : 'warning'}>
                    {mov.tipo}
                  </Badge>
                </TableCell>
                <TableCell>{mov.descricao}</TableCell>
                <TableCell>{mov.origem}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {mov.tipo === 'entrada' ? '+' : '-'}
                  {formatBrl(mov.valor)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ListPageLayout>
  )
}