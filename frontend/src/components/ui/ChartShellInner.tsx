import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export type ChartPoint = { label: string; valor: number }

const emptySeries: ChartPoint[] = [
  { label: 'Jan', valor: 0 },
  { label: 'Fev', valor: 0 },
  { label: 'Mar', valor: 0 },
  { label: 'Abr', valor: 0 },
  { label: 'Mai', valor: 0 },
  { label: 'Jun', valor: 0 },
]

export function CashLineChart({ series }: { series?: ChartPoint[] }) {
  const data = series?.length ? series : emptySeries
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="4 4" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} width={48} />
        <Tooltip formatter={(value) => [value, 'Valor']} />
        <Line
          type="monotone"
          dataKey="valor"
          stroke="var(--color-info)"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function ZeroLineChart() {
  return <CashLineChart />
}