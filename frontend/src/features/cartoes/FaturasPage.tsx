import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  KpiCard,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui'
import { formatCompetenciaLabel } from '@/lib/persistence/competencia'
import { pagarFatura } from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

const antiDuplicidadeCopy = (
  <ul className="mt-3 list-disc space-y-1 pl-5 text-left text-sm text-ink-secondary">
    <li>Pagamento de fatura baixa as parcelas — nao lança nova compra.</li>
    <li>Nao reduz CMV nem movimenta estoque.</li>
    <li>Caixa reflete apenas a saida do pagamento (quando houver API).</li>
  </ul>
)

export function FaturasPage() {
  const store = useErpStore()
  const { toast } = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const appliedUrlParams = useRef(false)

  const cartoesAtivos = store.cartoes.filter((c) => c.status === 'ativo')
  const [cartaoId, setCartaoId] = useState(cartoesAtivos[0]?.id ?? '')

  const competencias = useMemo(() => {
    const set = new Set<string>()
    store.parcelas
      .filter((p) => p.cartaoId === cartaoId)
      .forEach((p) => set.add(p.competencia))
    return [...set].sort().reverse()
  }, [store.parcelas, cartaoId])

  const [competencia, setCompetencia] = useState(competencias[0] ?? '')

  useEffect(() => {
    if (appliedUrlParams.current || cartoesAtivos.length === 0) return
    appliedUrlParams.current = true

    const fromUrlCartao = searchParams.get('cartaoId')
    const fromUrlCompetencia = searchParams.get('competencia')

    if (fromUrlCartao && cartoesAtivos.some((c) => c.id === fromUrlCartao)) {
      setCartaoId(fromUrlCartao)
    }
    if (fromUrlCompetencia) {
      setCompetencia(fromUrlCompetencia)
    }
  }, [cartoesAtivos, searchParams])

  const effectiveCompetencia =
    competencias.includes(competencia) ? competencia : competencias[0] ?? ''

  const parcelasFatura = store.parcelas.filter(
    (p) =>
      p.cartaoId === cartaoId &&
      p.competencia === effectiveCompetencia &&
      p.status === 'pendente',
  )

  const totalFatura = parcelasFatura.reduce((acc, p) => acc + p.valor, 0)
  const jaPaga =
    cartaoId && effectiveCompetencia
      ? store.faturasPagas.some(
          (f) =>
            f.cartaoId === cartaoId && f.competencia === effectiveCompetencia,
        )
      : false

  const cartaoOptions = cartoesAtivos.map((c) => ({
    value: c.id,
    label: c.instituicao,
  }))

  const competenciaOptions = competencias.map((c) => ({
    value: c,
    label: formatCompetenciaLabel(c),
  }))

  return (
    <>
      <ListPageLayout
        title="Faturas do mes"
        description="Consolidado por competencia — pagamento baixa parcelas (§2)."
        actions={
          <Button
            variant="primary"
            disabled={jaPaga || parcelasFatura.length === 0 || !cartaoId}
            onClick={() => setConfirmOpen(true)}
          >
            Pagar fatura
          </Button>
        }
        toolbar={
          <div className="flex flex-wrap gap-3">
            <Select
              className="max-w-[200px]"
              label="Cartao"
              value={cartaoId}
              onChange={(event) => setCartaoId(event.target.value)}
              options={
                cartaoOptions.length > 0
                  ? cartaoOptions
                  : [{ value: '', label: 'Sem cartoes' }]
              }
              hidePlaceholder
            />
            <Select
              className="max-w-[180px]"
              label="Competencia"
              value={effectiveCompetencia}
              onChange={(event) => setCompetencia(event.target.value)}
              options={
                competenciaOptions.length > 0
                  ? competenciaOptions
                  : [{ value: '', label: '—' }]
              }
              hidePlaceholder
            />
          </div>
        }
      >
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <KpiCard label="Total da fatura" value={totalFatura} />
          <Card className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
              Parcelas em aberto
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-ink-primary">
              {parcelasFatura.length}
            </p>
            {jaPaga ? (
              <p className="mt-2 text-xs text-ink-tertiary">Fatura ja paga</p>
            ) : null}
          </Card>
        </div>

        <Card className="p-4">
          <h2 className="mb-4 text-sm font-semibold text-ink-primary">
            Parcelas na fatura
          </h2>
          {parcelasFatura.length === 0 ? (
            <EmptyState
              title="Nenhuma parcela pendente"
              description={
                jaPaga
                  ? 'Esta competencia ja foi quitada.'
                  : 'Lancamentos de cartao aparecem apos compras parceladas.'
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-subtle">
                  <TableHead>Produto</TableHead>
                  <TableHead>Parcela</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Competencia</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {parcelasFatura.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.produtoResumo}</TableCell>
                    <TableCell>
                      {row.indice}/{row.totalParcelas}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBrl(row.valor)}
                    </TableCell>
                    <TableCell>{formatCompetenciaLabel(row.competencia)}</TableCell>
                    <TableCell>
                      <Badge variant="warning">pendente</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </ListPageLayout>

      <ConfirmModal
        open={confirmOpen}
        title="Pagar fatura?"
        description={
          <div>
            <p>
              Confirma o pagamento de{' '}
              <strong className="tabular-nums">{formatBrl(totalFatura)}</strong>?
            </p>
            {antiDuplicidadeCopy}
          </div>
        }
        confirmLabel="Confirmar pagamento"
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          if (!cartaoId || !effectiveCompetencia) return
          const ok = pagarFatura(cartaoId, effectiveCompetencia)
          if (ok) {
            toast({ title: 'Fatura paga — parcelas baixadas', variant: 'success' })
          } else {
            toast({
              title: 'Pagamento nao realizado',
              description: 'Fatura ja paga ou sem parcelas.',
              variant: 'info',
            })
          }
          setConfirmOpen(false)
        }}
      />
    </>
  )
}