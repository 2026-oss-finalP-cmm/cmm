import { useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { getDB, put, STORES } from '../../db/db'

export default function AttendanceDialog({ members, onClose, onSaved }) {
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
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
      <h3 id="attendance-title" className="mb-4 font-display text-lg font-bold">출석 체크</h3>
      <label className="block space-y-1 text-sm font-medium">
        <span>날짜</span>
        <input type="date" required className="input" value={date} disabled={saving} onChange={(event) => setDate(event.target.value)} />
      </label>
      <AttendanceForm key={date} date={date} members={members} saving={saving} setSaving={setSaving} onClose={onClose} onSaved={onSaved} />
    </dialog>
  )
}

const present = { attended: true, fineChecked: false }

function AttendanceForm({ date, members, saving, setSaving, onClose, onSaved }) {
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const pending = useRef(false)

  useEffect(() => {
    if (!date) return
    let cancelled = false
    getDB().then((db) => db.get(STORES.attendance, date)).then((entry) => {
      if (!cancelled) setRecords(entry?.members ?? {})
    }).catch(() => {
      if (!cancelled) setError('출석 기록을 불러오지 못했습니다.')
    })
    return () => { cancelled = true }
  }, [date])

  async function save(event) {
    event.preventDefault()
    if (!date || !records || !members.length || pending.current) return
    pending.current = true
    setSaving(true)
    setError('')
    const entries = { ...records }
    for (const member of members) entries[member.id] = records[member.id] ?? present
    try {
      await put(STORES.attendance, { date, members: entries })
      onSaved()
    } catch {
      setError('출석 기록을 저장하지 못했습니다. 다시 시도해 주세요.')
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
      {records && members.length === 0 && <p className="text-sm text-ink-400">활동 중인 멤버가 없습니다.</p>}
      {records && members.map((member) => {
        const record = records[member.id] ?? present
        return (
          <fieldset key={member.id} disabled={saving} className="min-w-0 space-y-2 rounded-xl border border-cloud-200 p-2 sm:p-3 dark:border-white/10">
            <legend className="sr-only">{member.name}</legend>
            <div className="grid grid-cols-[minmax(0,1fr)_repeat(2,clamp(3.75rem,27%,7rem))] items-center gap-1.5 sm:gap-2">
              <span className="break-all text-sm font-semibold">{member.name}</span>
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
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary min-w-24 px-4" onClick={onClose} disabled={saving}>취소</button>
        <button className="btn-primary min-w-24 px-4" disabled={saving || !date || !records || !members.length}>{saving ? '저장 중…' : '저장'}</button>
      </div>
    </form>
  )
}
