import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Badge,
  Card,
  KpiCard,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { CartaoFaturaKpiCard } from '@/features/dashboard/CartaoFaturaKpiCard'
import { ParcelasPendentesGroupedTable } from '@/features/dashboard/ParcelasPendentesGroupedTable'
import { totalFaturaCartaoCompetencia } from '@/lib/domain/cartoesAgregados'
import {
  competenciaAtual,
  receitaCompetencia,
  resumoCompetenciaAtual,
  valorEstoqueCusto,
} from '@/lib/domain/dashboardAgregados'
import { formatCompetenciaLabel } from '@/lib/persistence/competencia'
import { useDashboardFinanceiro } from '@/lib/api/hooks/useDashboardFinanceiro'
import { getErpDataSource } from '@/lib/api/config'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { cn } from '@/lib/cn'
import { formatBrl } from '@/lib/format'

type DashboardTab = 'competencia' | 'caixa'
type Fase2Section = 'resumo' | 'compromissos' | 'emprestimos'

type KpiDef = {
  label: string
  showEstimativa: boolean
  hint?: string
}

const competenciaKpis: KpiDef[] = [
  { label: 'Receita', showEstimativa: true, hint: 'Versao 1: indicador por receita apenas (3.5)' },
  { label: 'Despesas', showEstimativa: false },
  { label: 'Lucro', showEstimativa: true, hint: 'Informativo — sem CMV automatico' },
  { label: 'Margem', showEstimativa: true },
]

const caixaKpis: KpiDef[] = [
  { label: 'Saldo inicial', showEstimativa: false },
  { label: 'Entradas', showEstimativa: true },
  { label: 'Saidas', showEstimativa: true },
  { label: 'Saldo projetado', showEstimativa: true },
]

