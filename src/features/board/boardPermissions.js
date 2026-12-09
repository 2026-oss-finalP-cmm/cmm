export function canWritePost(actor) {
  return actor.role === 'member'
}

export function canEditPost(actor, post) {
  return canWritePost(actor) && post.authorId === actor.id
}

export function canDeleteEntry(actor, entry) {
  return actor.role === 'president' || entry.authorId === actor.id
}
