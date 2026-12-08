import { useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { ArrowDown, ArrowUp, Pencil, Trash2, UserCheck } from 'lucide-react'
import FourMonthFilter from '../components/FourMonthFilter'
import { useData } from '../context/DataContext'
import AttendanceDialog from '../features/attendance/AttendanceDialog'
import { canChangeAttendance } from '../features/attendance/attendancePolicy'
import { expiredAttendanceMessage } from '../features/attendance/attendanceRepository'

const dateLabel = (date) => format(parseISO(date), "yy'년' M'월' d'일'")
const pageSize = 16

export default function AttendanceLog() {
  const { members, attendanceRecords, removeAttendance, pushToast } = useData()
  const [ascending, setAscending] = useState(false)
  const [range, setRange] = useState(null)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editDate, setEditDate] = useState(null)
  const [deleteDate, setDeleteDate] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const deletePending = useRef(false)
  const membersById = new Map(members.map((member) => [member.id, member]))
  const displayedRecords = attendanceRecords.filter(({ date }) => !range || (date >= range.start && date <= range.end))
    .sort((a, b) => ascending ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date))
  const pageCount = Math.max(1, Math.ceil(displayedRecords.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageRecords = displayedRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  function onSaved() {
    closeEditor()
    pushToast('출석 기록을 저장했습니다.')
  }

  function closeEditor() {
    setOpen(false)
    setEditDate(null)
  }

  async function removeRecord(date) {
    if (deletePending.current) return
    deletePending.current = true
    setDeleting(true)
    setDeleteError('')
    try {
      await removeAttendance(date)
      setDeleteDate(null)
      pushToast('정모 기록을 삭제했습니다.')
    } catch (error) {
      setDeleteError(error.message === expiredAttendanceMessage ? expiredAttendanceMessage : '정모 기록을 삭제하지 못했습니다. 다시 시도해 주세요.')
    } finally {
      deletePending.current = false
      setDeleting(false)
    }
  }

  function applyRange(nextRange) {
    setRange(nextRange)
    setPage(1)
  }

  function changeSort(nextAscending) {
    setAscending(nextAscending)
    setPage(1)
  }

  return (
    <section className="mx-auto max-w-3xl space-y-4" aria-labelledby="attendance-log-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="attendance-log-title" className="font-display text-2xl font-extrabold">출석관리부</h2>
        <button type="button" className="btn-primary flex items-center gap-2 px-4" onClick={() => setOpen(true)}>
          <UserCheck size={18} aria-hidden="true" /> 정모시간!
        </button>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <FourMonthFilter range={range} onChange={applyRange} />
          <div role="group" aria-label="날짜 정렬" className="flex gap-2">
            <button type="button" aria-pressed={ascending} className={`${ascending ? 'btn-primary' : 'btn-secondary'} flex items-center gap-1 px-3`} onClick={() => changeSort(true)}>
              <ArrowUp size={15} aria-hidden="true" /> 오름차순
            </button>
            <button type="button" aria-pressed={!ascending} className={`${!ascending ? 'btn-primary' : 'btn-secondary'} flex items-center gap-1 px-3`} onClick={() => changeSort(false)}>
              <ArrowDown size={15} aria-hidden="true" /> 내림차순
            </button>
          </div>
        </div>
        {!displayedRecords.length && <p className="text-sm text-ink-400">해당 기간에 저장된 출석 기록이 없습니다.</p>}
        <ul className="divide-y divide-cloud-100 dark:divide-white/10">
          {pageRecords.map((record) => {
            const entries = Object.entries(record.members)
            const attendees = entries.filter(([, value]) => value.attended).length
            const editable = canChangeAttendance(record)
            return (
              <li key={record.date}>
                <details className="py-3">
                  <summary className="cursor-pointer rounded-lg text-sm font-semibold">
                    <time dateTime={record.date}>{dateLabel(record.date)}</time> 정모
                    <span className="ml-2 text-xs font-normal text-ink-400">참석 {attendees}명 · 불참 {entries.length - attendees}명</span>
                  </summary>
                  <ul className="mt-2 space-y-2 pl-4 text-sm">
                    {entries.map(([id, entry]) => {
                      const member = membersById.get(id)
                      const nickname = entry.nickname ?? member?.nickname
                      return (
                        <li key={id} className="flex justify-between gap-2">
                          <div className="min-w-0 break-all">
                            <p>{entry.memberName || member?.name || '이름이 없는 멤버'}</p>
                            {nickname && <p className="text-xs text-ink-400">{nickname}</p>}
                          </div>
                          <span className="shrink-0">{entry.attended ? '참석' : '불참'}{!entry.attended && entry.fineChecked && ' · 벌금 대상'}</span>
                        </li>
                      )
                    })}
                  </ul>
                  {editable ? (
                    <div className="mt-3 flex flex-wrap gap-2 pl-4">
                      <button type="button" className="btn-secondary flex items-center gap-1 px-3 py-2" disabled={deleting} onClick={() => {
                        setDeleteDate(null)
                        setEditDate(record.date)
                        setOpen(true)
                      }}><Pencil size={15} aria-hidden="true" /> 수정</button>
                      <button type="button" className="btn-secondary flex items-center gap-1 px-3 py-2 text-rose-600" disabled={deleting} onClick={() => {
                        setDeleteError('')
                        setDeleteDate(record.date)
                      }}><Trash2 size={15} aria-hidden="true" /> 삭제</button>
                    </div>
                  ) : <p className="mt-3 pl-4 text-xs text-ink-400">수정·삭제 기간이 지났습니다.</p>}
                  {deleteDate === record.date && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 pl-4 text-sm">
                      {editable && <>
                        <span>이 정모 기록을 삭제할까요?</span>
                        <button type="button" className="font-semibold text-rose-600" disabled={deleting}
                          onClick={() => removeRecord(record.date)}>삭제 확인</button>
                        <button type="button" disabled={deleting} onClick={() => setDeleteDate(null)}>취소</button>
                      </>}
                      {deleteError && <p role="alert" className="text-rose-600">{deleteError}</p>}
                    </div>
                  )}
                </details>
              </li>
            )
          })}
        </ul>
        {pageCount > 1 && (
          <nav aria-label="출석 기록 페이지" className="flex items-center justify-center gap-3">
            <button type="button" className="btn-secondary px-3 py-2 disabled:opacity-50" disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}>이전</button>
            <span aria-live="polite" className="text-sm tabular-nums">{currentPage} / {pageCount} 페이지</span>
            <button type="button" className="btn-secondary px-3 py-2 disabled:opacity-50" disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}>다음</button>
          </nav>
        )}
      </div>
      {open && (
        <AttendanceDialog members={members} initialDate={editDate} onClose={closeEditor} onSaved={onSaved} />
      )}
    </section>
  )
}
