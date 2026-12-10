import type { ReactNode } from 'react'

import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

export type ModalProps = {
  open: boolean
  title: string
  children?: ReactNode
  onClose: () => void
  onConfirm?: () => void
  confirmLabel?: string
  cancelLabel?: string
  confirmDisabled?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

export function Modal({
  open,
  title,
  children,
  onClose,
  onConfirm,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  confirmDisabled = false,
  size = 'sm',
}: ModalProps) {
  if (!open) {
    return null
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Fechar modal"
        onClick={onClose}
      />
      <p className="sr-only" aria-live="polite">
        {title}
      </p>
      <ModalPanel size={size} title={title} onClose={onClose}>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 text-sm text-ink-secondary">
          {children}
        </div>
        <footer className="flex shrink-0 justify-end gap-2 border-t border-border px-6 py-4">
          <Button variant="secondary" onClick={onClose}>
            {cancelLabel}
          </Button>
          {onConfirm ? (
            <Button disabled={confirmDisabled} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          ) : null}
        </footer>
      </ModalPanel>
    </div>
  )
}

function ModalPanel({
  size,
  title,
  onClose,
  children,
}: {
  size: 'sm' | 'md' | 'lg' | 'xl'
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <article
      className={cn(
        'relative z-10 flex max-h-[min(90vh,720px)] w-full flex-col rounded-lg border border-border bg-surface shadow-lg',
        size === 'sm' && 'max-w-[440px]',
        size === 'md' && 'max-w-[560px]',
        size === 'lg' && 'max-w-[640px]',
        size === 'xl' && 'max-w-2xl',
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <header className="flex shrink-0 items-center justify-between border-b border-border px-6 py-3">
        <h2 id="modal-title" className="text-lg font-semibold text-ink-primary">
          {title}
        </h2>
        <Button variant="ghost" className="h-8 px-2" onClick={onClose}>
          Fechar
        </Button>
      </header>
      {children}
    </article>
  )
}