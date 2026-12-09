import { useRef, useState } from 'react'
import { formatMonthDay } from '../../utils/format'
import { createComment, deleteComment, editComment } from './boardRepository'
import { canDeleteEntry } from './boardPermissions'

export default function PostComments({ post, author, onChange }) {
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)

  async function save(action, onSuccess) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      onChange(await action())
      onSuccess()
    } catch {
      setError('댓글을 변경하지 못했습니다. 다시 시도해 주세요.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <div className="mt-3 space-y-2 border-l-2 border-cloud-200 pl-3 dark:border-white/10">
      <p className="text-xs font-semibold text-ink-400">댓글 {post.comments?.length ?? 0}개</p>
      {(post.comments ?? []).map((comment) => (
        <div key={comment.id} className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-400">
            <span>{comment.authorName} · {formatMonthDay(comment.createdAt)}{comment.updatedAt && ' · 수정됨'}</span>
            {author.id === comment.authorId && (
                <button type="button" disabled={busy} className="text-blue-600" onClick={() => {
                  setDeleting(null)
                  setEditing({ id: comment.id, body: comment.body })
                }}>수정</button>
            )}
            {canDeleteEntry(author, comment) && (
                <button type="button" disabled={busy} className="text-rose-600" onClick={() => {
                  setEditing(null)
                  setDeleting(comment.id)
                }}>삭제</button>
            )}
          </div>
          {editing?.id === comment.id ? (
            <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => {
              event.preventDefault()
              if (editing.body.trim()) save(
                () => editComment(post.id, comment.id, author, editing.body.trim()),
                () => setEditing(null),
              )
            }}>
              <input className="input flex-1" aria-label="댓글 수정" maxLength={1000} value={editing.body}
                disabled={busy} onChange={(event) => setEditing({ ...editing, body: event.target.value })} />
              <button className="btn-primary" disabled={busy || !editing.body.trim()}>저장</button>
              <button type="button" className="btn-secondary" disabled={busy} onClick={() => setEditing(null)}>취소</button>
            </form>
          ) : <p className="whitespace-pre-wrap text-sm">{comment.body}</p>}
          {deleting === comment.id && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>이 댓글을 삭제할까요?</span>
              <button type="button" className="text-rose-600" disabled={busy} onClick={() => save(
                () => deleteComment(post.id, comment.id, author),
                () => setDeleting(null),
              )}>삭제 확인</button>
              <button type="button" disabled={busy} onClick={() => setDeleting(null)}>취소</button>
            </div>
          )}
        </div>
      ))}
      {author && (
        <form className="flex items-center gap-2" onSubmit={(event) => {
          event.preventDefault()
          if (draft.trim()) save(() => createComment(post.id, author, draft.trim()), () => setDraft(''))
        }}>
          <input className="input min-w-0 flex-1" aria-label="댓글 내용" placeholder="댓글을 입력하세요"
            maxLength={1000} value={draft} disabled={busy} onChange={(event) => setDraft(event.target.value)} />
          <button className="btn-primary shrink-0" disabled={busy || !draft.trim()}>등록</button>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
    </div>
  )
}
