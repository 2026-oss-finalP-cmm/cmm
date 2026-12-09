export const fineStatuses = [
  { value: 'paid', label: '납부' },
  { value: 'unpaid', label: '미납부' },
  { value: 'skipped', label: '넘어가기' },
]

export function isFinePending(fine) {
  return fine.status !== 'paid' && fine.status !== 'skipped'
}

export function pendingFineTotals(fines) {
  const members = new Set()
  let amount = 0
  for (const fine of fines) {
    if (!isFinePending(fine)) continue
    members.add(fine.memberId)
    amount += Number(fine.amount) || 0
  }
  return { memberCount: members.size, amount }
}
