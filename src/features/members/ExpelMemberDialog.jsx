import { useEffect, useRef, useState } from 'react'
import { AlertTriangle } from 'lucide-react'

const confirmation = '해당맴버를 제명합니다'

export default function ExpelMemberDialog({ onCancel, onConfirm }) {
  const dialog = useRef(null)
  const pending = useRef(false)
  const [phrase, setPhrase] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const matches = phrase === confirmation

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (!matches || pending.current) return
    pending.current = true
    setSaving(true)
    setError('')
    try {
      await onConfirm()
    } catch {
      setError('제명을 완료하지 못했습니다. 다시 시도해 주세요.')
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="expel-member-title" aria-describedby="expel-member-warning"
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg rounded-3xl bg-white p-5 text-ink-900 shadow-2xl backdrop:bg-black/40 dark:bg-navy-900 dark:text-white"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending.current) onCancel()
      }}>
      <form onSubmit={submit} className="space-y-4">
        <h3 id="expel-member-title" className="flex items-center gap-2 font-display text-lg font-bold">
          <AlertTriangle size={20} className="text-red-600" aria-hidden="true" /> 제명하기
        </h3>
        <p id="expel-member-warning" className="text-sm leading-relaxed">
          경고! 
          <p> 제명은 실수로 맴버를 추가했거나, 동아리 회칙에 의거하며 제명되어야 하는 상황일 경우, 혹은 해당 맴버가 자진하여 탈퇴를 원하는 경우에만 제거해야 합니다.</p>
          <p>지금 제명하더라도 출석기록은 남게되며 이를 삭제하기 위해서는 관리자에게 문의해야 합니다. 이 작업은 되돌릴 수 없으므로 신중하게 진행하십시요.</p>
          <p>계속하려면 아래에 표시된 문구를 동일하게 입력한 후 제명하기를 누르십시요.</p>
        </p>
        <p id="expel-member-phrase" className="rounded-xl bg-cloud-100 px-3 py-2 text-sm font-semibold dark:bg-white/10">{confirmation}</p>
        <input className="input" aria-label="제명 확인 문구" aria-describedby="expel-member-phrase"
          value={phrase} onChange={(event) => setPhrase(event.target.value)} autoComplete="off" disabled={saving} />
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className="btn-primary flex-1" onClick={onCancel} disabled={saving}>취소</button>
          <button type="submit" disabled={!matches || saving}
            className={`flex-1 rounded-2xl border py-3.5 text-sm font-semibold ${matches
              ? 'border-red-600 bg-red-600 text-white hover:bg-red-700 disabled:opacity-60'
              : 'cursor-not-allowed border-red-500 bg-cloud-100 text-red-600 dark:bg-white/10 dark:text-red-400'}`}>
            {saving ? '제명 중…' : '제명'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
