import { useState } from 'react'
import { addMonths, format, parseISO, subDays } from 'date-fns'

const dateKey = (date) => format(date, 'yyyy-MM-dd')
const label = (date) => format(parseISO(date), "yy'년' M'월' d'일'")

export default function FourMonthFilter({ range, onChange }) {
  const [draft, setDraft] = useState(range?.start ?? '')
  const today = dateKey(new Date())

  function apply(event) {
    event.preventDefault()
    if (!draft || draft > today) return
    const end = dateKey(subDays(addMonths(parseISO(draft), 4), 1))
    onChange({ start: draft, end: end > today ? today : end })
  }

  return (
    <div className="space-y-2">
      <form className="flex flex-wrap items-center gap-2 text-sm" onSubmit={apply}>
        <input className="input w-auto px-2 py-2 text-xs" type="date" max={today} aria-label="조회 시작일"
          value={draft} onChange={(event) => setDraft(event.target.value)} />
        <span>부터 4개월 간의 내역</span>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary px-3 py-2" disabled={!draft}>조회</button>
          <button type="button" aria-pressed={!range} className={`${!range ? 'btn-primary' : 'btn-secondary'} px-3 py-2`} onClick={() => {
            setDraft('')
            onChange(null)
          }}>전체 기간</button>
        </div>
      </form>
      {range && <p className="text-sm text-ink-400">{label(range.start)} ~ {label(range.end)}</p>}
    </div>
  )
}
