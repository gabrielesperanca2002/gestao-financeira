import type { SelectHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

export type SelectOption = {
  value: string
  label: string
}

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  error?: string
  hint?: string
  options: SelectOption[]
  placeholder?: string
  hidePlaceholder?: boolean
}

export function Select({
  label,
  error,
  hint,
  options,
  placeholder = 'Selecione',
  hidePlaceholder,
  className,
  id,
  disabled,
  ...props
}: SelectProps) {
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-sm text-ink-secondary"
        >
          {label}
        </label>
      ) : null}
      <select
        id={selectId}
        disabled={disabled}
        className={cn(
          'flex h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink-primary',
          'focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-info',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-danger focus:ring-danger',
          className,
        )}
        {...props}
      >
        {!hidePlaceholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-ink-tertiary">{hint}</p>
      ) : null}
    </div>
  )
}