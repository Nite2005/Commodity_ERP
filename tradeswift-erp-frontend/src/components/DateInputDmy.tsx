import { useEffect, useRef, useState } from 'react'
import { Calendar } from 'lucide-react'
import { dmyToIso, isoToDmy, maskDmyInput } from '../lib/dates'
import { inputClass } from './Modal'

interface DateInputDmyProps {
  value: string
  onChange: (iso: string) => void
  className?: string
  required?: boolean
  disabled?: boolean
  id?: string
  /** Borderless look, for use inside a grouped control such as DateRangeFilter */
  bare?: boolean
  'aria-label'?: string
}

const bareInputClass =
  'block h-9 w-full border-0 bg-transparent px-2 py-0 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:text-slate-500'

/** DD/MM/YYYY text + calendar button that opens the native date picker. Value = YYYY-MM-DD. */
export function DateInputDmy({
  value,
  onChange,
  className = '',
  required,
  disabled,
  id,
  bare,
  'aria-label': ariaLabel,
}: DateInputDmyProps) {
  const [text, setText] = useState(() => isoToDmy(value))
  const [focused, setFocused] = useState(false)
  const pickerRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!focused) setText(isoToDmy(value))
  }, [value, focused])

  const display = focused ? text : isoToDmy(value)

  const openPicker = () => {
    const el = pickerRef.current
    if (!el || disabled) return
    try {
      el.showPicker()
    } catch {
      // Older browsers: focusing + clicking the native input opens its picker
      el.focus()
      el.click()
    }
  }

  return (
    <div className={`relative ${bare ? 'min-w-[118px]' : 'min-w-[148px]'} ${className}`}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        placeholder="dd/mm/yyyy"
        aria-label={ariaLabel}
        className={bare ? `${bareInputClass} pr-8` : `${inputClass} w-full pr-10`}
        value={display}
        required={required}
        disabled={disabled}
        onFocus={() => {
          setFocused(true)
          setText(isoToDmy(value))
        }}
        onBlur={() => {
          setFocused(false)
          const iso = dmyToIso(text)
          if (iso) {
            onChange(iso)
            setText(isoToDmy(iso))
          } else if (!text.trim()) {
            onChange('')
            setText('')
          } else {
            setText(isoToDmy(value))
          }
        }}
        onChange={(e) => {
          const next = maskDmyInput(e.target.value)
          setText(next)
          const iso = dmyToIso(next)
          if (iso) onChange(iso)
          if (!next) onChange('')
        }}
      />
      <button
        type="button"
        onClick={openPicker}
        disabled={disabled}
        title="Open calendar"
        aria-label="Open calendar"
        className={`absolute inset-y-0 right-0 flex items-center justify-center rounded-r-lg text-slate-400 transition-colors hover:text-brand-600 disabled:cursor-not-allowed disabled:hover:text-slate-400 ${bare ? 'w-8 focus-visible:text-brand-600 focus-visible:outline-none' : 'w-10'}`}
      >
        <Calendar size={16} />
      </button>
      {/* Transparent native date input over the icon: iOS/Android open their picker on tap, desktop uses showPicker() */}
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        onClick={openPicker}
        value={value || ''}
        disabled={disabled}
        className={`absolute inset-y-0 right-0 z-10 cursor-pointer opacity-0 disabled:cursor-not-allowed ${bare ? 'w-9' : 'w-10'}`}
        onChange={(e) => {
          const next = e.target.value
          onChange(next)
          setText(isoToDmy(next))
        }}
      />
    </div>
  )
}
