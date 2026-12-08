import { useState } from 'react'
import { useData } from '../context/DataContext'
import { currentSemester } from '../utils/semester'

export default function SemesterDues() {
  const { members, setSemesterDues, pushToast } = useData()
  const [pending, setPending] = useState(null)
  const semester = currentSemester()
  const activeMembers = members.filter((member) => member.status === 'active')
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
      <h2 id="semester-dues-title" className="font-display font-bold">{semester.label} 회비</h2>
      {activeMembers.length === 0 && <p className="text-sm text-ink-400">활동 회원이 없습니다.</p>}
      <ul className="divide-y divide-cloud-100 dark:divide-white/10">
        {activeMembers.map((member) => (
          <li key={member.id} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0 break-words font-semibold">{member.name}</span>
            <select
              aria-label={`${member.name} 회비 납부 상태`}
              className="input w-auto shrink-0 px-3 py-2"
              value={member.semesterDues?.[semester.id] || 'unpaid'}
              disabled={pending !== null}
              onChange={(event) => updateDues(member.id, event.target.value)}
            >
              <option value="paid">납부</option>
              <option value="unpaid">비납부</option>
            </select>
          </li>
        ))}
      </ul>
    </section>
  )
}
