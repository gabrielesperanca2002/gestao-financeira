import { useMemo, useState } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  EmptyState,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { useAuditoria } from '@/lib/api/hooks/useAuditoria'
import { competenciaAtual } from '@/lib/domain/dashboardAgregados'
import { useErpStore } from '@/lib/persistence/useErpStore'

function resumoCampos(campos: { campo: string; antes?: string; depois?: string }[]): string {
  return campos
    .map((c) => {
      if (c.antes != null && c.depois != null) {
        return `${c.campo}: ${c.antes} → ${c.depois}`
      }
      if (c.depois != null) return `${c.campo}: ${c.depois}`
      return c.campo
    })
    .join(' · ')
}

export function AuditoriaPage() {
  const store = useErpStore()
  const [entidade, setEntidade] = useState('todas')
  const [acao, setAcao] = useState('todas')
  const [competencia, setCompetencia] = useState(competenciaAtual())

  const entidades = useMemo(() => {
    const set = new Set(store.auditoria.map((a) => a.entidade))
    return ['todas', ...Array.from(set).sort()]
  }, [store.auditoria])

  const rows = useAuditoria({ entidade, acao, competencia })

  return (
    <ListPageLayout
      scrollX
      title="Auditoria"
      description="Trilha append-only das mutacoes financeiras e operacionais (somente leitura)."
      toolbar={
        <>
          <Select
            className="w-40"
            label="Entidade"
            value={entidade}
            onChange={(e) => setEntidade(e.target.value)}
            options={entidades.map((v) => ({ value: v, label: v }))}
            hidePlaceholder
          />
          <Select
            className="w-36"
            label="Acao"
            value={acao}
            onChange={(e) => setAcao(e.target.value)}
            options={[
              { value: 'todas', label: 'Todas' },
              { value: 'criar', label: 'criar' },
              { value: 'editar', label: 'editar' },
              { value: 'cancelar', label: 'cancelar' },
              { value: 'pagar', label: 'pagar' },
              { value: 'liquidar', label: 'liquidar' },
              { value: 'ajustar', label: 'ajustar' },
            ]}
            hidePlaceholder
          />
          <Input
            className="w-44"
            label="Competencia"
            type="month"
            value={competencia}
            onChange={(e) => setCompetencia(e.target.value)}
          />
        </>
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          title="Nenhum registro"
          description="Alteracoes em compras, vendas, despesas e pagamentos aparecem aqui."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Quando</TableHead>
              <TableHead>Entidade</TableHead>
              <TableHead>Acao</TableHead>
              <TableHead>Alteracoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="whitespace-nowrap">
                  {row.quando.replace('T', ' ').slice(0, 19)}
                </TableCell>
                <TableCell>
                  {row.entidade}{' '}
                  <span className="text-ink-tertiary">#{row.entidadeId.slice(0, 8)}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="neutral">{row.acao}</Badge>
                </TableCell>
                <TableCell className="max-w-md text-sm text-ink-secondary">
                  {resumoCampos(row.campos)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ListPageLayout>
  )
}