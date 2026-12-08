import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import ScheduleEditor from './ScheduleEditor'
import { titleBorder } from './scheduleColors'
import { formatScheduleTime, upcomingOccurrences } from './scheduleDates'

export default function UpcomingSchedule({ schedule, editorDate, onClose }) {
  const { events, loading, loadError, now, saving, saveError, setSaveError, retry, addEvent } = schedule
  const upcoming = upcomingOccurrences(events, now)

  function closeEditor() {
    if (saving) return
    setSaveError('')
    onClose()
  }

  async function save(data) {
    if (await addEvent(data)) onClose()
  }

  return (
    <section className="card space-y-3" aria-labelledby="upcoming-schedule-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="upcoming-schedule-title" className="font-display font-bold">다가오는 동아리 일정</h3>
        <Link to="/months" className="flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400">
          켈린더 이동 <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      {loading && <p role="status" className="text-sm text-ink-400">일정을 불러오는 중…</p>}
      {loadError && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
          <span>일정을 불러오지 못했습니다.</span>
          <button type="button" className="text-blue-600 dark:text-blue-400" onClick={retry}>다시 시도</button>
        </div>
      )}
      {!loading && !loadError && !upcoming.length && <p className="text-sm text-ink-400">다가오는 일정이 없습니다.</p>}
      {upcoming.length > 0 && (
        <ul className="divide-y divide-cloud-100 dark:divide-white/10">
          {upcoming.map((event) => (
            <li key={`${event.id}-${event.date}`} className="flex items-start justify-between gap-3 py-2">
              <span className={`min-w-0 break-words rounded-lg border-2 px-2 py-1 text-sm font-semibold ${titleBorder(event.color)}`}>{event.title}</span>
              <time dateTime={event.time ? `${event.date}T${event.time}` : event.date} className="shrink-0 py-1 text-xs text-ink-400">
                {format(parseISO(event.date), "M'월' d'일'")} · {formatScheduleTime(event)}
              </time>
            </li>
          ))}
        </ul>
      )}
      <ScheduleEditor event={editorDate ? { date: editorDate, title: '' } : null}
        busy={saving} error={saveError} onSave={save} onClose={closeEditor} />
    </section>
  )
}
