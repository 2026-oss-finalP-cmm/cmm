import { getDB, STORES } from '../../db/db'

const profileKey = 'clubProfile'

function withClubDefaults(profile) {
  const name = profile?.name || 'HAC'
  return { ...profile, name, division: profile?.division || (name === 'HAC' ? '전시분과' : '') }
}

export async function loadClubProfile() {
  const db = await getDB()
  const entry = await db.get(STORES.meta, profileKey)
  return withClubDefaults(entry?.value)
}

export async function saveClubProfile(profile) {
  const db = await getDB()
  const tx = db.transaction(STORES.meta, 'readwrite')
  const previous = await tx.store.get(profileKey)
  const value = withClubDefaults({ ...previous?.value, ...profile, name: previous?.value?.name })
  await Promise.all([tx.store.put({ key: profileKey, value }), tx.done])
  return value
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
