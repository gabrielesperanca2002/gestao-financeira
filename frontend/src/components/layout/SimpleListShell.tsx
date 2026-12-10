import type { ReactNode } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import { Button, Card, EmptyState } from '@/components/ui'

export type SimpleListShellProps = {
  title: string
  description: string
  emptyTitle: string
  emptyDescription: string
  ctaLabel?: string
  onCta?: () => void
  toolbar?: ReactNode
  note?: ReactNode
  table?: ReactNode
}

export function SimpleListShell({
  title,
  description,
  emptyTitle,
  emptyDescription,
  ctaLabel,
  onCta,
  toolbar,
  note,
  table,
}: SimpleListShellProps) {
  return (
    <ListPageLayout
      title={title}
      description={description}
      actions={
        ctaLabel ? (
          <Button onClick={onCta} disabled={!onCta}>
            {ctaLabel}
          </Button>
        ) : null
      }
      toolbar={toolbar}
    >
      {note ? (
        <Card className="mb-4 border-info-subtle bg-info-subtle/20 p-4 text-sm text-ink-secondary">
          {note}
        </Card>
      ) : null}
      {table ?? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            ctaLabel && onCta ? (
              <Button onClick={onCta}>{ctaLabel}</Button>
            ) : undefined
          }
        />
      )}
    </ListPageLayout>
  )
}