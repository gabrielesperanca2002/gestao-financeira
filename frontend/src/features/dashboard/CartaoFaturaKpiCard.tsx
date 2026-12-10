import { Link } from 'react-router-dom'

import { Card } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatBrl } from '@/lib/format'

export type CartaoFaturaKpiOption = {
  value: string
  label: string
}

type CartaoFaturaKpiCardProps = {
  value: number
  hint: string
  cartaoId: string
  cartaoOptions: CartaoFaturaKpiOption[]
  onCartaoChange: (cartaoId: string) => void
  faturasTo: string
}

export function CartaoFaturaKpiCard({
  value,
  hint,
  cartaoId,
  cartaoOptions,
  onCartaoChange,
  faturasTo,
}: CartaoFaturaKpiCardProps) {
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
          Cartao a pagar
        </p>
        <select
          className={cn(
            'h-7 max-w-[9.5rem] shrink-0 rounded-md border border-border bg-surface px-2 text-xs text-ink-primary',
            'focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-info',
          )}
          value={cartaoId}
          aria-label="Filtrar cartao"
          onChange={(event) => onCartaoChange(event.target.value)}
        >
          {cartaoOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <Link
        to={faturasTo}
        className="mt-2 block flex-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info focus-visible:ring-offset-2"
      >
        <p className="text-2xl font-semibold tabular-nums text-ink-primary transition-colors hover:text-brand">
          {formatBrl(value)}
        </p>
        <p className="mt-2 text-xs text-ink-tertiary">{hint}</p>
      </Link>
    </Card>
  )
}