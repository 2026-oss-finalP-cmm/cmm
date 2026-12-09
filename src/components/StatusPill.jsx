import { GraduationCap } from 'lucide-react'
import { memberStatusLabels } from '../features/members/memberStatus'

export default function StatusPill({ status }) {
  const map = {
    paid: 'bg-emerald-500/10 text-emerald-600',
    partial: 'bg-amber-500/10 text-amber-600',
    unpaid: 'bg-rose-500/10 text-rose-600',
    skipped: 'bg-ink-400/10 text-ink-500',
    active: 'bg-emerald-500/10 text-emerald-600',
    inactive: 'bg-ink-400/10 text-ink-400',
    graduated: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  }
  const label = { paid: 'Paid', partial: 'Partially Paid', unpaid: 'Not Paid', skipped: '넘어가기', ...memberStatusLabels }[status] || status
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${map[status] || 'bg-cloud-100 text-ink-600'}`}>
      {status === 'graduated' && <GraduationCap size={14} aria-hidden="true" />}
      {label}
    </span>
  )
}
