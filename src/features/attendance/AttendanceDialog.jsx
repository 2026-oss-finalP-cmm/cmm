import { useData } from '../../context/DataContext'
import { useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { attendanceWarning, canChangeAttendance } from './attendancePolicy'
import { expiredAttendanceMessage, loadAttendance } from './attendanceRepository'

export default function AttendanceDialog({ members, initialDate, onClose, onSaved }) {
  const [date, setDate] = useState(() => initialDate ?? format(new Date(), 'yyyy-MM-dd'))
  const [saving, setSaving] = useState(false)
  const dialog = useRef(null)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="attendance-title"
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl rounded-3xl bg-white p-5 text-ink-900 shadow-2xl backdrop:bg-black/40 dark:bg-navy-900 dark:text-white"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}
    >
      <h3 id="attendance-title" className="mb-4 font-display text-lg font-bold">정모 시간!</h3>
      <label className="block space-y-1 text-sm font-medium">
        <span>날짜</span>
        <input type="date" required className="input" value={date} readOnly={Boolean(initialDate)} disabled={saving} onChange={(event) => setDate(event.target.value)} />
      </label>
      <AttendanceForm key={date} date={date} members={members} editing={Boolean(initialDate)} saving={saving} setSaving={setSaving} onClose={onClose} onSaved={onSaved} />
    </dialog>
  )
}

const present = { attended: true, fineChecked: false }

function AttendanceForm({ date, members, editing, saving, setSaving, onClose, onSaved }) {
  const { recordAttendance } = useData()
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const [loadedRecord, setLoadedRecord] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const expired = Boolean(loadedRecord && !canChangeAttendance(loadedRecord))
  const profiles = new Map(members.map((member) => [member.id, member]))
  const rows = editing && loadedRecord
    ? Object.entries(loadedRecord.members).map(([id, entry]) => ({
      id,
      name: entry.memberName || profiles.get(id)?.name || '이름이 없는 멤버',
      nickname: entry.nickname ?? profiles.get(id)?.nickname,
    }))
    : members.filter(({ status }) => status === 'active')
  const pending = useRef(false)

  useEffect(() => {
    if (!date) return
    let cancelled = false
    loadAttendance(date).then((entry) => {
      if (cancelled) return
      if (editing && !entry) {
        setError('출석 기록을 찾을 수 없습니다.')
        return
      }
      setLoadedRecord(entry ?? null)
      setRecords(entry?.members ?? {})
    }).catch(() => {
      if (!cancelled) setError('출석 기록을 불러오지 못했습니다.')
    })
    return () => { cancelled = true }
  }, [date, editing])

  async function save(event) {
    event.preventDefault()
    if (!date || !records || !rows.length || expired || pending.current) return
    if (!confirming) {
      setConfirming(true)
      return
    }

    pending.current = true
    setSaving(true)
    setError('')
    try {
      const entries = rows.map((member) => ({ ...member, ...(records[member.id] ?? present) }))
      const saved = await recordAttendance(date, entries, Boolean(loadedRecord))
      onSaved(saved)
    } catch (failure) {
      setError(failure.message === expiredAttendanceMessage ? expiredAttendanceMessage : '출석 기록을 저장하지 못했습니다. 다시 시도해 주세요.')
      setConfirming(false)
      setSaving(false)
      pending.current = false
    }
  }

  function setRecord(memberId, record) {
    setRecords((current) => ({ ...current, [memberId]: record }))
  }

  return (
    <form className="mt-4 space-y-4" onSubmit={save}>
      {date && !records && !error && <p role="status" className="text-sm text-ink-400">출석 기록을 불러오는 중…</p>}
      {!date && <p className="text-sm text-ink-400">출석 날짜를 선택해 주세요.</p>}
      {records && rows.length === 0 && <p className="text-sm text-ink-400">활동 중인 멤버가 없습니다.</p>}
      {records && rows.map((member) => {
        const record = records[member.id] ?? present
        return (
          <fieldset key={member.id} disabled={saving || confirming || expired} className="min-w-0 space-y-2 rounded-xl border border-cloud-200 p-2 sm:p-3 dark:border-white/10">
            <legend className="sr-only">{member.name}</legend>
            <div className="grid grid-cols-[minmax(0,1fr)_repeat(2,clamp(3.75rem,27%,7rem))] items-center gap-1.5 sm:gap-2">
              <div className="min-w-0 break-all">
                <p className="text-sm font-semibold">{member.name}</p>
                {member.nickname && <p className="text-xs text-ink-400">{member.nickname}</p>}
              </div>
              {[true, false].map((attended) => (
                <button key={String(attended)} type="button" aria-pressed={record.attended === attended}
                  onClick={() => {
                    if (record.attended !== attended) setRecord(member.id, { attended, fineChecked: false })
                  }}
                  className={`${record.attended === attended ? 'btn-primary' : 'btn-secondary'} w-full min-w-0 whitespace-nowrap`}>
                  {attended ? '참석' : '불참'}
                </button>
              ))}
            </div>
            {!record.attended && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={record.fineChecked}
                  onChange={(event) => setRecord(member.id, { ...record, fineChecked: event.target.checked })} />
                벌금 대상
              </label>
            )}
          </fieldset>
        )
      })}
      {expired && <p role="status" className="text-sm text-ink-400">{expiredAttendanceMessage}</p>}
      {confirming && <p role="alert" className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">{attendanceWarning}</p>}
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary min-w-24 px-4" onClick={confirming ? () => setConfirming(false) : onClose} disabled={saving}>취소</button>
        <button className="btn-primary min-w-24 px-4" disabled={saving || expired || !date || !records || !rows.length}>{saving ? '저장 중…' : confirming ? '저장 확인' : '저장'}</button>
      </div>
    </form>
  )
}
