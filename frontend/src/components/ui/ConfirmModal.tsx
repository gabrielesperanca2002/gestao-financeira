import type { ReactNode } from 'react'

import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

export type ConfirmModalProps = {
  open: boolean
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onClose,
}: ConfirmModalProps) {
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
        aria-label="Fechar"
        onClick={onClose}
      />
      <article
        className={cn(
          'relative z-10 w-full max-w-[480px] rounded-lg border border-border bg-surface shadow-lg',
        )}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby={description ? 'confirm-modal-desc' : undefined}
      >
        <header className="border-b border-border px-6 py-4">
          <h2 id="confirm-modal-title" className="text-lg font-semibold text-ink-primary">
            {title}
          </h2>
        </header>
        {description ? (
          <div id="confirm-modal-desc" className="px-6 py-4 text-sm text-ink-secondary">
            {description}
          </div>
        ) : null}
        <footer className="flex justify-end gap-2 border-t border-border px-6 py-4">
          <Button variant="secondary" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </footer>
      </article>
    </div>
  )
}