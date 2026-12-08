import { parseISO } from 'date-fns'

const editWindowMs = 7 * 24 * 60 * 60 * 1000

export const attendanceWarning = '주의: 수정 및 삭제는 1주일 이내에만 가능합니다. 그 이후에는 삭제 또는 수정되지 않으니 주의하십시요!'

export function attendancePublishedAt(record) {
  return record.createdAt ?? parseISO(record.date).getTime()
}

export function canChangeAttendance(record, now = Date.now()) {
  return now < attendancePublishedAt(record) + editWindowMs
}
