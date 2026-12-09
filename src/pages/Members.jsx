import { memberStatusLabels } from '../features/members/memberStatus'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, UserPlus, ChevronRight, GraduationCap, Users, IdCard } from 'lucide-react'
import { useData } from '../context/DataContext'
import StatusPill from '../components/StatusPill'
import EmptyState from '../components/EmptyState'
import Sheet from '../components/Sheet'
import MemberForm from '../features/members/MemberForm'
import { attendanceCounts } from '../features/fines/fineSettings'

export default function Members() {
  const { members, fines, attendanceRecords, isPresident } = useData()
  const counts = useMemo(() => attendanceCounts(attendanceRecords), [attendanceRecords])
  const fineCounts = useMemo(() => {
    const counts = new Map()
    for (const { memberId } of fines) counts.set(memberId, (counts.get(memberId) ?? 0) + 1)
    return counts
  }, [fines])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('active')
  const [addOpen, setAddOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false) // 학번으로 부원 등록 창
  const navigate = useNavigate()

  const filtered = useMemo(() => {
    return members
      .filter((m) => (filter === 'all' ? true : m.status === filter))
      .filter((m) => [m.name, m.nickname].some((value) => value?.toLowerCase().includes(q.trim().toLowerCase())))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [members, q, filter])

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 bg-cloud-100 dark:bg-white/5 rounded-2xl px-3.5 py-3 flex-1">
          <Search size={17} className="text-ink-400 shrink-0" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름 또는 별명 검색" className="bg-transparent outline-none text-sm w-full" />
        </div>
        {isPresident && <button onClick={() => setAccountOpen(true)} aria-label="학번으로 부원 등록" className="btn-secondary px-4 flex items-center gap-2 shrink-0">
          <IdCard size={17} /> <span className="hidden sm:inline">학번으로 부원 등록</span>
        </button>}
        {isPresident && <button onClick={() => setAddOpen(true)} aria-label="멤버 추가" className="btn-primary px-4 flex items-center gap-2 shrink-0">
          <UserPlus size={17} /> <span className="hidden sm:inline">멤버 추가</span>
        </button>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {Object.entries({ ...memberStatusLabels, all: '전체' }).map(([f, label]) => (
          <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}
            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize ${filter === f ? 'bg-blue-600 text-white' : 'bg-cloud-100 dark:bg-white/5 text-ink-600 dark:text-cloud-200'}`}>
            {f === 'graduated' && <GraduationCap size={14} aria-hidden="true" />}
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="멤버가 없습니다" message={isPresident ? '검색 조건을 바꾸거나 멤버를 추가해 주세요.' : '검색 조건을 바꿔 주세요.'} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((m) => (
            <button key={m.id} onClick={() => navigate(encodeURIComponent(m.id))} className="card text-left flex items-center gap-3 hover:shadow-md transition-shadow">
              <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white grid place-items-center font-display font-bold shrink-0">
                {m.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm text-ink-900 dark:text-white truncate">{m.name}{m.nickname && ` (${m.nickname})`}</p>
                <p className="mt-1 text-xs text-ink-400">정모 불참 {counts.get(m.id)?.absences ?? 0}회{isPresident && ` · 벌금 ${fineCounts.get(m.id) ?? 0}회`}</p>
              </div>
              <StatusPill status={m.status} />
              <ChevronRight size={16} className="text-ink-400 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {isPresident && <Sheet open={accountOpen} onClose={() => setAccountOpen(false)} title="학번으로 부원 등록">
        <AccountMemberForm onDone={() => setAccountOpen(false)} />
      </Sheet>}

      {isPresident && <Sheet open={addOpen} onClose={() => setAddOpen(false)} title="멤버 추가">
        <MemberForm onDone={() => setAddOpen(false)} />
      </Sheet>}
    </div>
  )
}

// 회원가입한 학생의 학번을 넣으면 그 계정을 이 동아리 부원으로 등록한다
// 등록되면 그 학생은 "동아리 관리"(/my)와 관리 창에서 이 동아리를 볼 수 있다
function AccountMemberForm({ onDone }) {
  const { addAccountMember } = useData()
  const [studentId, setStudentId] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    if (!/^\d{8}$/.test(studentId.trim())) { setError('학번은 숫자 8자리입니다.'); return }
    setSaving(true)
    setError('')
    try {
      await addAccountMember(studentId.trim())
      setStudentId('')
      onDone()
    } catch (err) {
      setError(err.message || '등록하지 못했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <p className="text-sm text-ink-400">회원가입한 학생의 학번을 입력하세요. 등록하면 학생 화면의 "동아리 관리"에 이 동아리가 나타납니다.</p>
      <label className="block space-y-1 text-sm font-semibold">
        <span>학번</span>
        <input value={studentId} onChange={(e) => setStudentId(e.target.value)} inputMode="numeric" maxLength={8}
          placeholder="예) 22500101" className="input w-full" autoFocus />
      </label>
      {error && <p className="text-sm text-rose-500" role="alert">{error}</p>}
      <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? '등록 중...' : '부원 등록'}</button>
    </form>
  )
}
