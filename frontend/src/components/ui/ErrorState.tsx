import type { ReactNode } from 'react'

import { Button } from '@/components/ui/Button'

export type ErrorStateProps = {
  title?: string
  description: string
  onRetry?: () => void
  action?: ReactNode
}

export function ErrorState({
  title = 'Nao foi possivel carregar',
  description,
  onRetry,
  action,
}: ErrorStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border border-danger-subtle bg-danger-subtle/30 px-6 py-12 text-center"
      role="alert"
    >
      <h2 className="text-base font-semibold text-ink-primary">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-ink-secondary">{description}</p>
      {onRetry ? (
        <div className="mt-4">
          <Button variant="secondary" onClick={onRetry}>
            Tentar novamente
          </Button>
        </div>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}