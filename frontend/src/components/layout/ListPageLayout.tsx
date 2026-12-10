import type { ReactNode } from 'react'

import { ErrorState, PageHeader, Skeleton } from '@/components/ui'
import type { PageHeaderProps } from '@/components/ui'

export type ListPageLayoutProps = PageHeaderProps & {
  toolbar?: ReactNode
  isLoading?: boolean
  error?: string | null
  onRetry?: () => void
  scrollX?: boolean
  children: ReactNode
}

export function ListPageLayout({
  title,
  description,
  actions,
  toolbar,
  isLoading,
  error,
  onRetry,
  scrollX,
  children,
}: ListPageLayoutProps) {
  const body = isLoading ? (
    <div className="space-y-2">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  ) : error ? (
    <ErrorState description={error} onRetry={onRetry} />
  ) : scrollX ? (
    <div className="-mx-1 overflow-x-auto px-1">{children}</div>
  ) : (
    children
  )

  return (
    <>
      <PageHeader title={title} description={description} actions={actions} />
      {toolbar ? <div className="mb-4 flex flex-wrap items-center gap-3">{toolbar}</div> : null}
      {body}
    </>
  )
}