import { getAll, getDB, put, STORES } from '../../db/db'
import { uid } from '../../utils/format'
import { canDeleteEntry, canEditPost, canWritePost } from './boardPermissions'

import { changeClubList, getClubList, isUsingSample } from '../../api/mockapi'

const apiBase = import.meta.env.VITE_BOARD_API_URL?.replace(/\/$/, '')
// 게시판 저장 위치 (위에서부터 우선)
//   1) VITE_BOARD_API_URL 이 있으면 그 서버
//   2) VITE_API_BASE(MockAPI)가 있으면 동아리(clubs) 칸의 board 배열 -> 다른 기기·부원도 같은 글을 봄
//   3) 둘 다 없으면 이 브라우저의 IndexedDB
const useMockApi = !apiBase && !isUsingSample

async function request(actor, path, method = 'GET', data) {
  const response = await fetch(`${apiBase}/clubs/${encodeURIComponent(actor.clubId)}${path}`, {
    method,
    credentials: 'include',
    ...(data && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  })
  if (!response.ok) throw new Error(`Board request failed: ${response.status}`)
  if (response.status !== 204) return response.json()
}

export async function listPosts(actor) {
  const posts = await (apiBase ? request(actor, '/posts')
    : useMockApi ? getClubList(actor.clubId, 'board')
      : getAll(STORES.boardPosts, actor.storageKey))
  return posts.sort((a, b) => b.createdAt - a.createdAt)
}

function createEntry(prefix, actor, body) {
  return { id: uid(prefix), authorId: actor.id, authorName: actor.name, body, createdAt: Date.now() }
}

export async function createPost(actor, body) {
  if (!canWritePost(actor)) throw new Error('Post creation denied')
  if (apiBase) return request(actor, '/posts', 'POST', { body })
  const post = createEntry('post', actor, body)
  if (useMockApi) {
    await changeClubList(actor.clubId, 'board', (posts) => [...posts, post])
    return post
  }
  await put(STORES.boardPosts, post, actor.storageKey)
  return post
}

export function createComment(postId, actor, body) {
  if (apiBase) return request(actor, commentPath(postId), 'POST', { body })
  return updateComments(postId, actor, (comments) => [...comments, createEntry('comment', actor, body)])
}

export function editComment(postId, commentId, actor, body) {
  if (apiBase) return request(actor, commentPath(postId, commentId), 'PATCH', { body })
  return updateComments(postId, actor, (comments) => {
    const target = comments.find((comment) => comment.id === commentId)
    if (!target || target.authorId !== actor.id) throw new Error('Comment owner required')
    return comments.map((comment) => comment.id === commentId ? { ...comment, body, updatedAt: Date.now() } : comment)
  })
}

export function deleteComment(postId, commentId, actor) {
  if (apiBase) return request(actor, commentPath(postId, commentId), 'DELETE')
  return updateComments(postId, actor, (comments) => {
    const target = comments.find((comment) => comment.id === commentId)
    if (!target || !canDeleteEntry(actor, target)) throw new Error('Comment deletion denied')
    return comments.filter((comment) => comment.id !== commentId)
  })
}

function commentPath(postId, commentId) {
  const path = `${postPath(postId)}/comments`
  return commentId === undefined ? path : `${path}/${encodeURIComponent(commentId)}`
}

function updateComments(postId, actor, update) {
  return updatePost(postId, actor, (post) => ({ ...post, comments: update(post.comments ?? []) }))
}

export function editPost(postId, actor, body) {
  if (apiBase) return request(actor, postPath(postId), 'PATCH', { body })
  return updatePost(postId, actor, (post) => {
    if (!canEditPost(actor, post)) throw new Error('Post edit denied')
    return { ...post, body, updatedAt: Date.now() }
  })
}

export function deletePost(postId, actor) {
  if (apiBase) return request(actor, postPath(postId), 'DELETE')
  return updatePost(postId, actor, (post) => {
    if (!canDeleteEntry(actor, post)) throw new Error('Post deletion denied')
    return null
  })
}

function postPath(postId) {
  return `/posts/${encodeURIComponent(postId)}`
}

async function updatePost(postId, actor, update) {
  // MockAPI 모드: board 배열에서 글을 찾아 바꾸고(null 이면 삭제) 배열 전체를 다시 저장
  if (useMockApi) {
    let updated
    await changeClubList(actor.clubId, 'board', (posts) => {
      const post = posts.find((item) => item.id === postId)
      if (!post) throw new Error('Post not found')
      updated = update(post)
      return updated ? posts.map((item) => item.id === postId ? updated : item) : posts.filter((item) => item.id !== postId)
    })
    return updated
  }
  const db = await getDB(actor.storageKey)
  const tx = db.transaction(STORES.boardPosts, 'readwrite')
  const post = await tx.store.get(postId)
  if (!post) throw new Error('Post not found')
  const updated = update(post)
  await Promise.all([updated ? tx.store.put(updated) : tx.store.delete(postId), tx.done])
  return updated
}
