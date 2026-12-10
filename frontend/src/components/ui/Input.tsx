import type { InputHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, className, id, ...props }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm text-ink-secondary"
        >
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        className={cn(
          'flex h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink-primary',
          'placeholder:text-ink-tertiary',
          'focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-info',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-danger focus:ring-danger',
          className,
        )}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-ink-tertiary">{hint}</p>
      ) : null}
    </div>
  )
}