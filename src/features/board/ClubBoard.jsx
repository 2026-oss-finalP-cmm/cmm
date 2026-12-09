import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Pencil } from 'lucide-react'
import { createPost, listPosts } from './boardRepository'
import BoardPost from './BoardPost'
import { useData } from '../../context/DataContext'
import { canWritePost } from './boardPermissions'

export default function ClubBoard() {
  const { actor: author } = useData()
  const [posts, setPosts] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [writeFailed, setWriteFailed] = useState(false)
  const [writing, setWriting] = useState(false)
  const [draft, setDraft] = useState('')
  const submitting = useRef(false)
  const canWrite = Boolean(posts && canWritePost(author))
  const hasText = Boolean(draft.trim())

  useEffect(() => {
    let cancelled = false
    listPosts(author)
      .then((entries) => {
        if (!cancelled) setPosts(entries)
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true)
      })
    return () => { cancelled = true }
  }, [author])

  async function publish(event) {
    event.preventDefault()
    if (!canWrite || !hasText || submitting.current) return

    submitting.current = true
    setWriting(true)
    setWriteFailed(false)
    try {
      const post = await createPost(author, draft.trim())
      setPosts((entries) => [post, ...entries])
      setDraft('')
    } catch {
      setWriteFailed(true)
    } finally {
      submitting.current = false
      setWriting(false)
    }
  }

  return (
    <section className="card space-y-4" aria-labelledby="club-board-title">
      <h3 id="club-board-title" className="font-display font-bold text-ink-900 dark:text-white">동아리 게시판</h3>
      <div className="min-h-28">
        {loadFailed && <p role="alert" className="text-sm text-rose-600">게시글을 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>}
        {!posts && !loadFailed && <p role="status" className="text-sm text-ink-400">게시글을 불러오는 중…</p>}
        {posts?.length === 0 && <p className="text-sm text-ink-400">아직 게시글이 없습니다.</p>}
        {posts?.length > 0 && (
          <ul className="divide-y divide-cloud-100 dark:divide-white/5">
            {posts.map((post) => (
              <BoardPost
                key={JSON.stringify([post.id, author?.id])}
                post={post}
                author={author}
                onEdit={(updated) => setPosts((entries) => entries.map((entry) => entry.id === updated.id
                  ? { ...entry, body: updated.body, updatedAt: updated.updatedAt }
                  : entry))}
                onDelete={(id) => setPosts((entries) => entries.filter((entry) => entry.id !== id))}
                onCommentChange={(updated) => setPosts((entries) => entries.map((entry) => entry.id === updated.id
                  ? { ...entry, comments: updated.comments }
                  : entry))}
              />
            ))}
          </ul>
        )}
      </div>
      {canWritePost(author) && (
        <form onSubmit={publish} className="space-y-2">
          <div className="flex items-center gap-2 rounded-full border border-cloud-200 bg-cloud-50 px-2 py-1 focus-within:border-blue-500 dark:border-white/10 dark:bg-white/5">
            <span
              aria-hidden="true"
              className="grid size-[36px] shrink-0 place-items-center"
            >
              <Pencil className="size-[18px] text-ink-900 dark:text-white" size={18} />
            </span>
            <input
              aria-label="게시글 내용"
              placeholder="게시글을 입력하세요"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={!canWrite || writing}
              maxLength={5000}
              className="min-w-0 flex-1 bg-transparent px-1 text-sm text-ink-900 outline-none placeholder:text-ink-400 dark:text-white"
            />
            <button
              type="submit"
              aria-label={writing ? '게시 중' : '게시하기'}
              disabled={!canWrite || !hasText || writing}
              className="group grid size-[36px] shrink-0 place-items-center rounded-full border border-ink-400 dark:border-white/35"
            >
              <span className={`grid size-[28px] place-items-center rounded-full transition-colors ${canWrite && hasText ? 'bg-blue-600 text-white group-enabled:group-hover:bg-blue-700' : 'bg-cloud-200 text-black dark:bg-white/15 dark:text-white'}`}>
                <ArrowUp size={16} aria-hidden="true" />
              </span>
            </button>
          </div>
          {writeFailed && <p role="alert" className="text-sm text-rose-600">게시글을 저장하지 못했습니다. 다시 시도해 주세요.</p>}
        </form>
      )}
    </section>
  )
}
