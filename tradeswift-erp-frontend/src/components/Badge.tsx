const map: Record<string, string> = {
  CONTRACT_OPEN: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  CLOSED: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
  CANCELLED: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20',
  NEW: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20',
  AMENDMENT: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
  CANCEL: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20',
  active: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  inactive: 'bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-500/20',
}

export function Badge({ label, tone }: { label: string; tone?: string }) {
  const cls =
    tone ?? map[label] ?? 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20'
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize tracking-normal ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {label.replace(/_/g, ' ').toLowerCase()}
    </span>
  )
}

