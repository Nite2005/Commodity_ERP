import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import {
  Wallet,
  ArrowRight,
  FileCheck2,
  Calendar,
  Layers,
  Banknote,
  RefreshCw,
} from 'lucide-react'
import { contractsApi, ApiClientError } from '../../api/client'
import type { Contract, ContractDetail } from '../../types'
import { Button } from '../../components/Button'
import { Alert } from '../../components/Modal'
import { PageHeader } from '../../components/PageHeader'
import { Badge } from '../../components/Badge'
import { PartyLedgerPanel } from '../../components/PartyLedgerPanel'
import { formatDateDmy } from '../../lib/dates'

export function FinancialManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const contractIdParam = searchParams.get('contractId')

  const [contractsList, setContractsList] = useState<Contract[]>([])
  const [selectedContractId, setSelectedContractId] = useState<string>(contractIdParam || '')
  const [contractDetail, setContractDetail] = useState<ContractDetail | null>(null)

  const [loadingList, setLoadingList] = useState(true)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [error, setError] = useState('')

  // 1. Fetch available contracts list
  useEffect(() => {
    const fetchContracts = async () => {
      setLoadingList(true)
      try {
        const list = await contractsApi.list()
        setContractsList(list)
        if (contractIdParam) {
          setSelectedContractId(contractIdParam)
        } else if (list.length > 0) {
          setSelectedContractId(list[0].id)
          setSearchParams({ contractId: list[0].id }, { replace: true })
        }
      } catch (e) {
        setError(e instanceof ApiClientError ? e.message : 'Failed to load contracts')
      } finally {
        setLoadingList(false)
      }
    }
    fetchContracts()
  }, [])

  // 2. Load contract detail when selectedContractId changes
  useEffect(() => {
    if (!selectedContractId) return
    const fetchDetail = async () => {
      setLoadingDetail(true)
      setError('')
      try {
        const detail = await contractsApi.get(selectedContractId)
        setContractDetail(detail)
      } catch (e) {
        setError(e instanceof ApiClientError ? e.message : 'Failed to load contract financial details')
      } finally {
        setLoadingDetail(false)
      }
    }
    fetchDetail()
  }, [selectedContractId])

  const handleSelectContract = (id: string) => {
    setSelectedContractId(id)
    setSearchParams({ contractId: id })
  }

  const handleRefresh = async () => {
    setLoadingList(true)
    try {
      const list = await contractsApi.list()
      setContractsList(list)
      if (selectedContractId) {
        setLoadingDetail(true)
        const d = await contractsApi.get(selectedContractId)
        setContractDetail(d)
      }
    } catch {
      // ignore
    } finally {
      setLoadingList(false)
      setLoadingDetail(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        icon={Wallet}
        title="Financial Management"
        badge={
          <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
            Party Ledger &amp; Deal Audit
          </span>
        }
        description="Review counterparty financial exposure, live credit limits and contract breakdown."
      >
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap sm:shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={loadingList || loadingDetail}
            className="flex items-center justify-center px-2.5 shadow-xs"
            title="Reload financial details and contracts"
            aria-label="Reload financial details and contracts"
          >
            <RefreshCw size={14} className={loadingList || loadingDetail ? 'animate-spin text-brand-600' : ''} />
          </Button>
          {contractDetail && (
            <Link to={`/contracts/${contractDetail.id}`}>
              <Button variant="secondary" size="sm" className="text-brand-600 hover:text-brand-700 flex items-center gap-1.5 shadow-xs">
                <span>View Contract #{contractDetail.contract_no}</span>
                <ArrowRight size={14} />
              </Button>
            </Link>
          )}
        </div>
      </PageHeader>

      {error && <Alert message={error} />}

      {/* Contract Selector & Summary Bar */}
      <div className="flex flex-col items-stretch justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs md:flex-row md:items-center">
        <div className="flex w-full items-center gap-3 md:w-auto">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
            <FileCheck2 size={16} className="text-emerald-600" />
            Active Contract:
          </span>
          <select
            value={selectedContractId}
            onChange={(e) => handleSelectContract(e.target.value)}
            disabled={loadingList}
            className="w-full md:w-96 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
          >
            {contractsList.map((c) => (
              <option key={c.id} value={c.id}>
                #{c.contract_no} ({c.contract_type} · {c.status})
              </option>
            ))}
          </select>
        </div>

        {contractDetail && (
          <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap justify-end">
            <div className="flex items-center gap-1.5">
              <Calendar size={13} className="text-slate-400" />
              <span className="text-slate-400">Date:</span>
              <span className="font-semibold text-slate-800">
                {formatDateDmy(contractDetail.contract_date)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Banknote size={13} className="text-slate-400" />
              <span className="text-slate-400">Rate:</span>
              <span className="font-bold text-emerald-700 font-mono">
                ₹{contractDetail.rate}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Layers size={13} className="text-slate-400" />
              <span className="text-slate-400">Quantity:</span>
              <span className="font-semibold text-slate-800">
                {contractDetail.qty_low} – {contractDetail.qty_high} {contractDetail.qty_unit}
              </span>
            </div>
            <Badge label={contractDetail.status} />
          </div>
        )}
      </div>

      {loadingDetail && !contractDetail ? (
        <div className="py-16 text-center text-slate-400 text-xs">
          Loading financial ledger data…
        </div>
      ) : contractDetail ? (
        <div className="w-full">
          <PartyLedgerPanel
            key={contractDetail.id}
            sellerId={contractDetail.seller_id}
            sellerName={contractDetail.seller_name || 'Seller'}
            buyerId={contractDetail.buyer_id}
            buyerName={contractDetail.buyer_name || 'Buyer'}
            currentContractNo={contractDetail.contract_no}
          />
        </div>
      ) : (
        <div className="py-12 text-center text-slate-500 text-xs">
          No contract selected. Choose a contract above to inspect financial ledger data.
        </div>
      )}
    </div>
  )
}
