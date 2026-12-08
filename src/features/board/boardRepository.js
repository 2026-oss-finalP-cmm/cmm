import { getAll, getDB, put, STORES } from '../../db/db'
import { uid } from '../../utils/format'

const apiBase = import.meta.env.VITE_BOARD_API_URL?.replace(/\/$/, '')
export const usesBoardApi = Boolean(apiBase)

async function request(path, method = 'GET', data) {
  const response = await fetch(`${apiBase}${path}`, {
    method,
    credentials: 'include',
    ...(data && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  })
  if (!response.ok) throw new Error(`Board request failed: ${response.status}`)
  if (response.status !== 204) return response.json()
}

export function loadBoardSession() {
  return request('/session')
}

export async function listPosts() {
  const posts = await (apiBase ? request('/posts') : getAll(STORES.boardPosts))
  return posts.sort((a, b) => b.createdAt - a.createdAt)
}

function createEntry(prefix, author, body) {
  return { id: uid(prefix), authorId: author.id, authorName: author.name, body, createdAt: Date.now() }
}

export async function createPost(author, body) {
  if (apiBase) return request('/posts', 'POST', { body })
  const post = createEntry('post', author, body)
  await put(STORES.boardPosts, post)
  return post
}

export function createComment(postId, author, body) {
  if (apiBase) return request(commentPath(postId), 'POST', { body })
  return updateComments(postId, (comments) => [...comments, createEntry('comment', author, body)])
}

export function editComment(postId, commentId, author, body) {
  if (apiBase) return request(commentPath(postId, commentId), 'PATCH', { body })
  return updateOwnComment(postId, commentId, author, (comment) => ({
    ...comment, body, updatedAt: Date.now(),
  }))
}

export function deleteComment(postId, commentId, author) {
  if (apiBase) return request(commentPath(postId, commentId), 'DELETE')
  return updateOwnComment(postId, commentId, author, () => null)
}

function commentPath(postId, commentId) {
  const path = `${postPath(postId)}/comments`
  return commentId === undefined ? path : `${path}/${encodeURIComponent(commentId)}`
}

function updateOwnComment(postId, commentId, author, update) {
  return updateComments(postId, (comments) => {
    const comment = comments.find((entry) => entry.id === commentId)
    if (!comment || comment.authorId !== author?.id) throw new Error('Comment owner required')
    const updated = update(comment)
    return updated
      ? comments.map((entry) => entry.id === commentId ? updated : entry)
      : comments.filter((entry) => entry.id !== commentId)
  })
}

async function updateComments(postId, update) {
  const db = await getDB()
  const tx = db.transaction(STORES.boardPosts, 'readwrite')
  const post = await tx.store.get(postId)
  if (!post) throw new Error('Post not found')
  const updated = { ...post, comments: update(post.comments ?? []) }
  await Promise.all([tx.store.put(updated), tx.done])
  return updated
}

export function editPost(postId, author, body) {
  if (apiBase) return request(postPath(postId), 'PATCH', { body })
  return updateOwnPost(postId, author, (post) => ({ ...post, body, updatedAt: Date.now() }))
}

export function deletePost(postId, author) {
  if (apiBase) return request(postPath(postId), 'DELETE')
  return updateOwnPost(postId, author, () => null)
}

function postPath(postId) {
  return `/posts/${encodeURIComponent(postId)}`
}

async function updateOwnPost(postId, author, update) {
  const db = await getDB()
  const tx = db.transaction(STORES.boardPosts, 'readwrite')
  const post = await tx.store.get(postId)
  if (!post || post.authorId !== author?.id) throw new Error('Post owner required')
  const updated = update(post)
  await Promise.all([updated ? tx.store.put(updated) : tx.store.delete(postId), tx.done])
  return updated
}
