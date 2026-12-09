import { getDB, put, STORES } from '../../db/db.js'

export const fineSettingsKey = 'fineSettings'
export const defaultFineSettings = { absenceAmount: 0, presets: [] }

export async function loadFineSettings(storageKey) {
  const db = await getDB(storageKey)
  const entry = await db.get(STORES.meta, fineSettingsKey)
  return entry?.value ?? defaultFineSettings
}

export function saveFineSettings(settings, storageKey) {
  return put(STORES.meta, { key: fineSettingsKey, value: settings }, storageKey)
}

export function attendanceCounts(records) {
  const counts = new Map()
  for (const record of records) {
    for (const [id, entry] of Object.entries(record.members)) {
      if (entry.attended !== false) continue
      const member = counts.get(id) ?? { absences: 0, fines: 0 }
      member.absences++
      if (entry.fineChecked) member.fines++
      counts.set(id, member)
    }
  }
  return counts
}
