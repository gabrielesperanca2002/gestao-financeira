import { NavLink } from 'react-router-dom'

import { navigationGroups } from '@/config/navigation'
import { cn } from '@/lib/cn'
import type { NavItem } from '@/types/navigation'

export type SidebarProps = {
  variant?: 'full' | 'compact'
  onNavigate?: () => void
  className?: string
}

function SidebarItemList({
  items,
  compact,
  onNavigate,
}: {
  items: NavItem[]
  compact: boolean
  onNavigate?: () => void
}) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => (
        <li key={item.path}>
          <NavLink
            to={item.path}
            onClick={onNavigate}
            title={compact ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                'block rounded-md px-3 py-2 text-sm transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info focus-visible:ring-offset-2',
                compact && 'px-2 text-center lg:px-3 lg:text-left',
                isActive
                  ? 'bg-subtle font-semibold text-ink-primary'
                  : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary',
              )
            }
            end={item.path === '/cartoes'}
          >
            {compact ? (
              <>
                <span className="text-xs font-semibold lg:hidden">
                  {item.label.slice(0, 2)}
                </span>
                <span className="hidden lg:inline">{item.label}</span>
              </>
            ) : (
              item.label
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

export function Sidebar({
  variant = 'full',
  onNavigate,
  className,
}: SidebarProps) {
  const compact = variant === 'compact'

  return (
    <aside
      id="app-sidebar"
      className={cn(
        'flex shrink-0 flex-col border-r border-border bg-surface px-3 py-5',
        compact ? 'w-16 lg:w-60' : 'w-60',
        className,
      )}
    >
      <div className={cn('px-3 pb-5', compact && 'lg:px-3 px-1')}>
        <p
          className={cn(
            'text-[15px] font-semibold tracking-tight text-ink-primary',
            compact && 'sr-only lg:not-sr-only',
          )}
        >
          Gestao Financeira
        </p>
        <span
          className={cn(
            'mt-0.5 block text-[11px] font-medium text-ink-secondary',
            compact && 'sr-only lg:block',
          )}
        >
          ERP operacional
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto" aria-label="Menu principal">
        {navigationGroups.map((group) => (
          <div key={group.id}>
            <p
              className={cn(
                'px-3 py-2 text-[11px] font-medium uppercase tracking-widest text-ink-tertiary',
                compact && 'sr-only lg:not-sr-only',
              )}
            >
              {group.label}
            </p>
            <SidebarItemList
              items={group.items}
              compact={compact}
              onNavigate={onNavigate}
            />
          </div>
        ))}
      </nav>
    </aside>
  )
}