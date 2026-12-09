import { useMemo, useRef, useState } from 'react'
import { PlusCircle, Search, Trash2, Pencil, Receipt, Settings } from 'lucide-react'
import { useData } from '../context/DataContext'
import { format } from 'date-fns'
import { formatCurrency, formatDate } from '../utils/format'
import EmptyState from '../components/EmptyState'
import Sheet from '../components/Sheet'
import FineForm from '../features/fines/FineForm'
import FinePaymentButtons from '../features/fines/FinePaymentButtons'
import ConfirmDialog from '../components/ConfirmDialog'
import FourMonthFilter from '../components/FourMonthFilter'
import FineSettingsDialog from '../features/fines/FineSettingsDialog'
import { groupFineRecords } from '../features/fines/fineRecords'
import { fineStatuses, pendingFineTotals } from '../features/fines/fineStatus'

const pageSize = 20

export default function Fines() {
  const { members, fines, deleteFines, updateFine, fineSettings, updateFineSettings, pushToast } = useData()
  const [q, setQ] = useState('')
  const [range, setRange] = useState(null)
  const [page, setPage] = useState(1)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [filter, setFilter] = useState('all')
  const [sheet, setSheet] = useState(null)
  const [confirmGroup, setConfirmGroup] = useState(null)
  const deleting = useRef(false)

  const rows = useMemo(() => groupFineRecords(fines, members, { query: q, filter, range }),
    [fines, members, q, filter, range])

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const totals = useMemo(() => pendingFineTotals(fines), [fines])

  async function changePayment(fine, status) {
    try {
      await updateFine(fine.id, { status, datePaid: status === 'paid' ? format(new Date(), 'yyyy-MM-dd') : '' })
    } catch {
      pushToast('납부 상태를 저장하지 못했습니다.', 'danger')
    }
  }

  async function confirmDelete() {
    if (deleting.current || !confirmGroup) return
    deleting.current = true
    try {
      await deleteFines(confirmGroup.entries.map(({ id }) => id))
      if (pageRows.length === 1 && currentPage > 1) setPage(currentPage - 1)
      setConfirmGroup(null)
    } catch {
      pushToast('벌금 기록을 삭제하지 못했습니다.', 'danger')
    } finally {
      deleting.current = false
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-xs font-semibold text-ink-400">아직 안 낸 인원 수</p>
          <p className="mt-1 font-display font-bold">{formatCurrency(totals.memberCount)}명</p>
        </div>
        <div className="card">
          <p className="text-xs font-semibold text-ink-400">아직 안 받은 돈</p>
          <p className="mt-1 font-display font-bold text-rose-600">{formatCurrency(totals.amount)}원</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-48 items-center gap-2 bg-cloud-100 dark:bg-white/5 rounded-2xl px-3.5 py-3 flex-1">
          <Search size={17} className="text-ink-400 shrink-0" />
          <input value={q} onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }} aria-label="맴버이름 혹은 벌금 상황 검색" placeholder="맴버이름 혹은 벌금 상황 검색" className="bg-transparent outline-none text-sm w-full" />
        </div>
        <button aria-label="벌금 추가" onClick={() => setSheet({ mode: 'add' })} className="btn-primary px-4 flex items-center gap-2 shrink-0">
          <PlusCircle size={17} aria-hidden="true" /> 추가
        </button>
        <button type="button" className="btn-secondary flex shrink-0 items-center gap-1.5 px-3" onClick={() => setSettingsOpen(true)}>
          <Settings size={16} aria-hidden="true" /> 벌금 액수 설정
        </button>
      </div>

      <FourMonthFilter range={range} onChange={(nextRange) => {
        setRange(nextRange)
        setPage(1)
      }} />

      <div className="flex flex-wrap gap-2" role="group" aria-label="벌금 납부 상태 필터">
        {[{ value: 'all', label: '전체' }, ...fineStatuses].map(({ value: f, label }) => (
          <button type="button" key={f} aria-pressed={filter === f} onClick={() => {
            setFilter(f)
            setPage(1)
          }} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize ${filter === f ? 'bg-blue-600 text-white' : 'bg-cloud-100 dark:bg-white/5 text-ink-600 dark:text-cloud-200'}`}>{label}</button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Receipt} title="표시할 벌금 기록이 없습니다." />
      ) : (
        <div className="space-y-2.5">
          {pageRows.map((group) => {
            const { lead, entries } = group
            const others = entries.length - 1
            return (
              <article key={group.key} className="card space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold">
                      {lead.reason} - {lead.memberName}{others > 0 && ` 외 ${others}명`}
                    </p>
                    <p className="text-xs text-ink-400">{formatDate(lead.date)}</p>
                  </div>
                  <span className="shrink-0 font-display text-sm font-bold">
                    {formatCurrency(lead.amount)}원{others > 0 && <span className="ml-1 text-xs font-normal text-ink-400">(1인당)</span>}
                  </span>
                  {!others && <FinePaymentButtons fine={lead} onChange={changePayment} />}
                  {lead.source !== 'attendance' && (
                    <>
                      <button type="button" aria-label="벌금 수정" onClick={() => setSheet({ mode: 'edit', group })} className="shrink-0 rounded-full p-2 hover:bg-cloud-100 dark:hover:bg-white/10"><Pencil size={15} className="text-ink-400" /></button>
                      <button type="button" aria-label="벌금 삭제" onClick={() => setConfirmGroup(group)} className="shrink-0 rounded-full p-2 hover:bg-rose-500/10"><Trash2 size={15} className="text-rose-500" /></button>
                    </>
                  )}
                </div>
                {others > 0 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-ink-400">멤버별 납부 상태</summary>
                    <ul className="space-y-2 pt-2">
                      {entries.map((fine) => (
                        <li key={fine.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="break-words">{fine.memberName}</span>
                          <FinePaymentButtons fine={fine} onChange={changePayment} />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            )
          })}
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="벌금 기록 페이지" className="flex items-center justify-center gap-3">
          <button type="button" className="btn-secondary px-3 py-2 disabled:opacity-50" disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}>이전</button>
          <span aria-live="polite" className="text-sm tabular-nums">{currentPage} / {pageCount} 페이지</span>
          <button type="button" className="btn-secondary px-3 py-2 disabled:opacity-50" disabled={currentPage === pageCount}
            onClick={() => setPage(currentPage + 1)}>다음</button>
        </nav>
      )}

      {settingsOpen && <FineSettingsDialog settings={fineSettings} onSave={async (settings) => {
        await updateFineSettings(settings)
        pushToast('벌금 설정을 저장했습니다.')
      }} onClose={() => setSettingsOpen(false)} />}

      <Sheet open={Boolean(sheet)} onClose={() => setSheet(null)} title={sheet?.mode === 'edit' ? '벌금 수정' : '벌금 추가'}>
        {sheet && <FineForm key={sheet.group?.key ?? 'new'} group={sheet.group} onDone={() => setSheet(null)} />}
      </Sheet>
      <ConfirmDialog open={Boolean(confirmGroup)} title="벌금 기록을 삭제할까요?" confirmLabel="삭제"
        message="선택한 항목의 멤버별 벌금 기록이 모두 삭제됩니다. 삭제 후에는 되돌릴 수 없습니다."
        onCancel={() => { if (!deleting.current) setConfirmGroup(null) }} onConfirm={confirmDelete} />
    </div>
  )
}
