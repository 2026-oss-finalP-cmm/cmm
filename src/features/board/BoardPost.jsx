import { useRef, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { formatDate } from '../../utils/format'
import { deletePost, editPost } from './boardRepository'
import PostComments from './PostComments'
import { canDeleteEntry, canEditPost } from './boardPermissions'

const actionClass = 'grid min-h-10 min-w-12 place-items-center rounded-lg px-3 hover:bg-cloud-100 disabled:opacity-50 dark:hover:bg-white/10'

export default function BoardPost({ post, author, onEdit, onDelete, onCommentChange }) {
  const [mode, setMode] = useState(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const canEdit = canEditPost(author, post)
  const canDelete = canDeleteEntry(author, post)

  function openMode(nextMode) {
    setError('')
    setDraft(post.body)
    setMode(nextMode)
  }

  async function save(event) {
    event.preventDefault()
    if (pending.current) return
    if (mode === 'edit' ? !canEdit || !draft.trim() : !canDelete) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      if (mode === 'delete') {
        await deletePost(post.id, author)
        onDelete(post.id)
      } else {
        onEdit(await editPost(post.id, author, draft.trim()))
        setMode(null)
      }
    } catch {
      setError('게시글을 변경하지 못했습니다. 다시 시도해 주세요.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <li className="space-y-1 py-3 [overflow-wrap:anywhere]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {post.title && <h4 className="font-semibold text-ink-900 dark:text-white">{post.title}</h4>}
          <p className="text-xs text-ink-400">{post.authorName} · {formatDate(post.createdAt)}{post.updatedAt && ' · 수정됨'}</p>
        </div>
        {(canEdit || canDelete) && (
          <div className="flex shrink-0 gap-1">
            {canEdit && <button type="button" aria-label="게시글 수정" title="게시글 수정" disabled={busy}
              className={actionClass + ' text-blue-600 dark:text-blue-400'} onClick={() => openMode('edit')}>
              <Pencil size={15} aria-hidden="true" />
            </button>}
            {canDelete && <button type="button" aria-label="게시글 삭제" title="게시글 삭제" disabled={busy}
              className={actionClass + ' text-rose-600 dark:text-rose-400'} onClick={() => openMode('delete')}>
              <Trash2 size={15} aria-hidden="true" />
            </button>}
          </div>
        )}
      </div>
      {mode !== 'edit' && <p className="whitespace-pre-wrap text-sm">{post.body}</p>}
      {mode && (
        <form className="space-y-2" onSubmit={save}>
          {mode === 'edit' ? (
            <textarea className="input" aria-label="게시글 내용 수정" maxLength={5000} rows={3}
              value={draft} disabled={busy} onChange={(event) => setDraft(event.target.value)} />
          ) : <p className="text-sm">게시글과 댓글을 삭제할까요?</p>}
          <div className="flex gap-2">
            <button className="btn-primary px-6" disabled={busy || (mode === 'edit' && !draft.trim())}>
              {mode === 'edit' ? '저장' : '삭제 확인'}
            </button>
            <button type="button" className="btn-secondary px-6" disabled={busy} onClick={() => setMode(null)}>취소</button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <PostComments post={post} author={author} onChange={onCommentChange} />
    </li>
  )
}
