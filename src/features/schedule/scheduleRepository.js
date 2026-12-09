import { getAll, getDB, put, STORES } from '../../db/db'
import { uid } from '../../utils/format'

const apiBase = import.meta.env.VITE_SCHEDULE_API_URL?.replace(/\/$/, '')

export function canChangeEvent(actor, event) {
  return actor.role === 'president' || event.authorId === actor.id
}

async function request(actor, path, method = 'GET', data) {
  const response = await fetch(`${apiBase}/clubs/${encodeURIComponent(actor.clubId)}${path}`, {
    method,
    credentials: 'include',
    ...(data && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  })
  if (!response.ok) throw new Error(`Schedule request failed: ${response.status}`)
  if (response.status !== 204) return response.json()
}

export function listEvents(actor) {
  return apiBase ? request(actor, '/events') : getAll(STORES.clubEvents, actor.storageKey)
}

export async function saveEvent(actor, data, id) {
  if (apiBase) {
    return id ? request(actor, eventPath(id), 'PATCH', data) : request(actor, '/events', 'POST', data)
  }
  if (!id) {
    const event = { ...data, id: uid('event'), authorId: actor.id }
    await put(STORES.clubEvents, event, actor.storageKey)
    return event
  }
  return changeEvent(actor, id, (previous) => ({ ...previous, ...data, id: previous.id, authorId: previous.authorId }))
}

export function deleteEvent(actor, id) {
  return apiBase ? request(actor, eventPath(id), 'DELETE') : changeEvent(actor, id, () => null)
}

function eventPath(id) {
  return `/events/${encodeURIComponent(id)}`
}

async function changeEvent(actor, id, update) {
  const db = await getDB(actor.storageKey)
  const tx = db.transaction(STORES.clubEvents, 'readwrite')
  const previous = await tx.store.get(id)
  if (!previous || !canChangeEvent(actor, previous)) throw new Error('Event change denied')
  const event = update(previous)
  await Promise.all([event ? tx.store.put(event) : tx.store.delete(id), tx.done])
  return event
}
