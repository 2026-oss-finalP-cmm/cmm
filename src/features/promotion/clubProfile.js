import { getDB, put, STORES } from '../../db/db'

const profileKey = 'clubProfile'

export async function loadClubProfile() {
  const db = await getDB()
  const entry = await db.get(STORES.meta, profileKey)
  return entry?.value ?? {}
}

export function saveClubProfile(profile) {
  return put(STORES.meta, { key: profileKey, value: profile })
}

export function websiteUrl(value) {
  if (!value?.trim()) return ''
  try {
    const url = new URL(value.trim())
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export function profilePhoto(value) {
  return typeof value === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,/i.test(value) ? value : ''
}
