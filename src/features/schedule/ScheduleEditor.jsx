import { useState } from 'react'
import Sheet from '../../components/Sheet'
import { firstOccurrence, weekdays } from './scheduleDates'
import { borderColors, titleBorder } from './scheduleColors'

const clockOptions = (count, step = 1) => Array.from({ length: count }, (_, index) => String(index * step).padStart(2, '0'))
const hours = clockOptions(24)
const minutes = clockOptions(12, 5)

export default function ScheduleEditor({ event, busy, error, onSave, onClose }) {
  const title = event?.recurrence ? '반복 일정 수정' : event?.id ? '일정 수정' : '일정 추가'
  return (
    <Sheet open={Boolean(event)} title={title} onClose={onClose}>
      {event && <ScheduleForm key={event.id ?? event.date} event={event} busy={busy} error={error} onSave={onSave} onCancel={onClose} />}
    </Sheet>
  )
}

function ScheduleForm({ event, busy, error, onSave, onCancel }) {
  const [date, setDate] = useState(event.date)
  const [title, setTitle] = useState(event.title)
  const [notes, setNotes] = useState(event.notes ?? '')
  const [allDay, setAllDay] = useState(!event.time)
  const [startTime, setStartTime] = useState(event.time || '00:00')
  const [endTime, setEndTime] = useState(event.endTime ?? '')
  const [color, setColor] = useState(event.color ?? '')
  const [repeating, setRepeating] = useState(Boolean(event.recurrence))
  const [repeatDays, setRepeatDays] = useState(event.recurrence?.weekdays ?? [])
  const [endDate, setEndDate] = useState(event.recurrence?.endDate ?? '')
  const recurrence = repeating ? { weekdays: repeatDays, endDate } : null
  const missingRepeatFields = repeating && (!repeatDays.length || !endDate)
  const invalidRepeatRange = repeating && date && endDate && endDate < date
  const noOccurrences = repeating && date && !missingRepeatFields && !invalidRepeatRange && !firstOccurrence({ date, recurrence })
  const invalidTimeRange = !allDay && Boolean(endTime) && endTime <= startTime
  const canSave = !invalidTimeRange && !busy && date && title.trim() && !missingRepeatFields && !invalidRepeatRange && !noOccurrences

  function toggleRepeatDay(day) {
    setRepeatDays((current) => current.includes(day)
      ? current.filter((value) => value !== day)
      : [...current, day].sort((a, b) => a - b))
  }

  return (
    <form className="space-y-4" onSubmit={(submitEvent) => {
      submitEvent.preventDefault()
      if (canSave) onSave({
        date, title: title.trim(), notes: notes.trim(), color, recurrence,
        time: allDay ? '' : startTime,
        endTime: allDay ? '' : endTime,
      })
    }}>
      <fieldset disabled={busy} className="space-y-3">
        <label className="block space-y-1 text-sm font-semibold">
          <span>날짜</span>
          <input className="input" type="date" required value={date} onChange={(change) => setDate(change.target.value)} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          <span>일정 이름</span>
          <input className={`input border-2 ${titleBorder(color)}`} required maxLength={120} value={title} onChange={(change) => setTitle(change.target.value)} />
        </label>
        <fieldset className="space-y-1">
          <legend className="text-sm font-semibold">일정 이름 테두리 색</legend>
          <div className="flex flex-wrap gap-2">
            {borderColors.map((option) => (
              <label key={option.value} className={`flex cursor-pointer items-center gap-1.5 rounded-lg border-2 px-2 py-1 text-sm ${option.border}`}>
                <input type="radio" name="schedule-color" value={option.value} checked={color === option.value}
                  onChange={() => setColor(option.value)} />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={allDay} onChange={(change) => setAllDay(change.target.checked)} />
          종일
        </label>
        {!allDay && (
          <div className="space-y-2">
            <TimeFields label="시작 시간" value={startTime} onChange={setStartTime} />
            <TimeFields label="종료 시간" value={endTime} onChange={setEndTime} optional invalid={invalidTimeRange} />
            {invalidTimeRange && <p id="schedule-end-time-error" role="alert" className="text-sm text-rose-600">종료 시간은 시작 시간보다 늦어야 합니다.</p>}
          </div>
        )}
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={repeating} onChange={(change) => setRepeating(change.target.checked)} />
          매주 반복
        </label>
        {repeating && (
          <div className="space-y-3">
            <fieldset className="space-y-1">
              <legend className="text-sm font-semibold">반복 요일</legend>
              <div className="grid grid-cols-7 gap-1">
                {weekdays.map((day, index) => (
                  <button key={day} type="button" aria-label={`${day}요일`} aria-pressed={repeatDays.includes(index)}
                    className={`rounded-lg py-2 text-sm ${repeatDays.includes(index) ? 'bg-blue-600 text-white' : 'bg-cloud-100 dark:bg-white/10'}`}
                    onClick={() => toggleRepeatDay(index)}>{day}</button>
                ))}
              </div>
              {!repeatDays.length && <p className="text-xs text-ink-400">요일을 하나 이상 선택해 주세요.</p>}
            </fieldset>
            <label className="block space-y-1 text-sm font-semibold">
              <span>반복 종료일 (필수)</span>
              <input className="input" type="date" min={date || undefined} required value={endDate}
                onChange={(change) => setEndDate(change.target.value)} aria-invalid={invalidRepeatRange ? true : undefined} />
            </label>
            {invalidRepeatRange && <p role="alert" className="text-sm text-rose-600">반복 종료일은 시작 날짜와 같거나 이후여야 합니다.</p>}
            {noOccurrences && <p role="alert" className="text-sm text-rose-600">설정한 기간에 해당하는 반복 요일이 없습니다.</p>}
          </div>
        )}
        <label className="block space-y-1 text-sm font-semibold">
          <span>일정 내용</span>
          <textarea className="input" rows={4} maxLength={1000} value={notes} onChange={(change) => setNotes(change.target.value)} />
        </label>
      </fieldset>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary px-5" disabled={busy} onClick={onCancel}>취소</button>
        <button type="submit" className="btn-primary px-5" disabled={!canSave}>저장</button>
      </div>
    </form>
  )
}


function TimeFields({ label, value, onChange, optional = false, invalid = false }) {
  const [hour = '', minute = '00'] = value.split(':')

  return (
    <fieldset className="grid grid-cols-2 gap-2">
      <legend className="mb-1 text-sm font-semibold">{label}</legend>
      <select className="input" aria-label={`${label} 시`} value={hour}
        aria-invalid={invalid || undefined} aria-describedby={invalid ? 'schedule-end-time-error' : undefined}
        onChange={(event) => onChange(event.target.value ? `${event.target.value}:${minute}` : '')}>
        {optional && <option value="">미설정</option>}
        {hours.map((option) => <option key={option} value={option}>{option}시</option>)}
      </select>
      <select className="input disabled:opacity-50" aria-label={`${label} 분`} value={minute} disabled={!hour}
        aria-invalid={invalid || undefined} aria-describedby={invalid ? 'schedule-end-time-error' : undefined}
        onChange={(event) => onChange(`${hour}:${event.target.value}`)}>
        {minutes.map((option) => <option key={option} value={option}>{option}분</option>)}
      </select>
    </fieldset>
  )
}
