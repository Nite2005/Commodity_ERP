import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, Printer, FileText } from 'lucide-react'
import { contractsApi, ApiClientError } from '../../api/client'
import type { ContractDetail } from '../../types'
import { Card, CardBody, CardHeader } from '../../components/Card'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { FormField, inputClass, Alert } from '../../components/Modal'
import { formatDateDmy } from '../../lib/dates'
import { downloadContractReportPdf } from '../../lib/contractPdf'
import { ContractReport } from '../../components/ContractReport'
import { useActiveUser } from '../../context/UserContext'

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-50 py-2.5 text-sm last:border-0">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="font-medium text-slate-900 text-right max-w-[65%] whitespace-pre-wrap break-words">
        {value ?? '—'}
      </span>
    </div>
  )
}

export function ContractDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { isAdmin } = useActiveUser()
  const [contract, setContract] = useState<ContractDetail | null>(null)
  const [error, setError] = useState('')
  const [finalQty, setFinalQty] = useState('')
  const [closing, setClosing] = useState(false)
  const [closeMsg, setCloseMsg] = useState('')
  const [downloading, setDownloading] = useState(false)

  const load = async () => {
    if (!id) return
    try {
      const c = await contractsApi.get(id)
      setContract(c)
      setFinalQty(String(c.final_qty ?? c.qty_high))
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Failed to load')
    }
  }

  useEffect(() => {
    load()
  }, [id])

  const handleClose = async () => {
    if (!id || !contract) return
    const num = Number(finalQty)
    if (isNaN(num) || num <= 0) {
      setCloseMsg('Final Quantity must be a valid positive number greater than 0.')
      return
    }

    const fulfilled = Number(contract.fulfilled_qty || 0)
    const billed = Number(contract.billed_qty || 0)
    const committed = Math.max(fulfilled, billed)
    if (committed > 0 && num < committed) {
      const type = fulfilled > 0 && billed > 0 ? 'delivered/billed' : fulfilled > 0 ? 'delivered' : 'billed'
      setCloseMsg(
        `Final Quantity (${num} ${contract.qty_unit}) cannot be less than already ${type} quantity (${committed} ${contract.qty_unit}).`
      )
      return
    }

    setClosing(true)
    setCloseMsg('')
    try {
      await contractsApi.close(id, num)
      setCloseMsg('Contract closed with final quantity set.')
      await load()
    } catch (e) {
      setCloseMsg(e instanceof ApiClientError ? e.message : 'Closure failed')
    } finally {
      setClosing(false)
    }
  }

  const handleDownload = async () => {
    if (!contract) return
    setDownloading(true)
    setError('')
    try {
      await downloadContractReportPdf(contract)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to download contract note')
    } finally {
      setDownloading(false)
    }
  }

  if (error && !contract) return <Alert message={error} />
  if (!contract) return <div className="py-12 text-center text-slate-500">Loading…</div>

  return (
    <div className="mx-auto max-w-5xl space-y-6 print:max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          to="/contracts"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft size={16} /> Back to contracts
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {error && <span className="text-sm text-red-600">{error}</span>}
          <Button variant="secondary" size="sm" onClick={handleDownload} disabled={downloading}>
            <Download size={16} />
            {downloading ? 'Downloading…' : 'Download Note'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer size={16} /> Print
          </Button>
          {isAdmin && contract.status !== 'CANCELLED' && id && (
            <Link to={`/contracts/${id}/edit`}>
              <Button size="sm" variant="secondary">
                Edit
              </Button>
            </Link>
          )}
          <Badge label={contract.status} />
        </div>
      </div>

      {closeMsg && (
        <div className="print:hidden">
          <Alert message={closeMsg} type={closeMsg.includes('failed') ? 'error' : 'success'} />
        </div>
      )}

      <div className="print:hidden">
        <div className="mb-2">
          <h2 className="text-2xl font-bold text-slate-900">Contract #{contract.contract_no}</h2>
          <p className="text-slate-500">
            {formatDateDmy(contract.contract_date)} · {contract.contract_type}
          </p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className={isAdmin && contract.status !== 'CANCELLED' && contract.status !== 'CLOSED' ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <CardHeader title="Contract Details" />
            <CardBody className="grid gap-0 sm:grid-cols-2 sm:gap-x-8">
              <div>
                <Row label="Company" value={contract.company_name} />
                <Row label="Seller" value={contract.seller_name} />
                <Row label="Seller Address" value={contract.seller_address} />
                <Row label="Seller GSTIN" value={contract.seller_gst_tin} />
                <Row
                  label="Seller Bank"
                  value={
                    [contract.seller_bank_name, contract.seller_account_no && `A/c ${contract.seller_account_no}`, contract.seller_ifsc_code && `IFSC ${contract.seller_ifsc_code}`]
                      .filter(Boolean)
                      .join(' · ') || null
                  }
                />
                <Row label="Buyer" value={contract.buyer_name} />
                <Row label="Buyer Address" value={contract.buyer_address} />
                <Row label="Buyer GSTIN" value={contract.buyer_gst_tin} />
                <Row
                  label="Buyer Bank"
                  value={
                    [contract.buyer_bank_name, contract.buyer_account_no && `A/c ${contract.buyer_account_no}`, contract.buyer_ifsc_code && `IFSC ${contract.buyer_ifsc_code}`]
                      .filter(Boolean)
                      .join(' · ') || null
                  }
                />
                <Row label="Ship To" value={contract.ship_to_details} />
                <Row label="Commodity" value={contract.commodity_name} />
                <Row label="Short Name" value={contract.commodity_short_name} />
              </div>
              <div>
                <Row
                  label="Qty Range"
                  value={`${contract.qty_low} – ${contract.qty_high} ${contract.qty_unit}`}
                />
                <Row
                  label="Final Qty"
                  value={
                    contract.final_qty != null
                      ? `${contract.final_qty} ${contract.qty_unit}`
                      : '—'
                  }
                />
                <Row
                  label="Fulfilled Qty"
                  value={`${contract.fulfilled_qty ?? 0} ${contract.qty_unit}`}
                />
                <Row
                  label="Billed Qty"
                  value={`${contract.billed_qty ?? 0} ${contract.qty_unit}`}
                />
                <Row label="Rate" value={String(contract.rate)} />
                <Row label="Tax" value={contract.tax_name} />
                <Row label="Payment Term" value={contract.payment_term_name} />
                <Row
                  label="Despatch"
                  value={`${formatDateDmy(contract.despatch_from)} → ${formatDateDmy(contract.despatch_to)}`}
                />
              </div>
            </CardBody>
          </Card>

          {isAdmin && contract.status !== 'CANCELLED' && contract.status !== 'CLOSED' && (
            <Card>
              <CardHeader title="Contract Closure" subtitle="Final qty for billing" />
              <CardBody className="space-y-4">
                <FormField
                  label="Final Quantity"
                  hint={
                    Number(contract.fulfilled_qty || 0) > 0 || Number(contract.billed_qty || 0) > 0
                      ? `Must be at least ${Math.max(Number(contract.fulfilled_qty || 0), Number(contract.billed_qty || 0))} ${contract.qty_unit} (already delivered/billed)`
                      : 'Defaults to Qty High if not set'
                  }
                >
                  <input
                    type="number"
                    step="0.01"
                    min={Math.max(Number(contract.fulfilled_qty || 0), Number(contract.billed_qty || 0), 0.01)}
                    className={inputClass}
                    value={finalQty}
                    onChange={(e) => setFinalQty(e.target.value)}
                  />
                </FormField>
                <Button className="w-full" onClick={handleClose} disabled={closing}>
                  {closing ? 'Closing…' : 'Close Contract'}
                </Button>
              </CardBody>
            </Card>
          )}
        </div>

        {/* Operational Remarks & Deal Notes */}
        <Card className="mt-6 border-slate-200/80 shadow-sm">
          <CardHeader
            title="Operational Remarks & Deal Notes"
            subtitle="Specific loading instructions and transactional nuances linked to this contract"
          />
          <CardBody>
            {contract.notes ? (
              <div className="rounded-lg bg-amber-50/60 border border-amber-200/80 p-4 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed flex items-start gap-3">
                <div className="mt-0.5 rounded-full bg-amber-100 p-1.5 text-amber-700 shrink-0">
                  <FileText size={16} />
                </div>
                <div>
                  <div className="font-bold text-amber-950 mb-1">
                    Contract Dispatch / Loading Notes:
                  </div>
                  {contract.notes}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs italic text-slate-400 border border-dashed border-slate-200 rounded-lg">
                No operational remarks or specific loading instructions logged for this contract.
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Formal Contract Note rendered exclusively during Print */}
      <div className="print-only">
        <ContractReport contract={contract} />
      </div>
    </div>
  )
}
