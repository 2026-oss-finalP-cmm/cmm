import { format } from 'date-fns'
import { getDB, STORES } from '../../db/db'
import { fineSettingsKey } from '../fines/fineSettings'
import { attendancePublishedAt, canChangeAttendance } from './attendancePolicy'

export const expiredAttendanceMessage = '게시 후 1주일이 지나 출석 기록을 수정하거나 삭제할 수 없습니다.'

export async function loadAttendance(date, storageKey) {
  const db = await getDB(storageKey)
  return db.get(STORES.attendance, date)
}

export async function saveAttendance(date, members, existing, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction([STORES.attendance, STORES.fines, STORES.meta], 'readwrite')
  const attendance = tx.objectStore(STORES.attendance)
  const previous = await attendance.get(date)
  const now = Date.now()
  if (!previous && date !== format(now, 'yyyy-MM-dd')) throw new Error('새 출석 기록은 오늘 날짜로만 저장할 수 있습니다.')
  if (previous && !canChangeAttendance(previous, now)) throw new Error(expiredAttendanceMessage)
  if (Boolean(previous) !== existing) throw new Error('출석 기록이 변경되었습니다. 창을 닫고 다시 열어 주세요.')

  const saved = {
    date,
    createdAt: previous ? attendancePublishedAt(previous) : now,
    members: { ...previous?.members },
  }
  for (const member of members) {
    const original = previous?.members[member.id]
    saved.members[member.id] = {
      attended: member.attended,
      fineChecked: member.fineChecked,
      memberName: original?.memberName || member.name,
      nickname: original?.nickname ?? member.nickname ?? '',
    }
  }
  const settings = await tx.objectStore(STORES.meta).get(fineSettingsKey)
  const changes = await syncAttendanceFines(tx.objectStore(STORES.fines), date, saved.members, previous?.members, settings?.value?.absenceAmount ?? 0, now)
  await Promise.all([attendance.put(saved), tx.done])
  return { record: saved, changes }
}

export async function deleteAttendance(date, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction([STORES.attendance, STORES.fines], 'readwrite')
  const attendance = tx.objectStore(STORES.attendance)
  const record = await attendance.get(date)
  if (!record) return []
  if (!canChangeAttendance(record)) throw new Error(expiredAttendanceMessage)
  const changes = await syncAttendanceFines(tx.objectStore(STORES.fines), date, {}, record.members)
  await Promise.all([attendance.delete(date), tx.done])
  return changes
}

async function syncAttendanceFines(store, date, members, previous = {}, amount, now) {
  const changes = []
  const memberIds = new Set([...Object.keys(previous), ...Object.keys(members)])
  for (const memberId of memberIds) {
    const id = `attendance:${date}:${memberId}`
    const entry = members[memberId]
    const fined = entry?.attended === false && entry.fineChecked
    const prior = previous[memberId]
    const previouslyFined = prior?.attended === false && prior.fineChecked
    const existing = await store.get(id)
    if (fined && !previouslyFined && !existing) {
      const fine = {
        id, memberId, date, amount, reason: '정모 불참', source: 'attendance',
        status: 'unpaid', datePaid: '', notes: '', createdAt: now,
      }
      await store.add(fine)
      changes.push({ id, fine })
    } else if (!fined && existing?.status === 'unpaid') {
      await store.delete(id)
      changes.push({ id, fine: null })
    }
  }
  return changes
}

// Preserve names for older records that used only a reference to the member.
export async function preserveAttendanceAndDeleteMember(id, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction([STORES.attendance, STORES.members, STORES.payments, STORES.fines], 'readwrite')
  const memberStore = tx.objectStore(STORES.members)
  const attendanceStore = tx.objectStore(STORES.attendance)
  const paymentStore = tx.objectStore(STORES.payments)
  const fineStore = tx.objectStore(STORES.fines)
  const [member, records, paymentIds, fineIds] = await Promise.all([
    memberStore.get(id),
    attendanceStore.getAll(),
    paymentStore.index('byMember').getAllKeys(id),
    fineStore.index('byMember').getAllKeys(id),
  ])
  if (member) {
    for (const record of records) {
      const entry = record.members[id]
      if (!entry || (entry.memberName && entry.nickname !== undefined)) continue
      record.members[id] = {
        ...entry,
        memberName: entry.memberName || member.name,
        nickname: entry.nickname ?? member.nickname ?? '',
      }
      await attendanceStore.put(record)
    }
  }
  await Promise.all([
    memberStore.delete(id),
    ...paymentIds.map((key) => paymentStore.delete(key)),
    ...fineIds.map((key) => fineStore.delete(key)),
    tx.done,
  ])
  return records
}