export function DashboardPage() {
  const store = useErpStore()
  const apiMode = getErpDataSource() === 'api'
  const [tab, setTab] = useState<DashboardTab>('competencia')
  const [section, setSection] = useState<Fase2Section>('resumo')
  const [cartaoKpiId, setCartaoKpiId] = useState('')
  const kpis = tab === 'competencia' ? competenciaKpis : caixaKpis

  const compAtual = competenciaAtual()
  const cartoesAtivos = useMemo(
    () => store.cartoes.filter((c) => c.status === 'ativo'),
    [store.cartoes],
  )
  const cartaoKpiOptions = useMemo(
    () => [
      { value: '', label: 'Todos' },
      ...cartoesAtivos.map((c) => ({ value: c.id, label: c.instituicao })),
    ],
    [cartoesAtivos],
  )
  const faturaCartaoMes = totalFaturaCartaoCompetencia(
    store.parcelas,
    compAtual,
    cartaoKpiId || undefined,
  )
  const cartaoKpiHint =
    cartaoKpiId === ''
      ? `${formatCompetenciaLabel(compAtual)} · todos os cartoes`
      : (() => {
          const cartao = cartoesAtivos.find((c) => c.id === cartaoKpiId)
          return cartao
            ? `${formatCompetenciaLabel(compAtual)} · ${cartao.instituicao}`
            : formatCompetenciaLabel(compAtual)
        })()
  const faturasLink =
    cartaoKpiId === ''
      ? `/cartoes/faturas?competencia=${compAtual}`
      : `/cartoes/faturas?cartaoId=${cartaoKpiId}&competencia=${compAtual}`
  const { data: dashApi } = useDashboardFinanceiro(compAtual)
  const resumo = resumoCompetenciaAtual(store)
  const compApi = dashApi?.competencia.find((c) => c.competencia === compAtual)

  const receitaMes =
    apiMode && compApi != null
      ? compApi.receita
      : receitaCompetencia(store.vendas, compAtual)
  const despesasMes =
    apiMode && compApi != null ? compApi.despesas : resumo.despesas
  const entradasMes =
    apiMode && dashApi != null ? dashApi.caixa.entradas : resumo.entradasCaixa
  const saidasMes =
    apiMode && dashApi != null ? dashApi.caixa.saidas : resumo.saidasCaixa
  const saldoCaixa =
    apiMode && dashApi != null ? dashApi.caixa.saldo : resumo.saldoProjetadoCaixa
  const estoqueCusto =
    apiMode && dashApi != null
      ? dashApi.estoqueCustoInformativo
      : valorEstoqueCusto(store.lotesCusto)

  const compromissosTotal = store.parcelas
    .filter((p) => p.status === 'pendente')
    .reduce((acc, p) => acc + p.valor, 0)
  const emprestimoAberto = store.emprestimosSelf
    .filter((e) => e.status === 'aberto' || e.status === 'parcial')
    .reduce((acc, e) => acc + (e.valor - e.valorDevolvido), 0)
  const aPagar = store.obrigacoes
    .filter((o) => o.status === 'pendente')
    .reduce((acc, o) => acc + o.valor, 0)
  const aReceber = store.recebiveis
    .filter((r) => r.status === 'pendente')
    .reduce((acc, r) => acc + r.valor, 0)

  const parcelasPendentes = store.parcelas.filter((p) => p.status === 'pendente')

  return (
    <>
      <PageHeader
        title="Dashboard financeiro"
        description="Competencia/Caixa (v1) + compromissos de cartao e empréstimos (Fase 2 UI)."
      />

      <Card className="mb-6 border-info-subtle bg-info-subtle/30">
        <p className="text-sm text-ink-primary">
          <strong>Nota de produto (v1):</strong> lucro informativo por receita apenas — sem CMV
          automatico. Compromissos e empréstimos vêm do store local.
        </p>
      </Card>

      <div className="mb-4 flex flex-wrap gap-2 border-b border-border">
        {(
          [
            { id: 'resumo' as const, label: 'Resumo operacional' },
            { id: 'compromissos' as const, label: 'Compromissos' },
            { id: 'emprestimos' as const, label: 'Empréstimos / devoluções' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={cn(
              '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
              section === item.id
                ? 'border-brand text-ink-primary'
                : 'border-transparent text-ink-secondary hover:text-ink-primary',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === 'resumo' ? (
        <>
          <div className="mb-6 flex gap-2 border-b border-border">
            {(
              [
                { id: 'competencia' as const, label: 'Competencia' },
                { id: 'caixa' as const, label: 'Caixa' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                  tab === item.id
                    ? 'border-brand text-ink-primary'
                    : 'border-transparent text-ink-secondary hover:text-ink-primary',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => {
              let value = 0
              if (tab === 'competencia') {
                if (kpi.label === 'Receita') value = receitaMes
                if (kpi.label === 'Despesas') value = despesasMes
                if (kpi.label === 'Lucro') value = receitaMes - despesasMes
              } else if (tab === 'caixa') {
                if (kpi.label === 'Entradas') value = entradasMes
                if (kpi.label === 'Saidas') value = saidasMes
                if (kpi.label === 'Saldo projetado') value = saldoCaixa
              }
              return (
                <KpiCard
                  key={`${tab}-${kpi.label}`}
                  label={kpi.label}
                  value={value}
                  showEstimativa={kpi.showEstimativa}
                  hint={kpi.hint}
                />
              )
            })}
          </div>

          <section className="mt-10">
            <h2 className="mb-4 text-sm font-semibold text-ink-primary">
              Resumo operacional
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <OperacionalLink
                label="A pagar"
                to="/financeiro/contas-a-pagar"
                value={aPagar}
              />
              <OperacionalLink
                label="A receber"
                to="/financeiro/contas-a-receber"
                value={aReceber}
              />
              <CartaoFaturaKpiCard
                value={faturaCartaoMes}
                hint={`Fatura do mes · ${cartaoKpiHint}`}
                cartaoId={cartaoKpiId}
                cartaoOptions={cartaoKpiOptions}
                onCartaoChange={setCartaoKpiId}
                faturasTo={faturasLink}
              />
              <OperacionalLink
                label="Compromisso cartoes"
                to="/cartoes/faturas"
                value={compromissosTotal}
                hint="Parcelas pendentes (todas)"
              />
              <OperacionalLink
                label="Estoque (custo)"
                to="/operacao/estoque"
                value={resumo.estoqueCusto || estoqueCusto}
                hint="FIFO restante nos lotes"
              />
              <OperacionalLink
                label="Adiantamentos"
                to="/financeiro/reembolsos"
                value={store.adiantamentos
                  .filter((a) => a.status === 'pendente')
                  .reduce((acc, a) => acc + a.valor, 0)}
              />
            </div>
          </section>
        </>
      ) : null}

      {section === 'compromissos' ? (
        <section>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <KpiCard
              label="Total comprometido (parcelas pendentes)"
              value={compromissosTotal}
            />
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                Quantidade de parcelas
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-ink-primary">
                {parcelasPendentes.length}
              </p>
            </Card>
          </div>
          <ParcelasPendentesGroupedTable parcelas={parcelasPendentes} />
        </section>
      ) : null}

      {section === 'emprestimos' ? (
        <section>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <KpiCard label="Saldo a devolver (empréstimo self)" value={emprestimoAberto} />
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                Itens abertos
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-ink-primary">
                {store.emprestimosSelf.filter((e) => e.status !== 'liquidado').length}
              </p>
            </Card>
          </div>
          <Card className="p-4">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-subtle">
                  <TableHead>Descricao</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {store.emprestimosSelf.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-ink-tertiary">
                      Nenhum empréstimo — use conta marcada D3 em uma compra.
                    </TableCell>
                  </TableRow>
                ) : (
                  store.emprestimosSelf.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>{e.descricao}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatBrl(e.valor - e.valorDevolvido)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={e.status === 'liquidado' ? 'success' : 'warning'}>
                          {e.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
          <p className="mt-4 text-sm text-ink-secondary">
            <Link to="/financeiro/emprestimos" className="text-brand hover:underline">
              Abrir lista completa de empréstimos
            </Link>
          </p>
        </section>
      ) : null}
    </>
  )
}

function OperacionalLink({
  label,
  to,
  value,
  hint,
}: {
  label: string
  to: string
  value: number
  hint?: string
}) {
  return (
    <Link
      to={to}
      className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info focus-visible:ring-offset-2"
    >
      <KpiCard
        label={label}
        value={value}
        hint={hint}
        className="h-full transition-shadow hover:shadow-sm"
      />
    </Link>
  )
}