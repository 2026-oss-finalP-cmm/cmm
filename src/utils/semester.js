export function currentSemester(date = new Date()) {
  const month = date.getMonth()
  const year = date.getFullYear() - (month < 2 ? 1 : 0)
  const term = month >= 2 && month < 8 ? 1 : 2
  return { id: `${year}-${term}`, label: `${year}년 ${term}학기` }
}
