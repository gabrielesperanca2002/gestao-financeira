import { useState } from 'react'
import { Outlet } from 'react-router-dom'

import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'
import { Button } from '@/components/ui'
import { useMediaQuery } from '@/lib/useMediaQuery'

export function AppShell() {
  const isDesktopNav = useMediaQuery('(min-width: 768px)')
  const isWideNav = useMediaQuery('(min-width: 1024px)')
  const [drawerOpen, setDrawerOpen] = useState(false)

  const desktopSidebarVariant = isWideNav ? 'full' : 'compact'
  const showDrawer = !isDesktopNav && drawerOpen

  return (
    <div className="flex min-h-screen w-full bg-page">
      {isDesktopNav ? <Sidebar variant={desktopSidebarVariant} /> : null}

      {showDrawer ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            aria-label="Fechar menu"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 md:hidden">
            <Sidebar
              variant="full"
              onNavigate={() => setDrawerOpen(false)}
              className="h-full shadow-lg"
            />
          </div>
        </>
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Header
          leading={
            !isDesktopNav ? (
              <Button
                variant="ghost"
                className="mr-2 h-9 px-2 md:hidden"
                aria-expanded={drawerOpen}
                aria-controls="app-sidebar"
                onClick={() => setDrawerOpen((open) => !open)}
              >
                Menu
              </Button>
            ) : null
          }
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}