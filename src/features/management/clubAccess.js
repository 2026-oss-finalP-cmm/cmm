export const presidentPages = ['attendance', 'payments', 'fines', 'news']

export function managementPath(clubId) {
  return `/admin/${encodeURIComponent(clubId)}`
}

export function clubRole(user, clubId) {
  const clubs = (user?.clubIds ?? []).map(String)
  if (!clubs.includes(String(clubId))) return null
  const assigned = user.clubRoles?.[clubId]
  if (assigned === 'president' || assigned === 'member') return assigned
  return user.role === 'admin' && clubs[0] === String(clubId) ? 'president' : 'member'
}
