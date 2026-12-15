export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-100 ${className}`} />
}

export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200" aria-hidden="true">
      <div className="flex gap-4 border-b border-slate-200 bg-slate-50 px-4 py-3">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-slate-100 bg-white">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex gap-4 px-4 py-3.5">
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton key={c} className="h-3.5 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-lg border border-slate-100 bg-slate-50/60 p-4">
          <Skeleton className="h-3.5 w-1/3" />
          <Skeleton className="mt-2.5 h-3 w-2/3" />
        </div>
      ))}
    </div>
  )
}

export function DetailsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-6 border-b border-slate-100 py-1.5 last:border-0">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      ))}
    </div>
  )
}

/** Light placeholder of the whole app layout, shown while the session loads */
export function AppShellSkeleton() {
  return (
    <div className="flex min-h-screen w-full bg-[#f5f6f8]" aria-busy="true" aria-label="Loading Tradeswift ERP">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-4">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600" />
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-wide text-slate-900">TRADESWIFT</div>
            <div className="text-[11px] font-medium text-slate-500">Commodity ERP</div>
          </div>
        </div>
        <div className="space-y-2 px-3 py-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-1.5">
              <Skeleton className="h-4 w-4 rounded" />
              <Skeleton className="h-3 flex-1" />
            </div>
          ))}
        </div>
      </aside>
      <main className="flex min-h-screen w-full flex-1 flex-col lg:ml-60">
        <header className="flex h-14 items-center justify-between border-b border-slate-200/80 bg-white px-3 sm:h-16 sm:px-6">
          <Skeleton className="h-4 w-32" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-28 rounded-lg" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </header>
        <div className="space-y-6 p-3 sm:p-6">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3 w-64 max-w-[60vw]" />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-card sm:p-5">
            <TableSkeleton rows={6} columns={4} />
          </div>
        </div>
      </main>
    </div>
  )
}
