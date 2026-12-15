import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Wheat,
  Building2,
  FileText,
  TrendingUp,
  ArrowRight,
  LayoutDashboard,
} from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { Card, CardBody } from '../components/Card'
import { mastersApi, contractsApi, ApiClientError } from '../api/client'
import type { Contract } from '../types'
import { Badge } from '../components/Badge'

let cachedDashboard: {
  stats: { commodities: number; parties: number; contracts: number; openContracts: number }
  recent: Contract[]
} | null = null

export function Dashboard() {
  const [stats, setStats] = useState(
    () =>
      cachedDashboard?.stats ?? {
        commodities: 0,
        parties: 0,
        contracts: 0,
        openContracts: 0,
      },
  )
  const [recent, setRecent] = useState<Contract[]>(() => cachedDashboard?.recent ?? [])
  const [loading, setLoading] = useState(!cachedDashboard)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [c, p, contracts] = await Promise.all([
          mastersApi.commodities.list(),
          mastersApi.parties.list(),
          contractsApi.list({ active_only: 'true' }),
        ])
        if (!active) return
        const nextStats = {
          commodities: c.filter((x) => x.is_active).length,
          parties: p.filter((x) => x.is_active).length,
          contracts: contracts.length,
          openContracts: contracts.filter((x) => x.status === 'CONTRACT_OPEN').length,
        }
        const nextRecent = contracts.slice(0, 5)
        cachedDashboard = { stats: nextStats, recent: nextRecent }
        setStats(nextStats)
        setRecent(nextRecent)
      } catch (e) {
        if (e instanceof ApiClientError) console.error(e.message)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const tiles = [
    {
      label: 'Commodities',
      value: stats.commodities,
      icon: Wheat,
      to: '/masters/commodities',
      color: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Parties',
      value: stats.parties,
      icon: Building2,
      to: '/masters/parties',
      color: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Open Contracts',
      value: stats.openContracts,
      icon: FileText,
      to: '/contracts',
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Total Contracts',
      value: stats.contracts,
      icon: TrendingUp,
      to: '/contracts',
      color: 'bg-violet-50 text-violet-700',
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        description="Overview of Tradeswift commodity trading operations."
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} to={t.to} className="group">
            <Card className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:shadow-md">
              <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                <div className={`w-fit rounded-xl p-2.5 sm:p-3 ${t.color}`}>
                  <t.icon size={22} />
                </div>
                <div className="min-w-0">
                  <div className="text-xl font-bold text-slate-900 sm:text-2xl">{t.value}</div>
                  <div className="truncate text-[13px] text-slate-500 sm:text-sm">{t.label}</div>
                </div>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5 sm:py-4">
          <h3 className="font-semibold text-slate-900">Recent Contracts</h3>
          <Link
            to="/contracts/new"
            className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            New Contract <ArrowRight size={16} />
          </Link>
        </div>
        <CardBody className="min-h-[280px]">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-12 rounded-lg border border-slate-100 bg-slate-50/80"
                />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No contracts yet.{' '}
              <Link to="/contracts/new" className="text-brand-600 hover:underline">
                Create your first contract
              </Link>
            </p>
          ) : (
            <div className="space-y-3">
              {recent.map((c) => (
                <Link
                  key={c.id}
                  to={`/contracts/${c.id}`}
                  className="flex flex-col items-start gap-2 rounded-lg border border-slate-100 px-3 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:px-4"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-slate-900">#{c.contract_no}</span>
                    <span className="ml-2 text-sm text-slate-500 sm:ml-3">{c.contract_date}</span>
                  </div>
                  <Badge label={c.status} />
                </Link>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
