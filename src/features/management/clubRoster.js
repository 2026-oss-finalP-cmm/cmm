import { getDB, STORES } from '../../db/db'
import { buildSeedMembers } from '../../db/seed'
import { currentMonthId } from '../../utils/month'

export async function loadClubMembersAndMonths(roster, storageKey) {
  const db = await getDB(storageKey)
  const tx = db.transaction([STORES.members, STORES.months], 'readwrite')
  const memberStore = tx.objectStore(STORES.members)
  const monthStore = tx.objectStore(STORES.months)
  const [saved, months] = await Promise.all([memberStore.getAll(), monthStore.getAll()])

  if (!storageKey && !saved.length && !months.length) {
    for (const member of buildSeedMembers()) {
      await memberStore.add(member)
      saved.push(member)
    }
  }

  const memberAccounts = new Set(saved.map((member) => member.accountId))
  const rosterIds = new Set(roster.map(({ id }) => id))
  for (const { id, name } of roster) {
    if (memberAccounts.has(id)) continue
    const now = Date.now()
    const member = { id: `account:${id}`, accountId: id, name, status: 'active', createdAt: now }
    await memberStore.add(member)
    saved.push(member)
  }

  const monthId = currentMonthId()
  if (!months.some(({ id }) => id === monthId)) {
    const month = { id: monthId, createdAt: Date.now() }
    await monthStore.add(month)
    months.push(month)
  }

  await tx.done
  return {
    members: saved.filter((member) => !member.accountId || rosterIds.has(member.accountId)),
    storedMemberIds: new Set(saved.map(({ id }) => id)),
    months,
  }
}
