import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import ScheduleEditor from '../features/schedule/ScheduleEditor'
import { titleBorder } from '../features/schedule/scheduleColors'
import { canChangeEvent, deleteEvent, listEvents, saveEvent } from '../features/schedule/scheduleRepository'
import { dateKey, formatScheduleTime, firstOccurrence, occursOn, weekdays } from '../features/schedule/scheduleDates'

import { useData } from '../context/DataContext'

const actionClass = 'grid size-9 shrink-0 place-items-center rounded-lg hover:bg-cloud-100 disabled:opacity-50 dark:hover:bg-white/10'

export default function ClubSchedule() {
  const { actor } = useData()
  const [params, setParams] = useSearchParams()
  const [selected, setSelected] = useState(() => dateKey(new Date()))
  const [events, setEvents] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [editor, setEditor] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const addingFromDashboard = params.get('add') === '1'
  const editableEvent = editor ?? (addingFromDashboard ? { date: selected, title: '', notes: '' } : null)

  useEffect(() => {
    let cancelled = false
    listEvents(actor).then((entries) => {
      if (!cancelled) setEvents(entries)
    }).catch(() => {
      if (!cancelled) setLoadFailed(true)
    })
    return () => { cancelled = true }
  }, [actor, retryCount])

  const today = dateKey(new Date())
  const month = startOfMonth(parseISO(selected))
  const days = eachDayOfInterval({
    start: startOfWeek(month),
    end: endOfWeek(endOfMonth(month)),
  })
  const selectedWeekday = parseISO(selected).getDay()
  const selectedEvents = (events ?? [])
    .filter((event) => occursOn(event, selected, selectedWeekday))
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))

  function closeEditor() {
    setError('')
    setEditor(null)
    if (addingFromDashboard) {
      setParams((current) => {
        const next = new URLSearchParams(current)
        next.delete('add')
        return next
      }, { replace: true })
    }
  }

  function openEditor(event = { date: selected, title: '', notes: '' }) {
    setError('')
    setDeleting(null)
    setEditor(event)
  }

  async function persist(data) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      if (data) {
        const saved = await saveEvent(actor, data, editableEvent.id)
        setEvents((current) => [...current.filter(({ id }) => id !== saved.id), saved])
        const activeDate = occursOn(saved, selected, selectedWeekday) ? selected : firstOccurrence(saved)
        setSelected(activeDate ?? saved.date)
        closeEditor()
      } else {
        await deleteEvent(actor, deleting.id)
        setEvents((current) => current.filter(({ id }) => id !== deleting.id))
        setDeleting(null)
      }
    } catch {
      setError(data ? '일정을 저장하지 못했습니다. 다시 시도해 주세요.' : '일정을 삭제하지 못했습니다. 다시 시도해 주세요.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function selectDate(date) {
    setSelected(date)
    setDeleting(null)
    setError('')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h2 className="font-display text-2xl font-extrabold">동아리 일정</h2>
      <section className="card space-y-4" aria-label="월간 달력">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button type="button" aria-label="이전 달" className={actionClass} disabled={busy} onClick={() => selectDate(dateKey(addMonths(month, -1)))}><ChevronLeft size={20} /></button>
            <h3 aria-live="polite" className="min-w-28 text-center font-semibold">{format(month, "yyyy'년' M'월'")}</h3>
            <button type="button" aria-label="다음 달" className={actionClass} disabled={busy} onClick={() => selectDate(dateKey(addMonths(month, 1)))}><ChevronRight size={20} /></button>
          </div>
          <button type="button" className="btn-secondary px-4" disabled={busy} onClick={() => selectDate(today)}>오늘</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {weekdays.map((day) => <span key={day} className="py-1 text-xs font-semibold text-ink-400">{day}</span>)}
          {days.map((day) => {
            const key = dateKey(day)
            const hasEvents = events?.some((event) => occursOn(event, key, day.getDay()))
            return (
              <button key={key} type="button" disabled={busy} aria-pressed={key === selected}
                aria-current={key === today ? 'date' : undefined}
                aria-label={format(day, "yyyy'년' M'월' d'일'") + (hasEvents ? ', 일정 있음' : '')}
                className={`flex min-h-10 flex-col items-center justify-center gap-1 rounded-xl text-sm sm:min-h-14 ${key === selected
                  ? 'bg-blue-600 font-semibold text-white'
                  : day.getMonth() === month.getMonth()
                    ? 'bg-cloud-50 hover:bg-cloud-100 dark:bg-white/5 dark:hover:bg-white/10'
                    : 'text-ink-400 hover:bg-cloud-50 dark:hover:bg-white/5'}`}
                onClick={() => selectDate(key)}>
                {day.getDate()}
                <span aria-hidden="true" className={`size-1.5 rounded-full ${hasEvents ? key === selected ? 'bg-white' : 'bg-blue-500' : 'invisible'}`} />
              </button>
            )
          })}
        </div>
      </section>

      <section className="card space-y-3" aria-label="선택한 날짜의 일정">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">{format(parseISO(selected), "M'월' d'일'")} 일정</h3>
          <button type="button" className="btn-primary flex items-center gap-1 px-4" disabled={!events || busy} onClick={() => openEditor()}>
            <Plus size={16} aria-hidden="true" /> 일정 추가
          </button>
        </div>
        {loadFailed && (
          <div role="alert" className="flex items-center gap-3 text-sm">
            <span>일정을 불러오지 못했습니다.</span>
            <button type="button" className="text-blue-600" onClick={() => {
              setLoadFailed(false)
              setRetryCount((count) => count + 1)
            }}>다시 시도</button>
          </div>
        )}
        {!events && !loadFailed && <p role="status" className="text-sm text-ink-400">일정을 불러오는 중…</p>}
        {events && !selectedEvents.length && <p className="text-sm text-ink-400">등록된 일정이 없습니다.</p>}
        <ul className="divide-y divide-cloud-100 dark:divide-white/10">
          {selectedEvents.map((event) => (
            <li key={event.id} className="space-y-2 py-2">
              <div className="flex items-center gap-1">
                <div className="min-w-0 flex-1 break-words">
                  <p className={`inline-block max-w-full rounded-lg border-2 px-2 py-1 font-semibold ${titleBorder(event.color)}`}>{event.title}</p>
                  <p className="mt-1 text-xs text-ink-400">
                    {formatScheduleTime(event)}{event.recurrence && ' · 매주 반복'}
                  </p>
                  {event.notes && <p className="whitespace-pre-wrap text-sm text-ink-400">{event.notes}</p>}
                </div>
                {canChangeEvent(actor, event) && (<>
                  <button type="button" aria-label={`${event.title} 수정`} className={actionClass} disabled={busy} onClick={() => openEditor(event)}>
                    <Pencil size={16} aria-hidden="true" />
                  </button>
                  <button type="button" aria-label={`${event.title} 삭제`} className={`${actionClass} text-rose-600 dark:text-rose-400`} disabled={busy} onClick={() => {
                    setError('')
                    setDeleting(event)
                  }}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </>)}
              </div>
              {deleting?.id === event.id && (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span>{event.recurrence ? '이 반복 일정 전체를 삭제할까요?' : '이 일정을 삭제할까요?'}</span>
                  <button type="button" className="font-semibold text-rose-600" disabled={busy} onClick={() => persist()}>삭제 확인</button>
                  <button type="button" disabled={busy} onClick={() => { setDeleting(null); setError('') }}>취소</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {!editableEvent && error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      </section>

      <ScheduleEditor event={events ? editableEvent : null} busy={busy} error={error} onSave={persist} onClose={() => {
        if (!pending.current) closeEditor()
      }} />
    </div>
  )
}
