import { addDays, format, parseISO } from 'date-fns'

export function semesterById(id) {
  const [year, term] = id.split('-').map(Number)
  const month = term === 1 ? 3 : 8
  return { id, label: `${year}년 ${term}학기`, start: `${year}-0${month}-01` }
}

function nextSemester(id) {
  const [year, term] = id.split('-').map(Number)
  return semesterById(term === 1 ? `${year}-2` : `${year + 1}-1`)
}

export function semesterSchedule(date = new Date(), overrides = {}) {
  const year = date.getFullYear()
  const today = format(date, 'yyyy-MM-dd')
  let current = semesterById(`${year - 2}-2`)
  let next = nextSemester(current.id)
  while ((overrides[next.id] ?? next.start) <= today) {
    current = next
    next = nextSemester(current.id)
  }
  return {
    current: { ...current, start: overrides[current.id] ?? current.start },
    next: { ...next, start: overrides[next.id] ?? next.start },
    earliest: today,
    latest: format(addDays(parseISO(overrides[nextSemester(next.id).id] ?? nextSemester(next.id).start), -1), 'yyyy-MM-dd'),
  }
}

export function currentSemester(date = new Date(), overrides) {
  return semesterSchedule(date, overrides).current
}
