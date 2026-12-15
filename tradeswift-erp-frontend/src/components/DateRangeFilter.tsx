import { ArrowRight, X } from 'lucide-react'
import { DateInputDmy } from './DateInputDmy'

/** Compact "From → To" date range control for list filter bars. Values are YYYY-MM-DD. */
export function DateRangeFilter({
  from,
  to,
  onFromChange,
  onToChange,
  onClear,
}: {
  from: string
  to: string
  onFromChange: (iso: string) => void
  onToChange: (iso: string) => void
  onClear?: () => void
}) {
  const hasValue = Boolean(from || to)
  return (
    <div className="flex min-h-10 w-full min-w-0 flex-wrap items-center rounded-lg border border-slate-200 bg-white shadow-xs transition-colors focus-within:border-brand-500 focus-within:ring-[3px] focus-within:ring-brand-500/15 hover:border-slate-300 sm:w-auto sm:flex-nowrap">
      <div className="flex min-w-[168px] flex-1 items-center sm:min-w-0 sm:flex-none">
        <span className="w-12 shrink-0 pl-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:w-auto">From</span>
        <DateInputDmy bare value={from} onChange={onFromChange} aria-label="From date" className="min-w-0 flex-1 sm:w-[118px] sm:flex-none [@media(min-width:640px)_and_(pointer:coarse)]:w-[140px]" />
      </div>
      <ArrowRight size={14} className="hidden shrink-0 text-slate-300 sm:block" aria-hidden="true" />
      <div className="flex min-w-[168px] flex-1 items-center sm:min-w-0 sm:flex-none">
        <span className="w-12 shrink-0 pl-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:w-auto sm:pl-2">To</span>
        <DateInputDmy bare value={to} onChange={onToChange} aria-label="To date" className="min-w-0 flex-1 sm:w-[118px] sm:flex-none [@media(min-width:640px)_and_(pointer:coarse)]:w-[140px]" />
      </div>
      {onClear && hasValue && (
        <button
          type="button"
          onClick={onClear}
          title="Clear dates"
          aria-label="Clear dates"
          className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}
