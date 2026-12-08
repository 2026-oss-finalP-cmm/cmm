import { useState } from 'react'
import { useData } from '../context/DataContext'
import { format, parseISO } from 'date-fns'
import SemesterResetDialog from '../features/members/SemesterResetDialog'

const statuses = [
  { value: 'paid', label: '납부' },
  { value: 'unpaid', label: '미납부' },
]

export default function SemesterDues() {
  const { members, setSemesterDues, schedule, updateSemesterReset, pushToast } = useData()
  const [pending, setPending] = useState(null)
  const [resetOpen, setResetOpen] = useState(false)
  const semester = schedule.current
  const visibleMembers = members.filter((member) => member.status === 'active' || (member.status === 'inactive' && member.semesterDues?.[semester.id] !== undefined))
    .sort((a, b) => a.name.localeCompare(b.name))

  async function updateDues(memberId, status) {
    setPending(memberId)
    try {
      await setSemesterDues(memberId, semester.id, status)
    } catch {
      pushToast('납부 상태를 저장하지 못했습니다.', 'danger')
    } finally {
      setPending(null)
    }
  }

  return (
    <section className="card space-y-3" aria-labelledby="semester-dues-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="semester-dues-title" className="font-display font-bold">
          이번학기({format(parseISO(semester.start), "yy'년' M'월'")}) 회비 납부 여부
        </h2>
        <button type="button" className="btn-secondary px-3 py-2" onClick={() => setResetOpen(true)}>다음 자동 초기화 날짜</button>
      </div>
      {visibleMembers.length === 0 && <p className="text-sm text-ink-400">활동 회원이 없습니다.</p>}
      <ul className="divide-y divide-cloud-100 dark:divide-white/10">
        {visibleMembers.map((member) => {
          const status = member.semesterDues?.[semester.id] === 'paid' ? 'paid' : 'unpaid'
          return (
            <li key={member.id} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0 break-words font-semibold">
                {member.name}{member.status === 'inactive' && <span className="ml-2 text-xs text-ink-400">비활동 맴버</span>}
              </span>
              <div role="group" aria-label={`${member.name} 회비 납부 상태`}
                aria-busy={pending === member.id} className="grid shrink-0 grid-cols-2 gap-2">
                {statuses.map(({ value, label }) => (
                  <button key={value} type="button" aria-pressed={status === value}
                    className={`${status === value ? 'btn-primary' : 'btn-secondary'} min-w-16 whitespace-nowrap px-3 py-2 disabled:opacity-60`}
                    disabled={pending !== null}
                    onClick={() => {
                      if (status !== value) updateDues(member.id, value)
                    }}>
                    {label}
                  </button>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
      {resetOpen && <SemesterResetDialog key={schedule.next.id} schedule={schedule}
        onClose={() => setResetOpen(false)} onSave={async (date, semesterId) => {
          await updateSemesterReset(date, semesterId)
          pushToast('자동 초기화 날짜를 저장했습니다.')
        }} />}
    </section>
  )
}
