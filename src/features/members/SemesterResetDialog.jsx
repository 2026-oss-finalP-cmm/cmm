import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import Sheet from '../../components/Sheet'

export default function SemesterResetDialog({ schedule, onSave, onClose }) {
  const [date, setDate] = useState(schedule.next.start)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const valid = date && date >= schedule.earliest && date <= schedule.latest

  async function save(event) {
    event.preventDefault()
    if (!valid || saving) return
    setSaving(true)
    setError('')
    try {
      await onSave(date, schedule.next.id)
      onClose()
    } catch {
      setError('초기화 날짜를 저장하지 못했습니다. 날짜를 확인해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open title="다음 자동 초기화 날짜" onClose={() => { if (!saving) onClose() }}>
      <form className="space-y-4" onSubmit={save}>
        <p className="text-sm">
          {format(parseISO(schedule.next.start), "yyyy'년' M'월' d'일'")}에 회비 납부내역이 초기화 됩니다.
          {' '}비활동 맴버는 설정 날짜 이후 자동으로 숨김처리 됩니다.
        </p>
        <label className="block space-y-1 text-sm font-semibold">
          <span>날짜 바꾸기</span>
          <input className="input" type="date" required min={schedule.earliest} max={schedule.latest}
            value={date} onChange={(event) => setDate(event.target.value)} disabled={saving} />
        </label>
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary px-5" disabled={saving} onClick={onClose}>취소</button>
          <button type="submit" className="btn-primary px-5" disabled={!valid || saving}>저장</button>
        </div>
      </form>
    </Sheet>
  )
}
