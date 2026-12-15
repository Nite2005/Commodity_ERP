import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, RefreshCw, Download, FileCheck, Lock, Upload, ShieldCheck, History, Power, PowerOff, Building2 } from 'lucide-react'
import { mastersApi, ApiClientError } from '../../api/client'
import type { CustomerType, Party } from '../../types'
import { useSelectedCompany } from '../../context/SelectedCompanyContext'
import { Card, CardBody } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { Button } from '../../components/Button'
import { DataTable } from '../../components/DataTable'
import { Modal, FormField, inputClass, Alert } from '../../components/Modal'
import { Badge } from '../../components/Badge'
import { ChangeLogModal } from '../../components/ChangeLogModal'
import { TableSkeleton } from '../../components/Skeleton'
import { BulkImportModal } from '../../components/BulkImportModal'
import { useActiveUser } from '../../context/UserContext'
import { useConfirm } from '../../components/ConfirmDialog'

const emptyForm = () => ({
  name: '',
  short_name: '',
  customer_type: 'BOTH' as CustomerType,
  gst_tin: '',
  address_line: '',
  city: '',
  state: '',
  pincode: '',
  mobile: '',
  designation: '',
  account_no: '',
  bank_name: '',
  ifsc_code: '',
})

export function PartiesPage() {
  const { company } = useSelectedCompany()
  const { isAdmin, currentUser } = useActiveUser()
  const confirm = useConfirm()
  const [rows, setRows] = useState<Party[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [editing, setEditing] = useState<Party | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [chequeFile, setChequeFile] = useState<File | null>(null)
  const [chequeLoading, setChequeLoading] = useState(false)
  const [chequeMsg, setChequeMsg] = useState('')
  const [historyParty, setHistoryParty] = useState<Party | null>(null)

  const load = useCallback(async () => {
    if (!company) {
      setRows([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      setRows(await mastersApi.parties.list({ companyId: company.id }))
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Load failed')
    } finally {
      setLoading(false)
    }
  }, [company])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    if (!isAdmin) return
    setEditing(null)
    setForm(emptyForm())
    setChequeFile(null)
    setChequeMsg('')
    setModalOpen(true)
  }

  const openEdit = (row: Party) => {
    setEditing(row)
    setChequeFile(null)
    setChequeMsg('')
    setForm({
      name: row.name,
      short_name: row.short_name,
      customer_type: row.customer_type,
      gst_tin: row.gst_tin ?? '',
      address_line: row.address_line,
      city: row.city,
      state: row.state,
      pincode: row.pincode,
      mobile: row.mobile ?? '',
      designation: row.designation ?? '',
      account_no: row.account_no ?? '',
      bank_name: row.bank_name ?? '',
      ifsc_code: row.ifsc_code ?? '',
    })
    setModalOpen(true)
  }

  const handleUploadCheque = async () => {
    if (!editing || !chequeFile) return
    setChequeLoading(true)
    setChequeMsg('')
    try {
      await mastersApi.parties.uploadCheque(editing.id, chequeFile)
      setChequeMsg('Cancelled cheque successfully uploaded to secured vault!')
      setChequeFile(null)
      await load()
      // Refresh editing party
      const updated = await mastersApi.parties.list({ companyId: company?.id })
      const match = updated.find((p) => p.id === editing.id)
      if (match) setEditing(match)
    } catch (e) {
      setChequeMsg(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setChequeLoading(false)
    }
  }

  const handleDownloadCheque = async () => {
    if (!editing) return
    setChequeLoading(true)
    try {
      const blob = await mastersApi.parties.downloadCheque(
        editing.id,
        currentUser?.role || (isAdmin ? 'ADMIN' : 'EMPLOYEE'),
      )
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = editing.cancelled_cheque_filename || `cheque_${editing.party_code}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (e) {
      setChequeMsg(e instanceof Error ? e.message : 'Download failed')
    } finally {
      setChequeLoading(false)
    }
  }

  const handleDeleteCheque = async () => {
    if (!isAdmin) {
      setChequeMsg('Access Denied: Employees can only view cancelled cheques. Deletion is restricted to Administrators.')
      return
    }
    if (!editing) return
    const ok = await confirm({
      title: 'Remove cancelled cheque?',
      message: 'The uploaded cancelled cheque will be permanently removed from the vault for this party.',
      confirmText: 'Remove',
    })
    if (!ok) return
    setChequeLoading(true)
    try {
      await mastersApi.parties.deleteCheque(editing.id, currentUser?.role || 'ADMIN')
      setChequeMsg('Cheque removed from vault')
      await load()
      const updated = await mastersApi.parties.list({ companyId: company?.id })
      const match = updated.find((p) => p.id === editing.id)
      if (match) setEditing(match)
    } catch (e) {
      setChequeMsg(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setChequeLoading(false)
    }
  }

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }))

  const save = async () => {
    if (!company) {
      setError('Select a company in Company Master first.')
      return
    }
    setSaving(true)
    setError('')
    const payload = {
      company_id: company.id,
      name: form.name,
      short_name: form.short_name,
      customer_type: form.customer_type,
      gst_tin: form.gst_tin || null,
      address_line: form.address_line,
      city: form.city,
      state: form.state,
      pincode: form.pincode,
      mobile: form.mobile || null,
      designation: form.designation || null,
      account_no: form.account_no || null,
      bank_name: form.bank_name || null,
      ifsc_code: form.ifsc_code || null,
    }
    try {
      if (editing) {
        const res = await mastersApi.parties.update(editing.id, payload)
        if (!isAdmin || res.has_pending_approval) {
          alert('Change request submitted! Since you are signed in as an Employee, changes are not updated immediately and have been routed to the Governance → Approvals section for Administrator approval.')
        }
      } else {
        const created = await mastersApi.parties.create(payload)
        if (chequeFile) {
          try {
            await mastersApi.parties.uploadCheque(created.id, chequeFile)
          } catch (uploadErr) {
            setModalOpen(false)
            await load()
            alert(
              uploadErr instanceof Error
                ? `Party saved, but document upload failed: ${uploadErr.message}`
                : 'Party saved, but document upload failed.',
            )
            return
          }
        }
      }
      setChequeFile(null)
      setModalOpen(false)
      await load()
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (id: string, isActive: boolean) => {
    if (isActive) {
      const ok = await confirm({
        title: 'Deactivate party?',
        message: 'This party will be marked inactive. You can reactivate it at any time.',
        confirmText: 'Deactivate',
        tone: 'warning',
        icon: PowerOff,
      })
      if (!ok) return
    }
    try {
      await mastersApi.parties.toggleStatus(id)
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to toggle status')
    }
  }

  const handleDelete = async (id: string) => {
    const confirmed = await confirm({
      title: 'Delete party permanently?',
      message: isAdmin
        ? 'This party will be permanently deleted. This action cannot be undone.'
        : 'A permanent deletion request will be sent to an Administrator for approval.',
      confirmText: isAdmin ? 'Delete' : 'Request deletion',
    })
    if (!confirmed) return
    try {
      const res = await mastersApi.parties.remove(id, true)
      if (res && res.detail && res.detail.includes('approval')) {
        alert(
          'Deletion request submitted for supervisor approval! Since you are signed in as an Employee, permanent deletion requires Administrator authorization in Governance → Approvals.'
        )
      } else if (!isAdmin) {
        alert(
          'Deletion request submitted for supervisor approval! Since you are signed in as an Employee, permanent deletion requires Administrator authorization in Governance → Approvals.'
        )
      }
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to delete party')
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        icon={Building2}
        title="Party"
        description={
          company
            ? `Parties for ${company.name}`
            : 'Clients and counterparties linked to the selected company'
        }
      >
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={load} disabled={loading} title="Reload parties">
              <RefreshCw size={16} className={loading ? 'animate-spin text-brand-600' : ''} />
            </Button>
            {isAdmin && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setImportModalOpen(true)}
                  disabled={!company}
                  title="Import parties from file (.xlsx, .csv, .json, etc.)"
                >
                  <Upload size={16} /> Import
                </Button>
                <Button size="sm" onClick={openCreate} disabled={!company}>
                  <Plus size={16} /> Add Party
                </Button>
              </>
            )}
          </div>
      </PageHeader>
      <Card>
      <CardBody>
        {!company && !loading && (
          <Alert message="Select a company in Masters → Company (checkbox), then add parties." />
        )}
        {company && (
          <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Working company:{' '}
            <span className="font-semibold text-slate-800">{company.name}</span>
            {' · '}
            <Link to="/masters/companies" className="text-brand-600 hover:underline">
              Change in Company Master
            </Link>
          </div>
        )}

        {error && !modalOpen && <Alert message={error} />}

        {loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : (
          <DataTable
            mobileTitleKey="name"
            columns={[
              { key: 'party_code', label: 'Code' },
              {
                key: 'name',
                label: 'Party Name',
                render: (r) => (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-slate-900">{r.name as string}</span>
                    {(r as unknown as Party).has_pending_approval && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        ⏳ Pending Approval
                      </span>
                    )}
                  </div>
                ),
              },
              { key: 'short_name', label: 'Short Name' },
              { key: 'gst_tin', label: 'GST No.', render: (r) => (r.gst_tin as string) || '—' },
              {
                key: 'address',
                label: 'Address',
                render: (r) => {
                  const p = r as unknown as Party
                  const full =
                    [p.address_line, p.city, p.state].filter(Boolean).filter((s) => s !== 'N/A').join(', ') ||
                    p.address_line ||
                    p.city ||
                    '—'
                  return (
                    <span className="truncate max-w-[200px] inline-block" title={full}>
                      {full}
                    </span>
                  )
                },
              },
              {
                key: 'contact_no',
                label: 'Contact No.',
                render: (r) => {
                  const p = r as unknown as Party
                  return p.mobile || p.phone || '—'
                },
              },
              {
                key: 'designation',
                label: 'Designation',
                render: (r) => ((r as unknown as Party).designation as string) || '—',
              },
              {
                key: 'bank_name',
                label: 'Bank Name',
                render: (r) => ((r as unknown as Party).bank_name as string) || '—',
              },
              {
                key: 'account_no',
                label: 'Account No.',
                render: (r) => ((r as unknown as Party).account_no as string) || '—',
              },
              {
                key: 'ifsc_code',
                label: 'IFSC',
                render: (r) => ((r as unknown as Party).ifsc_code as string) || '—',
              },
              {
                key: 'status',
                label: 'Status',
                render: (r) => (
                  <Badge label={(r.is_active as boolean) ? 'active' : 'inactive'} />
                ),
              },
              {
                key: 'actions',
                label: '',
                render: (r) => {
                  const party = r as unknown as Party
                  return (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setHistoryParty(party)}
                        className="rounded p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
                        title="View Change Log & Supervisor Approvals"
                      >
                        <History size={16} />
                      </button>
                      <button
                        onClick={() => openEdit(party)}
                        className="rounded p-1.5 text-slate-400 hover:text-brand-600 transition-colors"
                        title="Edit Party"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => handleToggleStatus(party.id, party.is_active)}
                        className={`rounded p-1.5 transition-colors ${
                          party.is_active
                            ? 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                        }`}
                        title={party.is_active ? 'Click to Deactivate' : 'Click to Activate'}
                      >
                        {party.is_active ? <PowerOff size={16} /> : <Power size={16} />}
                      </button>
                      <button
                        onClick={() => handleDelete(party.id)}
                        className="rounded p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Permanently Delete Party"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )
                },
              },
            ]}
            rows={rows as unknown as Record<string, unknown>[]}
          />
        )}
      </CardBody>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Party' : 'New Party'}
        onClose={() => setModalOpen(false)}
        wide
        footer={
          <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        }
      >
        {error && modalOpen && (
          <div className="mb-4">
            <Alert message={error} />
          </div>
        )}
        {editing && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="font-semibold text-amber-800">Multi-Gate Supervisor Authorization Policy</p>
                <button
                  type="button"
                  onClick={() => setHistoryParty(editing)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 shadow-xs"
                >
                  <History size={12} /> View Change Log
                </button>
              </div>
              <p className="text-amber-700 mt-0.5">
                Edits to sensitive master records (Bank Account, IFSC, GST-TIN, Party Legal Name) are automatically staged and routed to Supervisors (Kannu / Kanha) in Governance → Approvals for verification before taking final effect.
              </p>
              {editing.has_pending_approval && (
                <p className="mt-1 font-medium text-amber-900 bg-amber-100/80 px-2 py-0.5 rounded inline-block">
                  ⏳ This party currently has pending changes awaiting supervisor review.
                </p>
              )}
            </div>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Company">
            <input className={inputClass} value={company?.name ?? ''} disabled />
          </FormField>
          <FormField label="Party Name" required>
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              required
            />
          </FormField>
          <FormField label="Short Name" required>
            <input
              className={inputClass}
              value={form.short_name}
              onChange={(e) => set('short_name', e.target.value)}
              required
            />
          </FormField>
          <FormField label="GST No.">
            <input
              className={inputClass}
              value={form.gst_tin}
              onChange={(e) => set('gst_tin', e.target.value)}
              placeholder="15 char GSTIN"
            />
          </FormField>
          <FormField label="Address" required>
            <input
              className={inputClass}
              value={form.address_line}
              onChange={(e) => set('address_line', e.target.value)}
              placeholder="Street / area (e.g. MI Road)"
              required
            />
          </FormField>
          <FormField label="City" required>
            <input
              className={inputClass}
              value={form.city}
              onChange={(e) => set('city', e.target.value)}
              placeholder="City"
              required
            />
          </FormField>
          <FormField label="State" required>
            <input
              className={inputClass}
              value={form.state}
              onChange={(e) => set('state', e.target.value)}
              placeholder="State"
              required
            />
          </FormField>
          <FormField label="Pincode" required>
            <input
              className={inputClass}
              value={form.pincode}
              onChange={(e) => set('pincode', e.target.value)}
              placeholder="6-digit pincode"
              maxLength={6}
              required
            />
          </FormField>
          <FormField label="Contact No.">
            <input
              className={inputClass}
              value={form.mobile}
              onChange={(e) => set('mobile', e.target.value)}
              placeholder="Phone or mobile number"
            />
          </FormField>
          <FormField label="Designation">
            <input
              className={inputClass}
              value={form.designation}
              onChange={(e) => set('designation', e.target.value)}
            />
          </FormField>
          <FormField label="Bank Name">
            <input
              className={inputClass}
              value={form.bank_name}
              onChange={(e) => set('bank_name', e.target.value)}
              placeholder="e.g. HDFC Bank"
            />
          </FormField>
          <FormField label="Account No.">
            <input
              className={inputClass}
              value={form.account_no}
              onChange={(e) => set('account_no', e.target.value)}
            />
          </FormField>
          <FormField label="IFSC">
            <input
              className={inputClass}
              value={form.ifsc_code}
              onChange={(e) => set('ifsc_code', e.target.value)}
            />
          </FormField>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="rounded-full bg-slate-200 p-1 text-slate-700">
                <Lock size={15} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Secured Document Vault — Canceled Cheque
                </h4>
                <p className="text-[11px] text-slate-500">
                  {editing
                    ? 'Required by clients for payment processing. Access restricted to authorized profiles.'
                    : 'Optional — select a cancelled cheque now; it uploads when you save the party.'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
              <Lock size={10} /> RESTRICTED
            </span>
          </div>

          {chequeMsg && (
            <div className="mb-3 text-xs font-medium text-brand-700 bg-brand-50 p-2 rounded">
              {chequeMsg}
            </div>
          )}

          {editing?.cancelled_cheque_filename ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
              <div className="flex items-center gap-2">
                <FileCheck className="text-emerald-600" size={18} />
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">
                    {editing.cancelled_cheque_filename}
                  </span>
                  <span className="text-[10px] text-emerald-700 font-medium">
                    Verified cheque image on file in secured storage
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleDownloadCheque}
                  disabled={chequeLoading}
                >
                  <Download size={14} className="mr-1" />
                  Download / View
                </Button>
                {isAdmin && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleDeleteCheque}
                    disabled={chequeLoading}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    title="Delete cheque (Admin only)"
                  >
                    <Trash2 size={14} />
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center">
              <p className="text-xs text-slate-600 mb-2">
                {editing
                  ? 'No canceled cheque uploaded for this party.'
                  : chequeFile
                    ? `Selected: ${chequeFile.name}`
                    : 'Attach cancelled cheque (image or PDF).'}
              </p>
              <div className="flex items-center justify-center gap-2">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setChequeFile(e.target.files?.[0] || null)}
                  className="text-xs file:mr-2 file:rounded file:border-0 file:bg-slate-200 file:px-2.5 file:py-1 file:text-xs file:font-semibold hover:file:bg-slate-300"
                />
                {editing && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleUploadCheque}
                    disabled={!chequeFile || chequeLoading}
                  >
                    <Upload size={14} className="mr-1" />
                    {chequeLoading ? 'Uploading…' : 'Upload to Vault'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ChangeLogModal
        open={Boolean(historyParty)}
        onClose={() => setHistoryParty(null)}
        entityId={historyParty?.id ?? null}
        entityName={historyParty?.name ?? ''}
        entityType="PARTY"
      />

      <BulkImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Import Parties"
        entityType="Party"
        onImport={(items) => mastersApi.parties.bulkCreate(company!.id, items)}
        onSuccess={load}
      />
    </Card>
    </div>
  )
}
