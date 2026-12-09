import { getDB, STORES } from '../../db/db'

const profileKey = 'clubProfile'

function withClubDefaults(club, profile) {
  return {
    division: club.category ? `${club.category}분과` : '',
    tagline: club.intro,
    description: club.description || club.intro,
    roomLocation: club.place,
    joinUrl: club.applyUrl,
    recruitmentStart: club.recruitStart,
    recruitmentEnd: club.recruitEnd,
    photo: club.photo || club.imageUrl || club.image || club.logoUrl,
    ...profile,
    name: club.name,
  }
}

export async function loadClubProfile(club, storageKey) {
  const db = await getDB(storageKey)
  const entry = await db.get(STORES.meta, profileKey)
  return withClubDefaults(club, entry?.value)
}

export async function saveClubProfile(profile, club, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction(STORES.meta, 'readwrite')
  const previous = await tx.store.get(profileKey)
  const value = withClubDefaults(club, { ...previous?.value, ...profile })
  await Promise.all([tx.store.put({ key: profileKey, value }), tx.done])
  return value
}

export function websiteUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value.trim())
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export function profilePhoto(value) {
  return typeof value === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,/i.test(value) ? value : websiteUrl(value)
}
