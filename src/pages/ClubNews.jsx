import { useCallback, useEffect, useState } from 'react'
import { Newspaper, Pencil, Plus, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { createPost, deletePost, getPosts, updatePost } from '../api/mockapi'
import EmptyState from '../components/EmptyState'
import Sheet from '../components/Sheet'

// 관리 창 > 활동 소식 (회장 전용)
// 여기서 쓴 소식은 MockAPI(샘플 모드면 localStorage)에 저장돼서
// 학생 화면의 동아리 페이지 "활동 소식"과 부원의 "동아리 관리" 새 소식에 바로 나온다
const today = () => new Date().toISOString().slice(0, 10)

export default function ClubNews() {
  const { clubId, pushToast } = useData()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null) // null: 닫힘 / {}: 새 소식 / {id,...}: 수정

  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setPosts(await getPosts(clubId))
    } catch (err) {
      setError(err.message || '소식을 불러오지 못했습니다.')
    } finally {
      setLoading(false)
    }
  }, [clubId])

  useEffect(() => { reload() }, [reload])

  async function onSave(values) {
    if (editing?.id) await updatePost(editing.id, values)
    else await createPost({ ...values, clubId })
    pushToast(editing?.id ? '소식을 수정했습니다.' : '소식을 올렸습니다.')
    setEditing(null)
    reload()
  }

  async function onDelete(post) {
    await deletePost(post.id)
    pushToast('소식을 삭제했습니다.', 'danger')
    reload()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-ink-400">여기 올린 소식은 학생들이 보는 동아리 페이지에 표시됩니다.</p>
        <button onClick={() => setEditing({})} className="btn-primary px-4 flex items-center gap-2 shrink-0">
          <Plus size={17} /> 새 소식
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-ink-400" role="status">불러오는 중...</p>
      ) : error ? (
        <EmptyState title="소식을 불러오지 못했습니다" message={error}
          action={<button className="btn-primary px-5" onClick={reload}>다시 시도</button>} />
      ) : posts.length === 0 ? (
        <EmptyState icon={Newspaper} title="아직 올린 소식이 없습니다" message="공연, 모임, 모집 소식을 올려 보세요." />
      ) : (
        <ul className="space-y-3">
          {posts.map((post) => (
            <li key={post.id} className="card flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-ink-400">{post.date}</p>
                <p className="font-semibold text-ink-900 dark:text-white">{post.title}</p>
                {post.content && <p className="mt-1 text-sm text-ink-600 dark:text-cloud-200 whitespace-pre-line">{post.content}</p>}
              </div>
              <button aria-label="수정" onClick={() => setEditing(post)} className="p-2 text-ink-400 hover:text-blue-600"><Pencil size={16} /></button>
              <button aria-label="삭제" onClick={() => onDelete(post)} className="p-2 text-ink-400 hover:text-rose-500"><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? '소식 수정' : '새 소식'}>
        {editing !== null && <NewsForm key={editing.id ?? 'new'} post={editing} onSave={onSave} />}
      </Sheet>
    </div>
  )
}

function NewsForm({ post, onSave }) {
  const [title, setTitle] = useState(post.title ?? '')
  const [content, setContent] = useState(post.content ?? '')
  const [date, setDate] = useState(post.date ?? today())
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    if (!title.trim()) { setError('제목을 입력하세요.'); return }
    setSaving(true)
    setError('')
    try {
      await onSave({ title: title.trim(), content: content.trim(), date })
    } catch (err) {
      setError(err.message || '저장하지 못했습니다.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block space-y-1 text-sm font-semibold">
        <span>날짜</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input w-full" required />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        <span>제목</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} className="input w-full" placeholder="예) 정기 공연 안내" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        <span>내용</span>
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={5} maxLength={2000} className="input w-full" />
      </label>
      {error && <p className="text-sm text-rose-500" role="alert">{error}</p>}
      <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? '저장 중...' : '저장'}</button>
    </form>
  )
}
