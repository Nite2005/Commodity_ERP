import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Plus, Pencil, RefreshCw, Layers, type LucideIcon, PowerOff } from 'lucide-react'
import { Button } from './Button'
import { Card, CardBody } from './Card'
import { PageHeader } from './PageHeader'
import { DataTable } from './DataTable'
import { TableSkeleton } from './Skeleton'
import { Modal, Alert, FormField, inputClass } from './Modal'
import { Badge } from './Badge'
import { ApiClientError } from '../api/client'
import { useActiveUser } from '../context/UserContext'
import { useConfirm } from './ConfirmDialog'

export interface FieldConfig {
  name: string
  label: string
  type?: 'text' | 'number' | 'textarea' | 'select'
  required?: boolean
  options?: { value: string; label: string }[]
  placeholder?: string
  step?: string
}

interface MasterCrudProps<T extends { id: string; is_active: boolean }> {
  title: string
  subtitle: string
  icon?: LucideIcon
  fields: FieldConfig[]
  columns: { key: string; label: string; render?: (row: T) => ReactNode }[]
  listFn: () => Promise<T[]>
  createFn: (data: Record<string, unknown>) => Promise<T>
  updateFn: (id: string, data: Record<string, unknown>) => Promise<T>
  deleteFn: (id: string) => Promise<void>
  toForm?: (row: T) => Record<string, string>
  fromForm?: (form: Record<string, string>) => Record<string, unknown>
  validate?: (form: Record<string, string>) => string | null
  onFieldChange?: (name: string, value: string, form: Record<string, string>) => Record<string, string>
}

export function MasterCrud<T extends { id: string; is_active: boolean }>({
  title,
  subtitle,
  icon = Layers,
  fields,
  columns,
  listFn,
  createFn,
  updateFn,
  deleteFn,
  toForm,
  fromForm,
  validate,
  onFieldChange,
}: MasterCrudProps<T>) {
  const { isAdmin } = useActiveUser()
  const confirm = useConfirm()
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<T | null>(null)
  const [form, setForm] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setRows(await listFn())
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [listFn])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(Object.fromEntries(fields.map((f) => [f.name, ''])))
    setModalOpen(true)
  }

  const openEdit = (row: T) => {
    setEditing(row)
    setForm(toForm ? toForm(row) : (row as unknown as Record<string, string>))
    setModalOpen(true)
  }

  const handleInputChange = (name: string, value: string) => {
    if (onFieldChange) {
      setForm(onFieldChange(name, value, form))
    } else {
      setForm({ ...form, [name]: value })
    }
  }

  const handleSave = async () => {
    setError('')
    if (validate) {
      const valError = validate(form)
      if (valError) {
        setError(valError)
        return
      }
    }
    setSaving(true)
    try {
      const payload = fromForm ? fromForm(form) : form
      if (editing) {
        await updateFn(editing.id, payload)
        if (!isAdmin) {
          alert('Change request submitted! Since you are signed in as an Employee, changes are not updated immediately and have been routed to the Governance → Approvals section for Administrator approval.')
        }
      } else {
        await createFn(payload)
      }
      setModalOpen(false)
      await load()
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : (e instanceof Error ? e.message : 'Save failed'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (row: T) => {
    const ok = await confirm({
      title: `Deactivate ${title}?`,
      message: 'This record will be marked inactive and will no longer be available for selection.',
      confirmText: 'Deactivate',
      tone: 'warning',
      icon: PowerOff,
    })
    if (!ok) return
    try {
      await deleteFn(row.id)
      await load()
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Delete failed')
    }
  }

  const tableColumns = [
    ...columns,
    {
      key: 'status',
      label: 'Status',
      render: (row: Record<string, unknown>) => (
        <Badge label={(row.is_active as boolean) ? 'active' : 'inactive'} />
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (row: Record<string, unknown>) => (
        <div className="flex gap-1">
          <button
            onClick={() => openEdit(row as T)}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
            title="Edit Record"
          >
            <Pencil size={16} />
          </button>
          {isAdmin && (row.is_active as boolean) && (
            <button
              onClick={() => handleDelete(row as T)}
              className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-amber-600"
              title="Deactivate Record"
            >
              <PowerOff size={16} />
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader icon={icon} title={title} description={subtitle}>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={load} disabled={loading} title="Reload records">
              <RefreshCw size={16} className={loading ? 'animate-spin text-brand-600' : ''} />
            </Button>
            {isAdmin && (
              <Button size="sm" onClick={openCreate}>
                <Plus size={16} /> Add New
              </Button>
            )}
          </div>
      </PageHeader>
      <Card>
      <CardBody>
        {error && !modalOpen && <Alert message={error} />}
        {loading ? (
          <TableSkeleton rows={6} columns={Math.min(columns.length + 1, 6)} />
        ) : (
          <DataTable
            columns={tableColumns as { key: string; label: string; render?: (row: Record<string, unknown>) => ReactNode }[]}
            rows={rows as unknown as Record<string, unknown>[]}
          />
        )}
      </CardBody>

      <Modal
        open={modalOpen}
        title={editing ? `Edit ${title}` : `New ${title}`}
        onClose={() => setModalOpen(false)}
        wide={fields.length > 4}
        footer={
          <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        }
      >
        {error && modalOpen && <div className="mb-4"><Alert message={error} /></div>}
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          {fields.map((f) => (
            <FormField key={f.name} label={f.label} required={f.required}>
              {f.type === 'textarea' ? (
                <textarea
                  className={`${inputClass} min-h-[80px]`}
                  value={form[f.name] ?? ''}
                  onChange={(e) => handleInputChange(f.name, e.target.value)}
                  placeholder={f.placeholder}
                />
              ) : f.type === 'select' ? (
                <select
                  className={inputClass}
                  value={form[f.name] ?? ''}
                  onChange={(e) => handleInputChange(f.name, e.target.value)}
                >
                  <option value="">Select…</option>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type ?? 'text'}
                  step={f.step}
                  className={inputClass}
                  value={form[f.name] ?? ''}
                  onChange={(e) => handleInputChange(f.name, e.target.value)}
                  placeholder={f.placeholder}
                />
              )}
            </FormField>
          ))}
        </div>
      </Modal>
      </Card>
    </div>
  )
}
