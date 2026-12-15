import { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  Scale,
  UserCircle,
  Receipt,
  Building2,
  Clock,
  Landmark,
  Contact,
  TrendingUp,
  FileText,
  Wheat,
  ShieldCheck,
  Users,
  Shield,
  User,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useSelectedCompany } from '../context/SelectedCompanyContext'
import { useActiveUser } from '../context/UserContext'

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { section: 'Masters' },
  { to: '/masters/commodities', label: 'Commodities', icon: Wheat },
  { to: '/masters/units', label: 'Weightment', icon: Scale },
  { to: '/masters/brokers', label: 'Brokers', icon: UserCircle },
  { to: '/masters/taxes', label: 'Tax', icon: Receipt },
  { to: '/masters/parties', label: 'Parties', icon: Building2 },
  { to: '/masters/companies', label: 'Company', icon: Landmark },
  { to: '/masters/contacts', label: 'Contacts', icon: Contact },
  { to: '/masters/payment-terms', label: 'Payment Terms', icon: Clock },
  { to: '/masters/rates', label: 'Billing Rate', icon: TrendingUp },
  { section: 'Transactions' },
  { to: '/contracts', label: 'Contracts', icon: FileText },
  { to: '/billing', label: 'Bills', icon: Receipt },
  { section: 'Governance' },
  { to: '/approvals', label: 'Approvals', icon: ShieldCheck },
  { to: '/users', label: 'User Management', icon: Users, adminOnly: true },
]

export function Layout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { company, loading: companyLoading } = useSelectedCompany()
  const { currentUser, logout } = useActiveUser()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  // Close the mobile drawer with Escape
  useEffect(() => {
    if (!mobileMenuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileMenuOpen])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const filteredNav = useMemo(() => {
    return nav.filter((item) => {
      if ('adminOnly' in item && item.adminOnly && currentUser?.role !== 'ADMIN') {
        return false
      }
      return true
    })
  }, [currentUser?.role])

  // Current page name for the top bar (longest matching nav path)
  const pageTitle = useMemo(() => {
    let best: { to: string; label: string } | null = null
    for (const item of nav) {
      if (!('to' in item) || !item.to) continue
      const matches =
        item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
      if (matches && (!best || item.to.length > best.to.length)) best = { to: item.to, label: item.label }
    }
    return best?.label ?? 'Tradeswift ERP'
  }, [location.pathname])

  const initials = (currentUser?.full_name || currentUser?.username || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

  return (
    <div className="flex min-h-screen w-full">
      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="animate-fade-in fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col border-r border-slate-200 bg-white text-slate-600 transition-transform duration-200 ease-out lg:z-40 lg:w-60 lg:translate-x-0 lg:shadow-none ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2.5 border-b border-slate-100 px-4">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-sm">
              <Package size={19} />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-bold tracking-wide text-slate-900">TRADESWIFT</div>
              <div className="text-[11px] font-medium text-slate-500">Commodity ERP</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          {filteredNav.map((item, i) =>
            'section' in item ? (
              <div
                key={i}
                className="px-3 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 first:pt-1"
              >
                {item.section}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-lg px-3 py-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand-300 text-[13px] font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-brand-50 font-semibold text-brand-800 before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r before:bg-brand-500'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon
                      size={17}
                      className={isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600'}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            ),
          )}
        </nav>
        <div className="shrink-0 space-y-1 border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out of Tradeswift ERP"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
          <div className="px-3 pt-1 text-[10px] text-slate-400">Jaipur, Rajasthan · Physical Trading</div>
        </div>
      </aside>

      <main className="flex min-h-screen w-full min-w-0 max-w-full flex-1 flex-col overflow-x-hidden lg:ml-60">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md print:hidden">
          <div className="flex h-14 items-center justify-between gap-3 px-3 sm:h-16 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex shrink-0 items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu size={20} />
              </button>
              <div className="min-w-0">
                <div className="hidden text-[11px] font-medium text-slate-400 sm:block">Tradeswift ERP</div>
                <h1 className="truncate text-[15px] font-semibold leading-5 text-slate-900 sm:text-base">
                  {pageTitle}
                </h1>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              {/* Working Company */}
              {companyLoading ? (
                <div className="h-8 w-28 animate-pulse rounded-lg bg-slate-100" />
              ) : company ? (
                <Link
                  to="/masters/companies"
                  title={`Working company: ${company.name}`}
                  className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-xs transition-colors hover:bg-slate-50"
                >
                  <Landmark size={15} className="shrink-0 text-brand-600" />
                  <div className="min-w-0 text-left leading-tight">
                    <div className="hidden text-[10px] font-semibold uppercase tracking-wider text-slate-400 md:block">
                      Working Company
                    </div>
                    <div className="max-w-[90px] truncate text-xs font-semibold text-slate-800 sm:max-w-[200px]">
                      {company.name}
                    </div>
                  </div>
                </Link>
              ) : (
                <Link
                  to="/masters/companies"
                  className="rounded-lg border border-dashed border-brand-300 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100"
                >
                  Select company
                </Link>
              )}

              <div className="hidden h-8 w-px bg-slate-200 sm:block" />

              {/* Active user */}
              <div className="flex min-w-0 items-center gap-2.5" title={currentUser?.email || currentUser?.username}>
                <div
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2 ring-white ${
                    currentUser?.role === 'ADMIN'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {initials || (currentUser?.role === 'ADMIN' ? <Shield size={15} /> : <User size={15} />)}
                </div>
                <div className="hidden min-w-0 leading-tight sm:block">
                  <div className="max-w-[160px] truncate text-[13px] font-semibold text-slate-800">
                    {currentUser?.full_name || 'Active User'}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-px text-[9px] font-bold tracking-wide ${
                        currentUser?.role === 'ADMIN'
                          ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200'
                          : 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
                      }`}
                    >
                      {currentUser?.role || 'USER'}
                    </span>
                    <span className="hidden max-w-[120px] truncate text-[11px] text-slate-500 lg:inline">
                      {currentUser?.email || currentUser?.username}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>
        <div className="mx-auto w-full min-w-0 max-w-full flex-1 overflow-x-hidden p-3 sm:p-6">
          <div className="animate-fade-in">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  )
}
