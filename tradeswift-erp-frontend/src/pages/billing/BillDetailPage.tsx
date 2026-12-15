import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Printer, Download } from 'lucide-react'
import { billsApi, ApiClientError } from '../../api/client'
import type { BillDetail } from '../../types'
import { TaxInvoice } from '../../components/TaxInvoice'
import { Button } from '../../components/Button'
import { Alert } from '../../components/Modal'
import { downloadInvoicePdf } from '../../lib/invoicePdf'

export function BillDetailPage() {
  const { id } = useParams()
  const [bill, setBill] = useState<BillDetail | null>(null)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!id) return
    billsApi
      .get(id)
      .then(setBill)
      .catch((e) => setError(e instanceof ApiClientError ? e.message : 'Failed to load bill'))
  }, [id])

  const handlePrint = () => window.print()

  const handleDownload = async () => {
    if (!bill) return
    setDownloading(true)
    setError('')
    try {
      await downloadInvoicePdf(bill)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to download invoice PDF')
    } finally {
      setDownloading(false)
    }
  }

  if (error && !bill) {
    return (
      <div className="mx-auto max-w-3xl">
        <Alert message={error} />
      </div>
    )
  }

  if (!bill) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading invoice…</div>
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 print:max-w-none print:space-y-0">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          to="/billing"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-brand-600"
        >
          <ArrowLeft size={16} /> Back to Bills
        </Link>
        <div className="flex flex-wrap gap-2">
          {error && <span className="self-center text-sm text-red-600">{error}</span>}
          <Button variant="secondary" onClick={handleDownload} disabled={downloading}>
            <Download size={16} />
            {downloading ? 'Downloading…' : 'Download PDF'}
          </Button>
          <Button onClick={handlePrint}>
            <Printer size={16} /> Print Invoice
          </Button>
        </div>
      </div>

      <TaxInvoice bill={bill} />
    </div>
  )
}
