import { lazy, Suspense, type ReactNode } from 'react'

import { Card } from '@/components/ui/Card'
import type { ChartPoint } from '@/components/ui/ChartShellInner'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

const LazyLineChart = lazy(() =>
  import('@/components/ui/ChartShellInner').then((mod) => ({
    default: mod.CashLineChart,
  })),
)

export type ChartShellProps = {
  title: string
  description?: string
  className?: string
  heightClassName?: string
  footer?: ReactNode
  series?: ChartPoint[]
}

export function ChartShell({
  title,
  description,
  className,
  heightClassName = 'h-64 md:h-80',
  footer,
  series,
}: ChartShellProps) {
  return (
    <Card className={cn('overflow-hidden p-4', className)}>
      <header className="mb-4">
        <h2 className="text-sm font-semibold text-ink-primary">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs text-ink-secondary">{description}</p>
        ) : null}
      </header>
      <div className={cn('w-full', heightClassName)}>
        <Suspense fallback={<Skeleton className="h-full w-full" />}>
          <LazyLineChart series={series} />
        </Suspense>
      </div>
      {footer ? <div className="mt-4 border-t border-border pt-3">{footer}</div> : null}
    </Card>
  )
}