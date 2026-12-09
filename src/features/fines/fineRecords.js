import { format } from 'date-fns'
import { getDB, STORES } from '../../db/db.js'
import { uid } from '../../utils/format.js'

export function groupFineRecords(fines, members, { query, filter, range }) {
  const counts = new Map()
  const people = new Map(members.map((member) => [member.id, member.name]))
  const groups = new Map()
  for (const fine of fines) {
    counts.set(fine.memberId, (counts.get(fine.memberId) ?? 0) + 1)
    const key = fine.source === 'attendance'
      ? `attendance:${fine.date}:${fine.amount}`
      : fine.batchId ?? fine.id
    const group = groups.get(key) ?? []
    group.push({ ...fine, memberName: people.get(fine.memberId) || '알 수 없는 멤버' })
    groups.set(key, group)
  }

  const text = query.trim().toLowerCase()
  return Array.from(groups, ([key, entries]) => {
    entries.sort((a, b) => counts.get(b.memberId) - counts.get(a.memberId) || a.memberName.localeCompare(b.memberName, 'ko'))
    return { key, entries, lead: entries[0] }
  }).filter(({ entries }) => entries.some((fine) =>
    (!range || (fine.date >= range.start && fine.date <= range.end))
    && (filter === 'all' || fine.status === filter)
    && (fine.memberName.toLowerCase().includes(text) || (fine.reason ?? '').toLowerCase().includes(text)),
  )).sort((a, b) => b.lead.date.localeCompare(a.lead.date) || (b.lead.createdAt ?? 0) - (a.lead.createdAt ?? 0))
}

export async function saveFineBatch(data, existingIds, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction([STORES.fines, STORES.members], 'readwrite')
  const store = tx.objectStore(STORES.fines)
  const existing = await Promise.all(existingIds.map((id) => store.get(id)))
  if (existing.some((fine) => !fine || fine.source === 'attendance')) throw new Error('Fine record unavailable')
  const memberIds = [...new Set(data.memberIds)]
  const members = await Promise.all(memberIds.map((id) => tx.objectStore(STORES.members).get(id)))
  if (!members.length || members.some((member) => !member)) throw new Error('Member unavailable')
  const previous = new Map(existing.map((fine) => [fine.memberId, fine]))
  const batchId = existing[0]?.batchId ?? uid('finebatch')
  const records = memberIds.map((memberId) => {
    const prior = previous.get(memberId)
    const keep = data.status === 'keep'
    const status = keep ? prior?.status ?? 'unpaid' : data.status
    return {
      ...prior,
      batchId, memberId, status,
      id: prior?.id ?? uid('fine'),
      reason: data.reason.trim(),
      amount: Number(data.amount),
      date: data.date,
      datePaid: status === 'paid' ? (keep ? prior?.datePaid || '' : data.datePaid || format(new Date(), 'yyyy-MM-dd')) : '',
      notes: data.notes || '',
      createdAt: prior?.createdAt ?? Date.now(),
    }
  })
  const removed = existing.filter(({ memberId }) => !memberIds.includes(memberId))
  await Promise.all([...removed.map(({ id }) => store.delete(id)), ...records.map((fine) => store.put(fine)), tx.done])
  return records
}

export async function deleteFineBatch(ids, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction(STORES.fines, 'readwrite')
  const records = await Promise.all(ids.map((id) => tx.store.get(id)))
  if (records.some((fine) => fine?.source === 'attendance')) throw new Error('Attendance fine')
  await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done])
}
