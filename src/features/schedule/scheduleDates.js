import { addDays, format, parseISO } from 'date-fns'

export const weekdays = ['일', '월', '화', '수', '목', '금', '토']
export const dateKey = (day) => format(day, 'yyyy-MM-dd')

export function occursOn(event, date, weekday) {
  if (!event.recurrence) return event.date === date
  return date >= event.date && date <= event.recurrence.endDate && event.recurrence.weekdays.includes(weekday)
}

export function firstOccurrence(event, from = event.date) {
  if (!event.recurrence) return event.date >= from ? event.date : null
  const start = parseISO(from > event.date ? from : event.date)
  for (let offset = 0; offset < weekdays.length; offset++) {
    const day = addDays(start, offset)
    const key = dateKey(day)
    if (occursOn(event, key, day.getDay())) return key
  }
  return null
}


export function upcomingOccurrences(events, now = new Date(), limit = 5) {
  const today = dateKey(now)
  const currentTime = format(now, 'HH:mm')
  const tomorrow = dateKey(addDays(now, 1))
  const upcoming = events.flatMap((event) => {
    const occurrences = []
    const start = event.time && event.time < currentTime ? tomorrow : today
    let date = firstOccurrence(event, start)
    while (date && occurrences.length < limit) {
      occurrences.push({ ...event, date })
      date = firstOccurrence(event, dateKey(addDays(parseISO(date), 1)))
    }
    return occurrences
  })
  return upcoming.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '')).slice(0, limit)
}

export function formatScheduleTime({ time, endTime }) {
  if (!time) return '종일'
  return endTime ? `${time}–${endTime}` : time
}
