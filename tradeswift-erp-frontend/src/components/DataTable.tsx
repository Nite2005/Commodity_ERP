import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'

type Column = { key: string; label: string; render?: (row: Record<string, unknown>) => ReactNode }

function cell(col: Column, row: Record<string, unknown>): ReactNode {
  return col.render ? col.render(row) : String(row[col.key] ?? '—')
}

export function DataTable({
  columns,
  rows,
  emptyMessage = 'No records found.',
  mobileTitleKey,
}: {
  columns: Column[]
  rows: Record<string, unknown>[]
  emptyMessage?: string
  /** Column shown as the card title on phones. Defaults to the first labelled column. */
  mobileTitleKey?: string
}) {
  if (!rows.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-4 py-14 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-xs ring-1 ring-slate-200">
          <Inbox size={20} />
        </div>
        <p className="text-[13px] font-medium text-slate-500">{emptyMessage}</p>
      </div>
    )
  }

  // Columns without a label are action columns (edit / delete buttons)
  const actionCols = columns.filter((c) => !c.label)
  const dataCols = columns.filter((c) => c.label)
  const titleCol = dataCols.find((c) => c.key === mobileTitleKey) ?? dataCols[0]
  const detailCols = dataCols.filter((c) => c !== titleCol)

  // Tables with many columns use tighter spacing below very wide screens, so they fit without scrolling
  const dense = columns.length > 8
  const pad = dense ? 'px-2 first:pl-4 last:pr-3 2xl:px-4' : 'px-4 first:pl-5 last:pr-5'

  return (
    <>
      {/* Phones & tablets: one card per row */}
      <ul className="data-table grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
        {rows.map((row, i) => (
          <li
            key={(row.id as string) ?? i}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 break-words text-[14px] font-semibold leading-5 text-slate-900">
                {titleCol ? cell(titleCol, row) : null}
              </div>
              {actionCols.length > 0 && (
                <div className="-mr-1.5 -mt-1.5 flex shrink-0 items-center">
                  {actionCols.map((col) => (
                    <div key={col.key}>{cell(col, row)}</div>
                  ))}
                </div>
              )}
            </div>
            {detailCols.length > 0 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-3">
                {detailCols.map((col) => (
                  <div key={col.key} className="min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {col.label}
                    </dt>
                    <dd className="mt-0.5 min-w-0 break-words text-[13px] text-slate-700 [&_.truncate]:max-w-full [&_.truncate]:whitespace-normal">{cell(col, row)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>

      {/* Desktop: table, action column stays visible while scrolling sideways */}
      <div className="data-table hidden w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 bg-white lg:block">
        <table className="w-full min-w-full text-[13px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`whitespace-nowrap py-3 text-[11px] font-semibold uppercase text-slate-500 ${pad} ${dense ? 'tracking-normal 2xl:tracking-wider' : 'tracking-wider'} ${col.label ? 'text-left' : 'sticky right-0 bg-slate-50 text-right'}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, i) => (
              <tr
                key={(row.id as string) ?? i}
                className="group bg-white transition-colors duration-100 even:bg-[#fbfcfd] hover:bg-[#fffbf0]"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`whitespace-nowrap py-3.5 ${pad} ${
                      col === titleCol ? 'font-medium text-slate-900' : 'text-slate-600'
                    } ${col.label ? '' : 'sticky right-0 bg-inherit text-right shadow-[-8px_0_8px_-8px_rgba(15,23,42,0.12),3px_0_0_0_#fff] [&>div]:justify-end'}`}
                  >
                    {cell(col, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
