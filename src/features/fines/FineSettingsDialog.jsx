import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import Sheet from '../../components/Sheet'
import { formatCurrency, uid } from '../../utils/format'

const validAmount = (value) => String(value).trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= 0

export default function FineSettingsDialog({ settings, onSave, onClose }) {
  const [amount, setAmount] = useState(settings.absenceAmount)
  const [presets, setPresets] = useState(settings.presets)
  const [custom, setCustom] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    if (!validAmount(amount) || custom || saving) return
    setSaving(true)
    setError('')
    try {
      await onSave({ absenceAmount: Number(amount), presets })
      onClose()
    } catch {
      setError('벌금 설정을 저장하지 못했습니다. 다시 시도해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  function addCustom(event) {
    event.preventDefault()
    const reason = custom.reason.trim()
    if (!reason || !validAmount(custom.amount) || Number(custom.amount) === 0) return
    setPresets((current) => [...current, { id: uid('preset'), reason, amount: Number(custom.amount) }])
    setCustom(null)
  }

  return (
    <Sheet open title="벌금 액수 설정" onClose={() => { if (!saving) onClose() }}>
      <div className="space-y-4">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <span className="shrink-0">정모 불참</span>
          <input className="input min-w-0 flex-1" type="number" min="0" step="1" inputMode="numeric"
            value={amount} disabled={saving} onChange={(event) => setAmount(event.target.value)} />
          <span>원</span>
        </label>

        <section className="space-y-2" aria-labelledby="custom-fines-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="custom-fines-title" className="text-sm font-semibold">커스텀 벌금</h3>
            {!custom && <button type="button" className="btn-secondary flex items-center gap-1 px-3 py-2"
              disabled={saving} onClick={() => setCustom({ reason: '', amount: '' })}><Plus size={16} aria-hidden="true" /> 추가</button>}
          </div>
          {!presets.length && <p className="text-sm text-ink-400">등록된 커스텀 벌금이 없습니다.</p>}
          <ul className="divide-y divide-cloud-100 dark:divide-white/10">
            {presets.map((preset) => (
              <li key={preset.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 break-words">{preset.reason}</span>
                <span className="ml-auto shrink-0">{formatCurrency(preset.amount)}원</span>
                <button type="button" aria-label={`${preset.reason} 설정 삭제`} className="btn-secondary px-3 py-2 text-rose-600"
                  disabled={saving} onClick={() => setPresets((current) => current.filter((entry) => entry.id !== preset.id))}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {custom && (
            <form className="space-y-2 rounded-xl border border-cloud-200 p-3 dark:border-white/10" onSubmit={addCustom}>
              <label className="block space-y-1 text-sm">
                <span>상황</span>
                <input className="input" required maxLength={120} value={custom.reason}
                  onChange={(event) => setCustom({ ...custom, reason: event.target.value })} />
              </label>
              <label className="block space-y-1 text-sm">
                <span>액수 (원)</span>
                <input className="input" type="number" min="1" step="1" inputMode="numeric" required value={custom.amount}
                  onChange={(event) => setCustom({ ...custom, amount: event.target.value })} />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-secondary px-4 py-2" onClick={() => setCustom(null)}>취소</button>
                <button type="submit" className="btn-primary px-4 py-2">추가</button>
              </div>
            </form>
          )}
        </section>

        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary px-5" disabled={saving} onClick={onClose}>취소</button>
          <button type="button" className="btn-primary px-5" disabled={saving || Boolean(custom) || !validAmount(amount)}
            onClick={save}>{saving ? '저장 중…' : '설정 저장'}</button>
        </div>
      </div>
    </Sheet>
  )
}
