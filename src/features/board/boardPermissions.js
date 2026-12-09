export function canWritePost(actor) {
  return actor?.role === 'member' || actor?.role === 'president'
}

export function canEditPost(actor, post) {
  return actor?.role === 'member' && post.authorId === actor.id
}

export function canDeleteEntry(actor, entry) {
  return actor.role === 'president' || entry.authorId === actor.id
}
