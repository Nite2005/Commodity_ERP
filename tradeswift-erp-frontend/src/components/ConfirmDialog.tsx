import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, Info, type LucideIcon } from 'lucide-react'
import { Button } from './Button'

export interface ConfirmOptions {
  title?: string
  message: ReactNode
  confirmText?: string
  cancelText?: string
  /** 'danger' (default) for permanent deletes, 'warning' for deactivations, 'primary' for neutral confirmations */
  tone?: 'danger' | 'warning' | 'primary'
  /** Optional icon shown in the dialog (defaults depend on tone) */
  icon?: LucideIcon
}

type ConfirmFn = (options: ConfirmOptions | string) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn | null>(null)

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null)
  const confirmBtnRef = useRef<HTMLButtonElement>(null)

  const confirm = useCallback<ConfirmFn>((options) => {
    const opts = typeof options === 'string' ? { message: options } : options
    return new Promise<boolean>((resolve) => {
      setPending({ ...opts, resolve })
    })
  }, [])

  const close = useCallback(
    (result: boolean) => {
      pending?.resolve(result)
      setPending(null)
    },
    [pending],
  )

  useEffect(() => {
    if (!pending) return
    confirmBtnRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close(false)
      }
    }
    // capture phase so an underlying Modal does not also close on Escape
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [pending, close])

  const tone = pending?.tone ?? 'danger'
  const DialogIcon: LucideIcon = pending?.icon ?? (tone === 'primary' ? Info : AlertTriangle)

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center sm:p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-message"
        >
          <div className="absolute inset-0 animate-fade-in bg-slate-900/50 backdrop-blur-sm" onClick={() => close(false)} />
          <div className="animate-scale-in relative w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex gap-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                  tone === 'danger'
                    ? 'bg-red-50 text-red-600'
                    : tone === 'warning'
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-brand-50 text-brand-600'
                }`}
              >
                <DialogIcon size={22} />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <h3 id="confirm-dialog-title" className="text-base font-semibold text-slate-900">
                  {pending.title ?? 'Are you sure?'}
                </h3>
                <div id="confirm-dialog-message" className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {pending.message}
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <Button variant="secondary" className="w-full sm:w-auto" onClick={() => close(false)}>
                {pending.cancelText ?? 'Cancel'}
              </Button>
              <Button
                ref={confirmBtnRef}
                variant={tone === 'danger' ? 'danger' : 'primary'}
                className="w-full sm:w-auto"
                onClick={() => close(true)}
              >
                {pending.confirmText ?? (tone === 'danger' ? 'Delete' : 'Confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used inside <ConfirmProvider>')
  return ctx
}
