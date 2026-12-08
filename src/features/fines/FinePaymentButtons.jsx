import { useState } from 'react'
import { fineStatuses } from './fineStatus'

export default function FinePaymentButtons({ fine, onChange }) {
  const [saving, setSaving] = useState(false)
  const current = fine.status ?? 'unpaid'

  async function select(status) {
    if (status === current || saving) return
    setSaving(true)
    try {
      await onChange(fine, status)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div role="group" aria-label={`${fine.memberName} 납부 상태`} aria-busy={saving} className="flex flex-wrap gap-1">
      {fineStatuses.map(({ value, label }) => (
        <button key={value} type="button" aria-pressed={current === value} disabled={saving}
          className={`${current === value ? 'btn-primary' : 'btn-secondary'} whitespace-nowrap px-2.5 py-2 text-xs disabled:opacity-60`}
          onClick={() => select(value)}>{label}</button>
      ))}
    </div>
  )
}
