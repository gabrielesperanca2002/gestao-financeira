import { cn } from '@/lib/cn'

export type SpinnerProps = {
  className?: string
  label?: string
}

export function Spinner({ className, label = 'Carregando' }: SpinnerProps) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span
        className={cn(
          'size-5 animate-spin rounded-full border-2 border-ink-secondary border-t-transparent',
          className,
        )}
        aria-hidden
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}