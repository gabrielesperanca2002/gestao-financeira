import { Fragment, useMemo, useState } from 'react'

import { Card, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui'
import {
  gruposParcelasPendentes,
  intervaloCompetenciasParcelas,
} from '@/lib/domain/cartoesAgregados'
import { formatCompetenciaLabel } from '@/lib/persistence/competencia'
import type { Parcela } from '@/lib/persistence/types'
import { cn } from '@/lib/cn'
import { formatBrl } from '@/lib/format'

type ParcelasPendentesGroupedTableProps = {
  parcelas: readonly Parcela[]
}

function formatIntervaloCompetencias(competenciasIso: string): string {
  if (competenciasIso === '—') return '—'
  const [first, second] = competenciasIso.split(' — ')
  if (!second) return formatCompetenciaLabel(first)
  return `${formatCompetenciaLabel(first)} — ${formatCompetenciaLabel(second)}`
}

export function ParcelasPendentesGroupedTable({
  parcelas,
}: ParcelasPendentesGroupedTableProps) {
  const grupos = useMemo(() => gruposParcelasPendentes(parcelas), [parcelas])
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())

  function toggle(compraId: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(compraId)) next.delete(compraId)
      else next.add(compraId)
      return next
    })
  }

  function expandAll() {
    setExpanded(new Set(grupos.map((g) => g.compraId)))
  }

  function collapseAll() {
    setExpanded(new Set())
  }

  const todosExpandidos =
    grupos.length > 0 && expanded.size === grupos.length

  function toggleExpandirTodos() {
    if (todosExpandidos) collapseAll()
    else expandAll()
  }

  if (grupos.length === 0) {
    return (
      <Card className="p-4">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Produto</TableHead>
              <TableHead>Parcela</TableHead>
              <TableHead>Competencia</TableHead>
              <TableHead className="text-right">Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell colSpan={4} className="text-center text-ink-tertiary">
                Nenhuma parcela pendente — registre uma compra no cartao.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
    )
  }

  return (
    <Card className="p-4">
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
        <label className="flex cursor-pointer select-none items-center gap-2.5 text-xs text-ink-secondary">
          <span>Expandir todos</span>
          <button
            type="button"
            role="switch"
            aria-checked={todosExpandidos}
            aria-label={todosExpandidos ? 'Recolher todos os grupos' : 'Expandir todos os grupos'}
            onClick={toggleExpandirTodos}
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 rounded-full border border-border transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info focus-visible:ring-offset-2',
              todosExpandidos ? 'border-brand bg-brand' : 'bg-subtle',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-surface shadow-sm transition-transform',
                todosExpandidos && 'translate-x-5',
              )}
            />
          </button>
        </label>
      </div>
      <div className="max-h-[min(70vh,42rem)] overflow-y-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead className="w-8" />
              <TableHead>Produto</TableHead>
              <TableHead>Parcela</TableHead>
              <TableHead>Competencia</TableHead>
              <TableHead className="text-right">Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grupos.map((grupo) => {
              const aberto = expanded.has(grupo.compraId)
              const intervalo = intervaloCompetenciasParcelas(grupo.parcelas)

              return (
                <Fragment key={grupo.compraId}>
                  <TableRow className={cn('bg-subtle/40', !aberto && 'hover:bg-subtle/70')}>
                    <TableCell className="py-2">
                      <button
                        type="button"
                        className="flex size-7 items-center justify-center rounded-md text-ink-secondary hover:bg-subtle hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info"
                        aria-expanded={aberto}
                        aria-label={aberto ? 'Recolher parcelas' : 'Expandir parcelas'}
                        onClick={() => toggle(grupo.compraId)}
                      >
                        <span aria-hidden className="text-xs">
                          {aberto ? '▼' : '▶'}
                        </span>
                      </button>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <button
                        type="button"
                        className="w-full text-left text-sm font-medium text-ink-primary hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info focus-visible:ring-offset-2"
                        aria-expanded={aberto}
                        onClick={() => toggle(grupo.compraId)}
                      >
                        {grupo.produtoResumo}
                      </button>
                    </TableCell>
                    <TableCell className="text-sm text-ink-secondary">
                      {grupo.parcelas.length} pendente
                      {grupo.parcelas.length === 1 ? '' : 's'}
                    </TableCell>
                    <TableCell className="text-sm text-ink-secondary">
                      {formatIntervaloCompetencias(intervalo)}
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium tabular-nums">
                      {formatBrl(grupo.total)}
                    </TableCell>
                  </TableRow>
                  {aberto
                    ? grupo.parcelas.map((p) => (
                        <TableRow key={p.id} className="hover:bg-subtle">
                          <TableCell />
                          <TableCell className="max-w-xs pl-6 text-sm text-ink-secondary">
                            {p.produtoResumo}
                          </TableCell>
                          <TableCell className="text-sm">
                            {p.indice}/{p.totalParcelas}
                          </TableCell>
                          <TableCell className="text-sm">
                            {formatCompetenciaLabel(p.competencia)}
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums">
                            {formatBrl(p.valor)}
                          </TableCell>
                        </TableRow>
                      ))
                    : null}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}