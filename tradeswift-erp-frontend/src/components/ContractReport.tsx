import type { ContractDetail } from '../types'
import { formatDateDmy } from '../lib/dates'
import { formatInr, formatNum } from '../lib/invoice'

function formatQty(value: number | string): string {
  return Number(value).toLocaleString('en-IN', { maximumFractionDigits: 3 })
}

interface ContractReportProps {
  contract: ContractDetail
}

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="border-b border-slate-100 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-slate-900 whitespace-pre-wrap">{value ?? '—'}</div>
    </div>
  )
}

function formatBankDetails(
  bankName?: string | null,
  accountNo?: string | null,
  ifsc?: string | null,
): string | null {
  const parts: string[] = []
  if (bankName?.trim()) parts.push(bankName.trim())
  if (accountNo?.trim()) parts.push(`A/c ${accountNo.trim()}`)
  if (ifsc?.trim()) parts.push(`IFSC ${ifsc.trim()}`)
  return parts.length ? parts.join(' · ') : null
}

function PartyBlock({
  title,
  name,
  address,
  gstTin,
  bankName,
  accountNo,
  ifscCode,
}: {
  title: string
  name?: string | null
  address?: string | null
  gstTin?: string | null
  bankName?: string | null
  accountNo?: string | null
  ifscCode?: string | null
}) {
  const bank = formatBankDetails(bankName, accountNo, ifscCode)
  return (
    <section>
      <h2 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">{title}</h2>
      <Field label="Name" value={name} />
      <Field label="Address" value={address} />
      <Field label="GSTIN" value={gstTin} />
      <Field label="Bank Details" value={bank} />
    </section>
  )
}

export function ContractReport({ contract }: ContractReportProps) {
  const companyName = contract.company_name || 'Trading Company'
  const companyAddress = contract.company_address || ''
  const companyGstin = contract.company_gstin || ''
  const companyPhone = contract.company_phone || ''

  const qtyLow = formatQty(contract.qty_low)
  const qtyHigh = formatQty(contract.qty_high)
  const qty = `${qtyLow === qtyHigh ? qtyLow : `${qtyLow} – ${qtyHigh}`} ${contract.qty_unit}`

  const currency = contract.currency || 'INR'
  const rateAmount =
    currency === 'INR' ? formatInr(contract.rate) : `${currency} ${formatNum(contract.rate)}`
  const rate = `${rateAmount} / ${contract.rate_unit || contract.qty_unit}`

  const deliveryFrom = formatDateDmy(contract.despatch_from)
  const deliveryTo = formatDateDmy(contract.despatch_to)
  const deliveryDates =
    deliveryFrom === deliveryTo ? deliveryFrom : `${deliveryFrom} to ${deliveryTo}`

  return (
    <article
      id="contract-report"
      className="mx-auto max-w-[210mm] bg-white text-slate-900 shadow-lg ring-1 ring-slate-200 print:shadow-none print:ring-0"
    >
      <header className="border-b-4 border-brand-600 bg-gradient-to-r from-slate-900 to-slate-800 px-8 py-6 text-white print:bg-slate-900 print:text-white">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: '#fcd34d' }}
            >
              Physical Commodity Trading Contract
            </div>
            <div
              className="mt-1 text-2xl font-bold tracking-tight"
              style={{ color: '#ffffff' }}
            >
              {companyName}
            </div>
            <div className="mt-2 max-w-md text-sm leading-relaxed" style={{ color: '#cbd5e1' }}>
              {companyAddress && <p style={{ color: '#cbd5e1' }}>{companyAddress}</p>}
              {companyGstin && (
                <p style={{ color: '#cbd5e1' }}>
                  GSTIN: <span className="font-mono" style={{ color: '#ffffff' }}>{companyGstin}</span>
                </p>
              )}
              {companyPhone && (
                <p style={{ color: '#cbd5e1' }}>
                  Phone: <span style={{ color: '#ffffff' }}>{companyPhone}</span>
                </p>
              )}
            </div>
          </div>
          <div className="text-right" style={{ color: '#ffffff' }}>
            <div className="inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold uppercase tracking-widest text-white">
              Contract Note
            </div>
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-end gap-3">
                <dt style={{ color: '#94a3b8' }}>Contract No.</dt>
                <dd className="font-mono font-semibold" style={{ color: '#ffffff' }}>
                  {contract.contract_no}
                </dd>
              </div>
              <div className="flex justify-end gap-3">
                <dt style={{ color: '#94a3b8' }}>Date</dt>
                <dd className="font-semibold" style={{ color: '#ffffff' }}>
                  {formatDateDmy(contract.contract_date)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </header>

      <div className="px-8 py-6">
        <div className="grid gap-6 border-b border-slate-200 pb-6 sm:grid-cols-2">
          <PartyBlock
            title="Seller"
            name={contract.seller_name}
            address={contract.seller_address}
            gstTin={contract.seller_gst_tin}
            bankName={contract.seller_bank_name}
            accountNo={contract.seller_account_no}
            ifscCode={contract.seller_ifsc_code}
          />
          <PartyBlock
            title="Buyer"
            name={contract.buyer_name}
            address={contract.buyer_address}
            gstTin={contract.buyer_gst_tin}
            bankName={contract.buyer_bank_name}
            accountNo={contract.buyer_account_no}
            ifscCode={contract.buyer_ifsc_code}
          />
        </div>

        <div className="mt-6 grid gap-6 border-b border-slate-200 pb-6 sm:grid-cols-2">
          <section>
            <h2 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Ship To Details
            </h2>
            <Field label="Ship To" value={contract.ship_to_details} />
            {contract.is_nominee && <Field label="Nominee" value="Yes" />}
          </section>
          <section>
            <h2 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Commodity
            </h2>
            <Field label="Commodity" value={contract.commodity_name} />
            <Field label="Short Name" value={contract.commodity_short_name} />
            {contract.quality_allowance && (
              <Field label="Quality Allowance" value={contract.quality_allowance} />
            )}
          </section>
        </div>

        <section className="mt-6 border-b border-slate-200 pb-6">
          <h2 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Contract Terms
          </h2>
          <div className="grid gap-x-6 sm:grid-cols-2">
            <Field label="Qty" value={qty} />
            <Field label="Rate" value={rate} />
            <Field label="Delivery Dates" value={deliveryDates} />
            <Field label="Payment Terms" value={contract.payment_term_name} />
          </div>
        </section>

        {contract.notes && (
          <div className="mt-6 border-b border-slate-200 pb-6">
            <h2 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Operational Remarks & Deal Notes
            </h2>
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50 p-3 rounded border border-slate-100">
              {contract.notes}
            </p>
          </div>
        )}

        <footer className="mt-10 border-t border-slate-200 pt-6">
          <div className="grid gap-8 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-400">Seller acknowledgement</p>
              <div className="mt-12 border-t border-slate-300 pt-1 text-xs text-slate-500">
                Authorised Signatory
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-slate-400">Buyer acknowledgement</p>
              <div className="mt-12 border-t border-slate-300 pt-1 text-xs text-slate-500 sm:ml-auto sm:w-48">
                Authorised Signatory
              </div>
            </div>
          </div>
          <p className="mt-8 text-center text-[10px] text-slate-400">
            Contract note generated for {companyName}
            {companyPhone ? ` · Contact: ${companyPhone}` : ''}
          </p>
        </footer>
      </div>
    </article>
  )
}
