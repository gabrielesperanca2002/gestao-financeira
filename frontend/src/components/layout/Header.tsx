import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { findNavItemByPath } from '@/config/navigation'

export type HeaderProps = {
  leading?: ReactNode
}

export function Header({ leading }: HeaderProps) {
  const { pathname } = useLocation()
  const match = findNavItemByPath(pathname)

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4 md:px-6">
      <div className="flex min-w-0 items-center">
        {leading}
        <nav aria-label="Breadcrumb" className="min-w-0 text-sm text-ink-secondary">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link
                className="rounded-sm hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info"
                to="/financeiro/dashboard"
              >
                Inicio
              </Link>
            </li>
            {match ? (
              <>
                <li aria-hidden className="text-ink-tertiary">
                  /
                </li>
                {match.group.label !== match.item.label ? (
                  <>
                    <li className="text-ink-tertiary">{match.group.label}</li>
                    <li aria-hidden className="text-ink-tertiary">
                      /
                    </li>
                  </>
                ) : null}
                <li className="font-medium text-ink-primary">{match.item.label}</li>
              </>
            ) : pathname === '/' ? null : (
              <>
                <li aria-hidden className="text-ink-tertiary">
                  /
                </li>
                <li className="font-medium text-ink-primary">Pagina</li>
              </>
            )}
          </ol>
        </nav>
      </div>
      <div className="hidden text-xs text-ink-tertiary sm:block">
        Periodo global — em breve
      </div>
    </header>
  )
}