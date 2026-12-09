import { getDB, STORES } from './db'
import { uid } from '../utils/format'
import { currentSemester } from '../utils/semester'

export async function createMember(data, semesterId = currentSemester().id, storageKey) {
  const createdAt = Date.now()
  const member = {
    id: uid('mem'),
    name: data.name.trim(),
    nickname: data.nickname.trim(),
    birthDate: data.birthDate,
    phone: data.phone.trim(),
    notes: data.notes,
    joiningDate: new Date(createdAt).toISOString().slice(0, 10),
    semesterDues: { [semesterId]: data.initialPaymentStatus },
    status: 'active',
    createdAt,
  }
  const db = await getDB(storageKey)
  await db.add(STORES.members, member)
  return member
}

export function saveMemberChanges(id, patch, storageKey) {
  return updateStoredMember(id, storageKey, (member) => {
    const updated = { ...member, ...patch }
    if (updated.status === 'graduated' && member.status !== 'graduated') {
      updated.statusBeforeGraduation = member.status
    } else if (updated.status !== 'graduated') {
      delete updated.statusBeforeGraduation
    }
    return updated
  })
}

export function saveSemesterDues(id, semesterId, status, storageKey) {
  return updateStoredMember(id, storageKey, (member) => ({
    ...member,
    semesterDues: { ...member.semesterDues, [semesterId]: status },
  }))
}

async function updateStoredMember(id, storageKey, update) {
  const db = await getDB(storageKey)
  const tx = db.transaction(STORES.members, 'readwrite')
  const member = await tx.store.get(id)
  if (!member) throw new Error('Member not found')
  const updated = update(member)
  await Promise.all([tx.store.put(updated), tx.done])
  return updated
}
