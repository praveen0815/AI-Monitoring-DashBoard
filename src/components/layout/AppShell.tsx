import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { EmployeeWorkspaceProvider } from '../../context/EmployeeWorkspaceContext'
import { cn } from '../../lib/cn'
import { Header } from './Header'
import { MobileNav, Sidebar } from './Sidebar'

export function AppShell() {
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches,
  )
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const desktopQuery = window.matchMedia('(min-width: 1024px)')
    const sync = () => {
      if (desktopQuery.matches) setCollapsed(false)
    }
    sync()
    desktopQuery.addEventListener('change', sync)
    return () => desktopQuery.removeEventListener('change', sync)
  }, [])

  return (
    <div className="min-h-svh bg-navy-900">
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden md:block',
          collapsed ? 'w-[92px]' : 'w-[300px] min-w-[300px] max-w-[300px]',
        )}
      >
        <Sidebar collapsed={collapsed} />
      </div>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div
        className={cn(
          'app-bg flex min-h-svh min-w-0 flex-col max-md:pl-0',
          collapsed ? 'md:pl-[92px]' : 'md:pl-[300px]',
        )}
      >
        <Header onMenu={() => setMobileOpen(true)} onCollapse={() => setCollapsed((value) => !value)} />
        <main className="panel-scroll flex-1 overflow-x-hidden overflow-y-auto px-4 py-6 md:px-5 lg:px-6">
          <EmployeeWorkspaceProvider>
            <Outlet />
          </EmployeeWorkspaceProvider>
        </main>
      </div>
    </div>
  )
}