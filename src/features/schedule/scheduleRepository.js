import { getAll, getDB, put, remove, STORES } from '../../db/db'
import { uid } from '../../utils/format'

const apiBase = import.meta.env.VITE_SCHEDULE_API_URL?.replace(/\/$/, '')

async function request(path, method = 'GET', data) {
  const response = await fetch(`${apiBase}${path}`, {
    method,
    credentials: 'include',
    ...(data && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  })
  if (!response.ok) throw new Error(`Schedule request failed: ${response.status}`)
  if (response.status !== 204) return response.json()
}

export function listEvents() {
  return apiBase ? request('/events') : getAll(STORES.clubEvents)
}

export async function saveEvent(data, id) {
  if (apiBase) {
    return id ? request(`/events/${encodeURIComponent(id)}`, 'PATCH', data) : request('/events', 'POST', data)
  }
  if (!id) {
    const event = { ...data, id: uid('event') }
    await put(STORES.clubEvents, event)
    return event
  }
  const db = await getDB()
  const tx = db.transaction(STORES.clubEvents, 'readwrite')
  const previous = await tx.store.get(id)
  if (!previous) throw new Error('Event not found')
  const event = { ...previous, ...data }
  await Promise.all([tx.store.put(event), tx.done])
  return event
}

export function deleteEvent(id) {
  return apiBase ? request(`/events/${encodeURIComponent(id)}`, 'DELETE') : remove(STORES.clubEvents, id)
}
