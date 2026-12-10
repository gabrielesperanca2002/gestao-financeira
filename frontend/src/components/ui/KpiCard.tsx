import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { formatBrl } from '@/lib/format'
import { cn } from '@/lib/cn'

export type KpiCardProps = {
  label: string
  value?: number
  showEstimativa?: boolean
  hint?: string
  className?: string
}

export function KpiCard({
  label,
  value = 0,
  showEstimativa = false,
  hint,
  className,
}: KpiCardProps) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
          {label}
        </p>
        {showEstimativa ? <Badge variant="warning">Estimativa</Badge> : null}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-ink-primary">
        {formatBrl(value)}
      </p>
      {hint ? <p className="mt-2 text-xs text-ink-tertiary">{hint}</p> : null}
    </Card>
  )
}