import { openDB } from 'idb'

const DB_NAME = 'makki-club-db'
const DB_VERSION = 4

export const STORES = {
  members: 'members',
  months: 'months',
  payments: 'payments',
  fines: 'fines',
  expenses: 'expenses',
  activity: 'activity',
  boardPosts: 'boardPosts',
  attendance: 'attendance',
  clubEvents: 'clubEvents',
  meta: 'meta',
}

const databases = new Map()

export function getDB(storageKey) {
  const name = storageKey ? `${DB_NAME}:${storageKey}` : DB_NAME
  if (!databases.has(name)) {
    const dbPromise = openDB(name, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORES.members)) {
          db.createObjectStore(STORES.members, { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains(STORES.months)) {
          db.createObjectStore(STORES.months, { keyPath: 'id' }) // id = "YYYY-MM"
        }
        if (!db.objectStoreNames.contains(STORES.payments)) {
          const s = db.createObjectStore(STORES.payments, { keyPath: 'id' })
          s.createIndex('byMonth', 'monthId')
          s.createIndex('byMember', 'memberId')
        }
        if (!db.objectStoreNames.contains(STORES.fines)) {
          const s = db.createObjectStore(STORES.fines, { keyPath: 'id' })
          s.createIndex('byMember', 'memberId')
          s.createIndex('byStatus', 'status')
        }
        if (!db.objectStoreNames.contains(STORES.expenses)) {
          const s = db.createObjectStore(STORES.expenses, { keyPath: 'id' })
          s.createIndex('byMonth', 'monthId')
        }
        if (!db.objectStoreNames.contains(STORES.activity)) {
          db.createObjectStore(STORES.activity, { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains(STORES.boardPosts)) {
          db.createObjectStore(STORES.boardPosts, { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains(STORES.attendance)) {
          db.createObjectStore(STORES.attendance, { keyPath: 'date' })
        }
        if (!db.objectStoreNames.contains(STORES.clubEvents)) {
          db.createObjectStore(STORES.clubEvents, { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains(STORES.meta)) {
          db.createObjectStore(STORES.meta, { keyPath: 'key' })
        }
      },
    }).catch((error) => {
      databases.delete(name)
      throw error
    })
    databases.set(name, dbPromise)
  }
  return databases.get(name)
}

export async function getAll(store, storageKey) {
  const db = await getDB(storageKey)
  return db.getAll(store)
}

export async function put(store, value, storageKey) {
  const db = await getDB(storageKey)
  return db.put(store, value)
}

export async function bulkPut(store, values, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction(store, 'readwrite')
  await Promise.all(values.map((v) => tx.store.put(v)))
  await tx.done
}

export async function remove(store, id, storageKey) {
  const db = await getDB(storageKey)
  return db.delete(store, id)
}

export async function getByIndex(store, index, value, storageKey) {
  const db = await getDB(storageKey)
  return db.getAllFromIndex(store, index, value)
}

export async function clearAll(storageKey) {
  const db = await getDB(storageKey)
  const names = Object.values(STORES)
  const tx = db.transaction(names, 'readwrite')
  await Promise.all(names.map((n) => tx.objectStore(n).clear()))
  await tx.done
}

export async function exportAllData(storageKey) {
  const db = await getDB(storageKey)
  const names = Object.values(STORES)
  const data = {}
  for (const n of names) {
    data[n] = await db.getAll(n)
  }
  data.exportedAt = new Date().toISOString()
  data.version = DB_VERSION
  return data
}

export async function importAllData(data, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction(Object.values(STORES), 'readwrite')
  await Promise.all([...Object.values(STORES).map(async (name) => {
    const store = tx.objectStore(name)
    await store.clear()
    if (Array.isArray(data[name])) await Promise.all(data[name].map((record) => store.put(record)))
  }), tx.done])
}
